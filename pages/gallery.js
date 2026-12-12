import { useRef, useState } from "react";
import Image from "next/image";
import { blobPrefix, maxPhotoBytes, encodedCaption, photoTypes } from "@/lib/gallery-upload-config";
import PortfolioLayout from "@/components/PortfolioLayout";
import styles from "@/styles/Portfolio.module.css";

export default function Gallery({ photos: initialPhotos, canUpload, directUpload, presigned, signInMessage }) {
   const [photos, setPhotos] = useState(initialPhotos);
   const [uploading, setUploading] = useState(false);
   const [message, setMessage] = useState("");

   const viewer = useRef(null);
   const touchStart = useRef(null);
   const [viewing, setViewing] = useState(false);
   const [index, setIndex] = useState(0);
   const selected = photos[index];
   const [editing, setEditing] = useState(false);
   const [draftCaption, setDraftCaption] = useState("");
   const [saving, setSaving] = useState(false);
   const [feedback, setFeedback] = useState("");

   function selectPhoto(next) {
      setIndex((next + photos.length) % photos.length);
      setEditing(false);
      setFeedback("");
   }

   async function saveCaption(event) {
      event.preventDefault();
      const caption = new FormData(event.currentTarget).get("caption");
      const name = selected.name;
      setSaving(true);
      try {
         const response = await fetch("/api/gallery/caption", {
            method: "PATCH", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ name, caption }),
         });
         if (!response.ok) throw new Error(response.status === 403 ? "Sign in again to edit captions." : "Couldn’t save the caption. Try again.");
         setPhotos(current => current.map(photo => photo.name === name ? { ...photo, caption } : photo));
         setEditing(false);
         setFeedback("Caption saved.");
      } catch (error) {
         setFeedback(error.message);
      } finally {
         setSaving(false);
      }
   }

   const [resumeMessage, setResumeMessage] = useState("");
   const [savingResume, setSavingResume] = useState(false);

   async function uploadResume(event) {
      event.preventDefault();
      const form = event.currentTarget;
      const file = new FormData(form).get("resume");
      if (file.size > 3_000_000) return setResumeMessage("Choose a PDF up to 3 MB.");
      setSavingResume(true);
      setResumeMessage("");
      try {
         const response = await fetch("/api/resume", { method: "POST", body: file });
         if (!response.ok) throw new Error(response.status === 403 ? "Sign in again to publish." : "Upload failed. Choose a PDF up to 3 MB and try again.");
         form.reset();
         setResumeMessage("Résumé published.");
      } catch (error) {
         setResumeMessage(error.message);
      } finally {
         setSavingResume(false);
      }
   }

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
         let image = file;
         if (/\.hei[cf]$/i.test(file.name) || /^image\/hei[cf]/i.test(file.type)) {
            setMessage("Preparing HEIC photo…");
            const { heicTo } = await import("heic-to");
            const bitmap = await heicTo({ blob: file, type: "bitmap" });
            try {
               const canvas = document.createElement("canvas");
               let scale = 1;
               do {
                  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
                  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
                  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
                  image = await new Promise(resolve => canvas.toBlob(resolve, "image/jpeg", 0.9));
                  if (!image) throw new Error("Couldn’t convert this HEIC photo.");
                  scale *= 0.8;
               } while (image.size > maxPhotoBytes);
            } finally {
               bitmap.close();
            }
         }
         let photo;
         if (directUpload) {
            const extension = photoTypes[image.type];
            if (!extension) throw new Error("Choose a JPEG, PNG, or WebP photo.");

            const { upload, uploadPresigned } = await import("@vercel/blob/client");
            const encoded = encodedCaption(caption);
            const publish = presigned ? uploadPresigned : upload;
            const blob = await publish(`${blobPrefix}${crypto.randomUUID()}--v2_${encoded}.${extension}`, image, {
               access: "public",
               handleUploadUrl: "/api/gallery/blob",
            });
            photo = { name: blob.pathname.slice(blobPrefix.length), src: blob.url, caption };
         } else {
            const query = new URLSearchParams({ caption });
            const response = await fetch(`/api/gallery/upload?${query}`, { method: "POST", body: image });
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
      <div className={styles.galleryHeading}>
         <div><h1>Gallery</h1><p className={styles.galleryCredit}>A collection of photos I’ve taken.</p></div>
         <span>{photos.length} {photos.length === 1 ? "photograph" : "photographs"}</span>
      </div>
      <section className={styles.photoCollection} aria-label="Photos">
         {photos.length ? <div className={styles.galleryGrid}>
            {photos.map(({ src, caption }, position) => (
               <figure className={styles.galleryCard} key={src}>
                  <button type="button" className={styles.galleryImage} onClick={() => { selectPhoto(position); setViewing(true); viewer.current.showModal(); }} aria-label={`Open full photo: ${caption}`}>
                     <Image src={src} alt={caption} fill unoptimized={src.startsWith("/api/") || src.startsWith("https://")} sizes={position === 0 ? "(max-width: 700px) 94vw, 800px" : "(max-width: 700px) 46vw, 350px"} />
                  </button>
                  <figcaption>{caption}{position === 0 && <button type="button" onClick={() => { selectPhoto(0); setViewing(true); viewer.current.showModal(); }}>View photograph ↗</button>}</figcaption>
               </figure>
            ))}
         </div> : <p className={styles.note}>No photos yet.</p>}
      </section>
      {signInMessage && <p role="status">{signInMessage}</p>}
      {canUpload && <details className={styles.upload}>
         <summary>Upload photo</summary>
         <p>HEIC, JPEG, PNG, or WebP, up to 10 MB. Photos appear in the public Gallery.</p>
         <form onSubmit={uploadPhoto}>
            <label>Photo <input name="photo" type="file" accept=".heic,.heif,image/heic,image/heif,image/jpeg,image/png,image/webp" required /></label>
            <label>Caption <input name="caption" type="text" maxLength={80} /></label>
            <button type="submit" disabled={uploading}>{uploading ? "Uploading…" : "Publish photo"}</button>
         </form>
         <p role="status">{message}</p>
      </details>}
      {canUpload && <details className={styles.upload}>
         <summary>Upload résumé</summary>
         <form onSubmit={uploadResume}>
            <label>Résumé PDF (up to 3 MB) <input name="resume" type="file" accept="application/pdf" required /></label>
            <button disabled={savingResume}>{savingResume ? "Uploading…" : "Publish résumé"}</button>
         </form>
         <p role="status">{resumeMessage}</p>
         <a href="/resume.pdf">View current résumé</a>
      </details>}
      <dialog ref={viewer} className={styles.photoViewer} aria-label="Photo viewer" onClose={() => setViewing(false)}
         onClick={event => { if (event.target === viewer.current && !saving) viewer.current.close(); }}
         onCancel={event => {
            if (saving || editing) event.preventDefault();
            if (editing && !saving) { setEditing(false); setFeedback(""); }
         }}
         onKeyDown={event => {
            if (editing || saving) return;
            if (event.key === "ArrowLeft") selectPhoto(index - 1);
            if (event.key === "ArrowRight") selectPhoto(index + 1);
         }}>
         {selected && <div className={styles.viewerPanel}>
            <header>
               <button disabled={saving} onClick={() => viewer.current.close()} className={styles.galleryReturn} aria-label="Return to all photos">
                  <svg width="16" height="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                     <path d="M1 1h6v6H1zm8 0h6v6H9zM1 9h6v6H1zm8 0h6v6H9z" />
                  </svg>
                  All photos
               </button>
               <span>{String(index + 1).padStart(2, "0")} / {String(photos.length).padStart(2, "0")}</span>
            </header>
            <div className={styles.viewerFrame} data-editing={editing}
               onTouchStart={event => { touchStart.current = event.touches.length === 1 ? [event.touches[0].clientX, event.touches[0].clientY] : null; }}
               onTouchCancel={() => { touchStart.current = null; }}
               onTouchEnd={event => {
                  const start = touchStart.current;
                  touchStart.current = null;
                  if (!start || editing || event.touches.length) return;
                  const dx = event.changedTouches[0].clientX - start[0];
                  const dy = event.changedTouches[0].clientY - start[1];
                  if (Math.abs(dx) > 55 && Math.abs(dx) > 1.5 * Math.abs(dy)) selectPhoto(index + (dx < 0 ? 1 : -1));
               }}>
               {viewing && <Image src={selected.src} alt={selected.caption} fill unoptimized />}
            </div>
            <div className={styles.viewerRail}>
            {!editing && <div className={styles.viewerControls}>
               <span>{selected.caption}</span>
               {canUpload && selected.name && <button className={styles.editTrigger} onClick={() => {
                  setDraftCaption(selected.caption); setEditing(true); setFeedback("");
               }}>Edit caption</button>}
            </div>}
            {viewing && !editing && photos.length > 1 && <div role="group" aria-label="Choose a photograph" className={styles.filmstrip}>
               {photos.map((photo, position) => (
                  <button type="button" key={photo.src} aria-label={`View photo ${position + 1}: ${photo.caption}`}
                     aria-current={position === index ? "true" : undefined} onClick={() => selectPhoto(position)}>
                     <Image src={photo.src} alt="" width={66} height={48} unoptimized />
                  </button>
               ))}
            </div>}
            {canUpload && selected.name && editing && <form className={styles.captionEditor} onSubmit={saveCaption}>
               <div className={styles.editorHeading}>
                  <label htmlFor="photo-caption">Edit caption</label>
                  <span>{draftCaption.length} / 80</span>
               </div>
               <textarea id="photo-caption" name="caption" autoFocus required maxLength={80}
                  rows={2} value={draftCaption} disabled={saving} onChange={event => setDraftCaption(event.target.value)} />
               <div className={styles.editorActions}>
                  <button type="button" disabled={saving} onClick={() => { setEditing(false); setFeedback(""); }}>Cancel</button>
                  <button type="submit" disabled={saving || !draftCaption || draftCaption === selected.caption}>
                     {saving ? "Saving…" : "Save caption"}
                  </button>
               </div>
            </form>}
            {feedback && <p role="status">{feedback}</p>}
            </div>
         </div>}
      </dialog>
   </PortfolioLayout>;
}

export async function getServerSideProps({ req, res, query }) {
   const { blobConfigured } = await import("@/lib/blob-config");
   const { getPhotos, uploadsAvailable } = await import("@/lib/gallery");
   const { authConfigured, isGalleryOwner } = await import("@/lib/gallery-auth");
   const signInAvailable = authConfigured() && uploadsAvailable();

   res.setHeader("Cache-Control", "private, no-store");
   return {
      props: {
         photos: await getPhotos(),
         canUpload: signInAvailable && isGalleryOwner(req),
         directUpload: blobConfigured(),
         presigned: Boolean(process.env.BLOB_STORE_ID && process.env.BLOB_WEBHOOK_PUBLIC_KEY),
         signInMessage: query.signin === "denied" ? "Only the Gallery owner can upload photos."
            : query.signin === "failed" ? "GitHub sign-in failed. Try again." : "",
      },
   };
}
