import { authConfigured, cookie, galleryOrigin, ownerLogin, ownerSession, stateCookie } from "@/lib/gallery-auth";

export default async function callback(req, res) {
   res.setHeader("Cache-Control", "no-store");
   if (req.method !== "GET") return res.status(405).end();
   if (!authConfigured()) return res.status(503).end();

   const clearState = cookie(stateCookie, "", 0);
   res.setHeader("Set-Cookie", clearState);
   const { code, state } = req.query;
   if (typeof code !== "string" || typeof state !== "string" || state !== req.cookies[stateCookie]) {
      return res.redirect("/gallery?signin=failed");
   }

   try {
      const exchange = await fetch("https://github.com/login/oauth/access_token", {
         method: "POST",
         headers: { Accept: "application/json", "Content-Type": "application/x-www-form-urlencoded" },
         body: new URLSearchParams({
            client_id: process.env.GALLERY_GITHUB_CLIENT_ID,
            client_secret: process.env.GALLERY_GITHUB_CLIENT_SECRET,
            redirect_uri: `${galleryOrigin()}/api/gallery/auth/callback`,
            code,
         }),
         signal: AbortSignal.timeout(10000),
      });
      const { access_token: token } = await exchange.json();
      if (!exchange.ok || !token) return res.redirect("/gallery?signin=failed");

      const identity = await fetch("https://api.github.com/user", {
         headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json" },
         signal: AbortSignal.timeout(10000),
      });
      const { login } = await identity.json();
      if (!identity.ok || login?.toLowerCase() !== ownerLogin) return res.redirect("/gallery?signin=denied");

      res.setHeader("Set-Cookie", [clearState, ownerSession()]);
      return res.redirect("/gallery");
   } catch {
      return res.redirect("/gallery?signin=failed");
   }
}
