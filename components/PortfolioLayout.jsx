import { useEffect, useRef, useState } from "react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import styles from "@/styles/Portfolio.module.css";

export const destinations = [
   ["/", "Home"],
   ["/projects", "Projects"],
   ["/experience", "Experience"],
   ["/tech-stack", "Tech Stack"],
   ["/gallery", "Gallery"],
   ["/blog", "Blog"],
];

const contacts = {
   GitHub: "https://github.com/priyansh71",
   LinkedIn: "https://www.linkedin.com/in/priyansh-vyas/",
   Email: "mailto:priyanshvyas710@gmail.com",
   Résumé: "/resume.pdf",
};

export function ContactLinks() {
   return <div className={styles.links}>
      {Object.entries(contacts).map(([name, href]) => <a key={name} href={href}>{name}</a>)}
   </div>;
}

export default function PortfolioLayout({ title, children, className = "" }) {
   const { asPath } = useRouter();
   const current = asPath.split(/[?#]/)[0];
   const [menuOpen, setMenuOpen] = useState(false);
   const [light, setLight] = useState(false);
   const [query, setQuery] = useState("");
   const search = useRef(null);
   const searchResults = [...destinations, ["/blog/deaudit", "How DeAudit was built"]]
      .filter(([, label]) => label.toLowerCase().includes(query.trim().toLowerCase()));

   useEffect(() => {
      function openOnShortcut(event) {
         if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
            event.preventDefault();
            if (!search.current.open) search.current.showModal();
         }
      }
      window.addEventListener("keydown", openOnShortcut);
      return () => window.removeEventListener("keydown", openOnShortcut);
   }, []);

   useEffect(() => {
      setLight(window.localStorage.getItem("portfolio-theme") === "light");
   }, []);

   function toggleTheme() {
      window.localStorage.setItem("portfolio-theme", light ? "dark" : "light");
      setLight(!light);
   }

   return <div className={`${styles.site} ${className}`.trim()} data-theme={light ? "light" : "dark"} id="top">
      <Head><title>{title} · Priyansh Vyas</title></Head>
      <header className={styles.header}>
         <Link className={styles.brand} href="/">
            Priyansh Vyas
         </Link>
         <nav id="site-navigation" data-open={menuOpen} aria-label="Main navigation">
            {destinations.map(([href, name]) => (
               <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={current === href ? "page" : undefined}>{name}</Link>
            ))}
         </nav>
         <div className={styles.actions}>
         <button type="button" className={styles.menuToggle} aria-expanded={menuOpen} aria-controls="site-navigation" onClick={() => setMenuOpen(open => !open)}>{menuOpen ? "Close" : "Menu"}</button>
         <button type="button" onClick={() => search.current.showModal()} aria-label="Search site" title="Search (Ctrl or Cmd + K)">
            <span className={styles.searchIcon} aria-hidden="true" />
         </button>
         <button type="button" onClick={toggleTheme} aria-label={light ? "Switch to dark theme" : "Switch to light theme"}>
            <span aria-hidden="true">{light ? "☾" : "☀"}</span>
         </button>
         </div>
      </header>
      <dialog ref={search} className={styles.searchDialog} aria-labelledby="search-title" onClose={() => setQuery("")}>
         <div className={styles.sectionHeader}>
            <h2 id="search-title">Search</h2>
            <button type="button" onClick={() => search.current.close()} aria-label="Close search">×</button>
         </div>
         <input type="search" aria-label="Search pages and posts" placeholder="Search pages and posts" value={query} onChange={(event) => setQuery(event.target.value)} />
         {searchResults.length ? <ul>
            {searchResults.map(([href, name]) => <li key={href}>
               <Link href={href} onClick={() => search.current.close()}>{name} <span aria-hidden="true">↗</span></Link>
            </li>)}
         </ul> : <p role="status">No matching pages or posts.</p>}
      </dialog>
      <main className={styles.main}>{children}</main>
      <footer className={styles.footer}>
         <a href="#top">Back to top <span aria-hidden="true">↑</span></a>
      </footer>
   </div>;
}
