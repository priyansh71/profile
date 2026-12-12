import { blobConfigured } from "@/lib/blob-config";
import { randomUUID } from "node:crypto";
import { access, mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { list, put } from "@vercel/blob";
import { blobPrefix, uploadName } from "./gallery-upload-config";

const bundledDirectory = path.join(process.cwd(), "public", "gallery");
const uploadDirectory = path.resolve(process.env.GALLERY_UPLOAD_DIR || ".gallery-uploads");
const photoExtension = /\.(avif|gif|jpe?g|png|webp)$/i;


export function uploadsAvailable() {
   return Boolean(blobConfigured() || !process.env.VERCEL);
}

function captionFor(name) {
   const encoded = /^[a-f0-9-]{36}--v2_([A-Za-z0-9_-]+)\./.exec(name);
   if (encoded) return Buffer.from(encoded[1], "base64url").toString("utf8");
   return path.parse(name).name.replace(/^[a-f0-9-]{36}--/, "").replace(/[_-]+/g, " ");
}

function photo(name, src) {
   return { src, caption: captionFor(name) };
}

async function photoNames(directory) {
   try {
      const entries = await readdir(directory, { withFileTypes: true });
      return entries.filter((entry) => entry.isFile() && photoExtension.test(entry.name)).map((entry) => entry.name).sort();
   } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return [];
   }
}

export async function getPhotos() {
   const bundled = (await photoNames(bundledDirectory))
      .map((name) => photo(name, `/gallery/${encodeURIComponent(name)}`));

   if (blobConfigured()) {
      const uploaded = [];
      const captions = new Map();
      let cursor;
      do {
         const result = await list({ prefix: blobPrefix, cursor });
         for (const blob of result.blobs) {
            const name = blob.pathname.slice(blobPrefix.length);
            if (uploadName.test(name)) uploaded.push({ ...photo(name, blob.url), name });
            if (name.endsWith(".caption")) captions.set(name.slice(0, -8), blob);
         }
         cursor = result.cursor;
      } while (cursor);
      await Promise.all(uploaded.map(async photo => {
         const metadata = captions.get(photo.name);
         if (!metadata) return;
         const response = await fetch(metadata.url + "?v=" + metadata.uploadedAt.getTime(), { cache: "no-store" });
         if (!response.ok) throw new Error("Unable to load caption.");
         photo.caption = await response.text();
      }));
      return [...uploaded, ...bundled];
   }

   const uploaded = (await photoNames(uploadDirectory)).filter((name) => uploadName.test(name));
   return [...await Promise.all(uploaded.map(localPhoto)), ...bundled];
}

async function localPhoto(name) {
   const caption = await readFile(path.join(uploadDirectory, name + ".caption"), "utf8").catch(error => {
      if (error.code !== "ENOENT") throw error;
      return captionFor(name);
   });
   return { name, caption, src: `/api/gallery/image?name=${encodeURIComponent(name)}` };
}

export async function getLocalPhoto(name) {
   if (typeof name !== "string" || !uploadName.test(name)) return null;
   try {
      const bytes = await readFile(path.join(uploadDirectory, name));
      return { bytes, type: detectPhotoType(bytes)?.type };
   } catch (error) {
      if (error.code !== "ENOENT") throw error;
      return null;
   }
}

export function detectPhotoType(bytes) {
   if (bytes.subarray(0, 3).equals(Buffer.from([255, 216, 255]))) {
      return { extension: "jpg", type: "image/jpeg" };
   }
   if (bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))) {
      return { extension: "png", type: "image/png" };
   }
   if (bytes.toString("ascii", 0, 4) === "RIFF" && bytes.toString("ascii", 8, 12) === "WEBP") {
      return { extension: "webp", type: "image/webp" };
   }
   return null;
}

export async function storePhoto(bytes, label, format) {
   const name = `${randomUUID()}--photo.${format.extension}`;

   await mkdir(uploadDirectory, { recursive: true });
   const target = path.join(uploadDirectory, name);
   const temporary = `${target}.tmp`;
   try {
      await writeFile(temporary, bytes, { flag: "wx" });
      await writeFile(target + ".caption", typeof label === "string" ? label : "photo");
      await rename(temporary, target);
   } finally {
      await rm(temporary, { force: true });
   }
   return localPhoto(name);
}

export async function editCaption(name, caption) {
   if (blobConfigured()) {
      const pathname = blobPrefix + name;
      const { blobs } = await list({ prefix: pathname, limit: 1 });
      if (blobs[0]?.pathname !== pathname) return false;
      await put(pathname + ".caption", caption, {
         access: "public", contentType: "text/plain; charset=utf-8",
         allowOverwrite: true, addRandomSuffix: false, cacheControlMaxAge: 60,
      });
   } else {
      const file = path.join(uploadDirectory, name);
      try {
         await access(file);
      } catch (error) {
         if (error.code === "ENOENT") return false;
         throw error;
      }
      const temporary = file + "." + randomUUID();
      try {
         await writeFile(temporary, caption);
         await rename(temporary, file + ".caption");
      } finally {
         await rm(temporary, { force: true });
      }
   }
   return true;
}
