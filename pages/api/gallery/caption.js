import { canPublish } from "@/lib/gallery-auth";
import { editCaption, uploadsAvailable } from "@/lib/gallery";
import { uploadName } from "@/lib/gallery-upload-config";

export default async function caption(req, res) {
   res.setHeader("Cache-Control", "no-store");
   if (req.method !== "PATCH") return res.status(405).setHeader("Allow", "PATCH").end();
   if (!canPublish(req)) return res.status(403).end();
   if (!uploadsAvailable()) return res.status(503).end();
   const { name, caption } = req.body || {};
   if (typeof name !== "string" || !uploadName.test(name) || typeof caption !== "string" || !caption.length || caption.length > 80) return res.status(400).end();
   return res.status(await editCaption(name, caption) ? 204 : 404).end();
}
