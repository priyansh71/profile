import { blobConfigured } from "@/lib/blob-config";
import { issueSignedToken } from "@vercel/blob";
import { handleUpload, handleUploadPresigned } from "@vercel/blob/client";
import { canPublish } from "@/lib/gallery-auth";
import { blobPrefix, maxPhotoBytes, photoTypes, uploadName } from "@/lib/gallery-upload-config";

export default async function blob(req, res) {
   res.setHeader("Cache-Control", "no-store");
   if (req.method !== "POST") return res.status(405).end();
   if (!blobConfigured()) return res.status(503).end();
   if (!canPublish(req)) return res.status(401).json({ error: "Sign in to GitHub as the Gallery owner." });
   const presigned = req.body?.type === "blob.generate-presigned-url";
   if (!presigned && req.body?.type !== "blob.generate-client-token") return res.status(400).end();
   const pathname = req.body?.payload?.pathname;
   if (typeof pathname !== "string" || !pathname.startsWith(blobPrefix) || !uploadName.test(pathname.slice(blobPrefix.length))) {
      return res.status(400).json({ error: "Invalid photo path." });
   }

   try {
      const limits = {
         allowedContentTypes: Object.keys(photoTypes),
         maximumSizeInBytes: maxPhotoBytes,
         validUntil: Date.now() + 5 * 60 * 1000,
      };
      const options = { request: req, body: req.body };
      const result = presigned
         ? await handleUploadPresigned({
              ...options,
              getSignedToken: async () => ({
                 token: await issueSignedToken({ pathname, operations: ["put"], ...limits }),
                 urlOptions: { ...limits, allowOverwrite: false },
              }),
           })
         : await handleUpload({
              ...options,
              onBeforeGenerateToken: async () => ({ ...limits, allowOverwrite: false }),
           });
      return res.status(200).json(result);
   } catch {
      return res.status(400).json({ error: "Unable to start the photo upload." });
   }
}
