import Image from "next/image";
import profile from "@/assets/Myself.json";
import styles from "@/styles/Portfolio.module.css";

const projects = [
   {
      name: "F1 Unbeaten",
      stack: "Formula 1 · TypeScript",
      description: "A dream Formula 1 season simulator that pairs a historical race calendar with drivers and constructors from different eras.",
      color: styles.peach,
      logo: "/projects/f1-unbeaten.svg",
      href: "https://github.com/priyansh71/f1-unbeaten",
      link: "GitHub repository",
      demo: "https://f1-unbeaten.vercel.app",
   },
   { name: "NiftyClick", mark: "N", stack: "Solana · Flutter · Metaplex", description: profile.Projects[0], color: styles.lavender, href: "https://blog.superteam.fun/p/superteam-monthly-update-sep-2022", link: "Superteam project mention" },
   { name: "DeAudit", stack: "Polygon · Smart contracts", description: profile.Projects[1], color: styles.peach, logo: "/projects/deaudit.png", href: "https://github.com/arihantbansal/deaudit", link: "GitHub repository" },
   { name: "AUGSD Tools", stack: "BITS Goa · Full-stack", description: profile.Projects[2], color: styles.sage, logo: "/projects/augsd.png", href: "https://github.com/arc-bits-goa/AUGSD-Software-Home-Page", link: "AUGSD homepage repository" },
];

export default function ProjectShelf() {
   return <div className={styles.shelf}>
      {projects.map(({ name, mark, stack, description, color, logo, href, link, demo }) => (
         <article key={name} className={styles.project}>
            <div className={`${styles.cover} ${color}`} aria-hidden="true">
               {logo ? <Image src={logo} alt="" width={108} height={108} /> : <span>{mark}</span>}
            </div>
            <div className={styles.projectHeading}>
               <h3>{name}</h3>
               <p className={styles.note}>{stack}</p>
            </div>
            <p className={styles.projectDescription}>{description}</p>
            <div className={styles.projectLinks}>
               <a className={styles.textLink} href={href}>{link} <span aria-hidden="true">↗</span></a>
               {demo && <a className={styles.textLink} href={demo}>Live simulator <span aria-hidden="true">↗</span></a>}
            </div>
         </article>
      ))}
   </div>;
}
