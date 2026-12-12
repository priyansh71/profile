import { blobConfigured } from "@/lib/blob-config";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { list, put } from "@vercel/blob";
import { canPublish } from "@/lib/gallery-auth";

export const config = { api: { bodyParser: false } };
const key = "portfolio-resume/resume.pdf";
const previousResume = "https://drive.google.com/file/d/1UU7gRnP7LMwGDUP-6fvu2iEMSxMu4_QR/view?usp=sharing";
const directory = path.resolve(process.env.GALLERY_UPLOAD_DIR || ".gallery-uploads");
const localFile = path.join(directory, "resume.pdf");

export default async function resume(req, res) {
   res.setHeader("Cache-Control", "no-store");
   if (req.method === "GET" || req.method === "HEAD") {
      if (blobConfigured()) {
         const { blobs } = await list({ prefix: key, limit: 1 });
         return res.redirect(302, blobs.find(blob => blob.pathname === key)?.url || previousResume);
      }
      try {
         const pdf = await readFile(localFile);
         res.setHeader("Content-Type", "application/pdf");
         return res.end(req.method === "HEAD" ? undefined : pdf);
      } catch (error) {
         if (error.code !== "ENOENT") throw error;
         return res.redirect(302, previousResume);
      }
   }
   if (req.method !== "POST") return res.status(405).end();
   if (!canPublish(req)) return res.status(403).end();
   if (process.env.VERCEL && !blobConfigured()) return res.status(503).end();
   const chunks = [];
   let size = 0;
   for await (const chunk of req) {
      size += chunk.length;
      if (size > 3_000_000) return res.status(413).end();
      chunks.push(chunk);
   }
   const pdf = Buffer.concat(chunks);
   if (pdf.toString("ascii", 0, 5) !== "%PDF-") return res.status(415).end();
   if (blobConfigured()) {
      await put(key, pdf, { access: "public", allowOverwrite: true, addRandomSuffix: false, contentType: "application/pdf", cacheControlMaxAge: 60 });
   } else {
      await mkdir(directory, { recursive: true });
      const temporary = localFile + "." + randomUUID();
      await writeFile(temporary, pdf);
      await rename(temporary, localFile);
   }
   return res.status(204).end();
}
