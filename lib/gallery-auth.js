import { createHmac, timingSafeEqual } from "node:crypto";

export const stateCookie = "gallery-oauth-state";
export const sessionCookie = "gallery-owner";
export const ownerLogin = "priyansh71";

export function authConfigured() {
   return Boolean(process.env.GALLERY_GITHUB_CLIENT_ID && process.env.GALLERY_GITHUB_CLIENT_SECRET &&
      process.env.GALLERY_SESSION_SECRET && process.env.GALLERY_ORIGIN);
}

export function galleryOrigin() {
   return new URL(process.env.GALLERY_ORIGIN).origin;
}

export function cookie(name, value, seconds) {
   const secure = galleryOrigin().startsWith("https:") ? "; Secure" : "";
   return `${name}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${secure}`;
}

function signature(expires) {
   return createHmac("sha256", process.env.GALLERY_SESSION_SECRET).update(`gallery-owner:${expires}`).digest("hex");
}

export function ownerSession() {
   const seconds = 60 * 60;
   const expires = Date.now() + seconds * 1000;
   return cookie(sessionCookie, `${expires}.${signature(expires)}`, seconds);
}

export function isGalleryOwner(req) {
   if (!authConfigured()) return false;
   const match = /^(\d+)\.([a-f0-9]{64})$/.exec(req.cookies[sessionCookie] || "");
   if (!match || Number(match[1]) <= Date.now()) return false;
   return timingSafeEqual(Buffer.from(match[2], "hex"), Buffer.from(signature(match[1]), "hex"));
}

export function canPublish(req) {
   return isGalleryOwner(req) && req.headers.origin === galleryOrigin();
}
