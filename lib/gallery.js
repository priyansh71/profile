import { blobConfigured } from "@/lib/blob-config";
import { randomUUID } from "node:crypto";
import { mkdir, readFile, readdir, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { list } from "@vercel/blob";
import { blobPrefix, photoSlug, uploadName } from "./gallery-upload-config";

const bundledDirectory = path.join(process.cwd(), "public", "gallery");
const uploadDirectory = path.resolve(process.env.GALLERY_UPLOAD_DIR || ".gallery-uploads");
const photoExtension = /\.(avif|gif|jpe?g|png|webp)$/i;


export function uploadsAvailable() {
   return Boolean(blobConfigured() || !process.env.VERCEL);
}

function captionFor(name) {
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
      let cursor;
      do {
         const result = await list({ prefix: blobPrefix, cursor });
         for (const blob of result.blobs) {
            const name = blob.pathname.slice(blobPrefix.length);
            if (uploadName.test(name)) uploaded.push(photo(name, blob.url));
         }
         cursor = result.cursor;
      } while (cursor);
      return [...uploaded, ...bundled];
   }

   const uploaded = (await photoNames(uploadDirectory)).filter((name) => uploadName.test(name));
   return [...uploaded.map(localPhoto), ...bundled];
}

function localPhoto(name) {
   return photo(name, `/api/gallery/image?name=${encodeURIComponent(name)}`);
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
   const slug = photoSlug(typeof label === "string" ? label : "");
   const name = `${randomUUID()}--${slug}.${format.extension}`;

   await mkdir(uploadDirectory, { recursive: true });
   const target = path.join(uploadDirectory, name);
   const temporary = `${target}.tmp`;
   try {
      await writeFile(temporary, bytes, { flag: "wx" });
      await rename(temporary, target);
   } finally {
      await rm(temporary, { force: true });
   }
   return localPhoto(name);
}
