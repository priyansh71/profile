import { useState } from "react";
import Image from "next/image";
import { blobPrefix, maxPhotoBytes, photoSlug, photoTypes } from "@/lib/gallery-upload-config";
import PortfolioLayout from "@/components/PortfolioLayout";
import styles from "@/styles/Portfolio.module.css";

export default function Gallery({ photos: initialPhotos, canUpload, signInAvailable, directUpload, signInMessage }) {
   const [photos, setPhotos] = useState(initialPhotos);
   const [uploading, setUploading] = useState(false);
   const [message, setMessage] = useState("");

   async function uploadPhoto(event) {
      event.preventDefault();
      const form = event.currentTarget;
      const data = new FormData(form);
      const file = data.get("photo");

      if (file.size > maxPhotoBytes) {
         setMessage("Choose a photo up to 10 MB.");
         return;
      }

      setUploading(true);
      setMessage("");
      try {
         const caption = data.get("caption") || file.name.replace(/\.[^.]+$/, "");
         let photo;
         if (directUpload) {
            const extension = photoTypes[file.type];
            if (!extension) throw new Error("Choose a JPEG, PNG, or WebP photo.");

            const { upload } = await import("@vercel/blob/client");
            const slug = photoSlug(caption);
            const blob = await upload(`${blobPrefix}${crypto.randomUUID()}--${slug}.${extension}`, file, {
               access: "public",
               handleUploadUrl: "/api/gallery/blob",
            });
            photo = { src: blob.url, caption: slug.replace(/-/g, " ") };
         } else {
            const query = new URLSearchParams({ caption });
            const response = await fetch(`/api/gallery/upload?${query}`, { method: "POST", body: file });
            const result = await response.json();
            if (!response.ok) throw new Error(result.error);
            photo = result.photo;
         }
         setPhotos((current) => [photo, ...current]);
         form.reset();
         setMessage("Photo added to the public Gallery.");
      } catch (error) {
         setMessage(error.message || "The upload failed. Try again.");
      } finally {
         setUploading(false);
      }
   }
   return <PortfolioLayout title="Gallery">
      <div className={styles.pageIntro}>
         <p className={styles.eyebrow}>Photography</p>
         <h1>Gallery</h1>
         <p className={styles.lead}>Photos I’ve taken.</p>
      </div>
      {signInMessage && <p role="status">{signInMessage}</p>}
      {signInAvailable && !canUpload && <div className={styles.upload}>
         <form action="/api/gallery/auth/login" method="get">
            <button type="submit">Owner sign-in with GitHub ↗</button>
         </form>
      </div>}
      {canUpload && <details className={styles.upload}>
         <summary>Upload photo</summary>
         <p>JPEG, PNG, or WebP, up to 10 MB. Photos appear in the public Gallery.</p>
         <form onSubmit={uploadPhoto}>
            <label>Photo <input name="photo" type="file" accept="image/jpeg,image/png,image/webp" required /></label>
            <label>Caption <input name="caption" type="text" maxLength={80} /></label>
            <button type="submit" disabled={uploading}>{uploading ? "Uploading…" : "Publish photo"}</button>
         </form>
         <p role="status">{message}</p>
      </details>}
      <section className={styles.section} aria-label="Photos">
         {photos.length ? <div className={styles.galleryGrid}>
            {photos.map(({ src, caption }) => (
               <figure className={styles.galleryCard} key={src}>
                  <a className={styles.galleryImage} href={src} aria-label={`Open full photo: ${caption}`}>
                     <Image src={src} alt={caption} fill unoptimized={src.startsWith("/api/") || src.startsWith("https://")} sizes="(max-width: 620px) 88vw, (max-width: 950px) 44vw, 350px" />
                  </a>
                  <figcaption>{caption}</figcaption>
               </figure>
            ))}
         </div> : <p className={styles.note}>No photos yet.</p>}
      </section>
   </PortfolioLayout>;
}

export async function getServerSideProps({ req, res, query }) {
   const { getPhotos, uploadsAvailable } = await import("@/lib/gallery");
   const { authConfigured, isGalleryOwner } = await import("@/lib/gallery-auth");
   const signInAvailable = authConfigured() && uploadsAvailable();

   res.setHeader("Cache-Control", "private, no-store");
   return {
      props: {
         photos: await getPhotos(),
         signInAvailable,
         canUpload: signInAvailable && isGalleryOwner(req),
         directUpload: Boolean(process.env.BLOB_READ_WRITE_TOKEN),
         signInMessage: query.signin === "denied" ? "Only the Gallery owner can upload photos."
            : query.signin === "failed" ? "GitHub sign-in failed. Try again." : "",
      },
   };
}
