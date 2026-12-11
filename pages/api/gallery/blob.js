import { handleUpload } from "@vercel/blob/client";
import { canPublish } from "@/lib/gallery-auth";
import { blobPrefix, maxPhotoBytes, photoTypes, uploadName } from "@/lib/gallery-upload-config";

export default async function blob(req, res) {
   res.setHeader("Cache-Control", "no-store");
   if (req.method !== "POST") return res.status(405).end();
   if (!process.env.BLOB_READ_WRITE_TOKEN) return res.status(503).end();
   if (!canPublish(req)) return res.status(401).json({ error: "Sign in to GitHub as the Gallery owner." });
   if (req.body?.type !== "blob.generate-client-token") return res.status(400).end();

   try {
      const result = await handleUpload({
         request: req,
         body: req.body,
         onBeforeGenerateToken: async (pathname) => {
            if (!pathname.startsWith(blobPrefix) || !uploadName.test(pathname.slice(blobPrefix.length))) {
               throw new Error("Invalid photo path.");
            }

            return {
               allowedContentTypes: Object.keys(photoTypes),
               maximumSizeInBytes: maxPhotoBytes,
               validUntil: Date.now() + 5 * 60 * 1000,
               allowOverwrite: false,
            };
         },
      });
      return res.status(200).json(result);
   } catch {
      return res.status(400).json({ error: "Unable to start the photo upload." });
   }
}
