export const maxPhotoBytes = 10_000_000;
export const blobPrefix = "portfolio-gallery/";
export const photoTypes = {
   "image/jpeg": "jpg",
   "image/png": "png",
   "image/webp": "webp",
};
export const uploadName = /^[a-f0-9-]{36}--(?:[a-z0-9-]{1,80}|v2_[A-Za-z0-9_-]{1,680})\.(jpg|png|webp)$/;

export function encodedCaption(caption) {
   return btoa(String.fromCharCode(...new TextEncoder().encode(caption)))
      .replace(/=+$/, "").replace(/\+/g, "-").replace(/\//g, "_");
}
