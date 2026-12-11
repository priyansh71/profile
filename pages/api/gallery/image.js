import { getLocalPhoto } from "@/lib/gallery";

export default async function galleryImage(req, res) {
   if (req.method !== "GET" && req.method !== "HEAD") {
      res.setHeader("Allow", "GET, HEAD");
      return res.status(405).end();
   }

   const photo = await getLocalPhoto(req.query.name);
   if (!photo?.type) return res.status(404).end();

   res.setHeader("Content-Type", photo.type);
   res.setHeader("Content-Length", photo.bytes.length);
   res.setHeader("X-Content-Type-Options", "nosniff");
   res.setHeader("Cache-Control", "public, max-age=86400, immutable");
   return req.method === "HEAD" ? res.end() : res.end(photo.bytes);
}
