import { randomBytes } from "node:crypto";
import { authConfigured, cookie, galleryOrigin, stateCookie } from "@/lib/gallery-auth";

export default function login(req, res) {
   res.setHeader("Cache-Control", "no-store");
   if (req.method !== "GET") return res.status(405).end();
   if (!authConfigured()) return res.status(503).end("Gallery sign-in is not configured.");

   const state = randomBytes(32).toString("hex");
   res.setHeader("Set-Cookie", cookie(stateCookie, state, 600));
   const query = new URLSearchParams({
      client_id: process.env.GALLERY_GITHUB_CLIENT_ID,
      redirect_uri: `${galleryOrigin()}/api/gallery/auth/callback`,
      state,
   });
   return res.redirect(`https://github.com/login/oauth/authorize?${query}`);
}
