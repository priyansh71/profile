export const maxPhotoBytes = 10_000_000;
export const blobPrefix = "portfolio-gallery/";
export const photoTypes = {
   "image/jpeg": "jpg",
   "image/png": "png",
   "image/webp": "webp",
};
export const uploadName = /^[a-f0-9-]{36}--[a-z0-9-]{1,80}\.(jpg|png|webp)$/;

export function photoSlug(label) {
   return label.toLowerCase().replace(/[^a-z0-9]+/g, "-").slice(0, 80).replace(/^-|-$/g, "") || "photo";
}
