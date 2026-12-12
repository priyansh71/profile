import { blobConfigured } from "@/lib/blob-config";
import { detectPhotoType, storePhoto, uploadsAvailable } from "@/lib/gallery";
import { maxPhotoBytes } from "@/lib/gallery-upload-config";
import { canPublish } from "@/lib/gallery-auth";

export const config = { api: { bodyParser: false } };

export default async function upload(req, res) {
   res.setHeader("Cache-Control", "no-store");

   if (req.method !== "POST") {
      res.setHeader("Allow", "POST");
      return res.status(405).end();
   }

   if (!uploadsAvailable() || blobConfigured()) {
      return res.status(503).json({ error: "Local Gallery uploads are unavailable." });
   }

   if (!canPublish(req)) return res.status(401).json({ error: "Sign in to GitHub as the Gallery owner." });

   if (Number(req.headers["content-length"]) > maxPhotoBytes) {
      return res.status(413).json({ error: "Choose a photo up to 10 MB." });
   }

   try {
      const chunks = [];
      let length = 0;
      for await (const chunk of req.iterator({ destroyOnReturn: false })) {
         length += chunk.length;
         if (length > maxPhotoBytes) {
            return res.status(413).json({ error: "Choose a photo up to 10 MB." });
         }
         chunks.push(chunk);
      }

      const bytes = Buffer.concat(chunks, length);
      const format = detectPhotoType(bytes);
      if (!format) return res.status(415).json({ error: "Choose a JPEG, PNG, or WebP photo." });
      const photo = await storePhoto(bytes, req.query.caption, format);
      return res.status(201).json({ photo });
   } catch {
      return res.status(500).json({ error: "The photo couldn’t be saved. Try again." });
   }
}
