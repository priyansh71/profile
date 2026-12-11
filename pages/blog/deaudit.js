import Link from "next/link";
import PortfolioLayout from "@/components/PortfolioLayout";
import styles from "@/styles/Portfolio.module.css";

export default function DeAuditArticle() {
   return <PortfolioLayout title="How DeAudit was built">
      <article className={styles.prose}>
         <Link className={styles.textLink} href="/blog">← Blog</Link>
         <div className={styles.pageIntro}>
            <p className={styles.eyebrow}>Project notes · Polygon BUIDL IT</p>
            <h1>How DeAudit was built</h1>
         </div>
         <p>DeAudit started as a hackathon project built by Ameya Deshmukh, Priyansh Vyas, and Arihant Bansal. The team explored whether a prediction marketplace could help coordinate and fund smart contract audits.</p>
         <h2>What went on-chain</h2>
         <p>The team separated the information the contracts needed to enforce outcomes from the data the web app needed to display them. Critical data stayed on-chain, while an off-chain server handled additional application data.</p>
         <h2>Connecting the web app</h2>
         <p>The frontend used Next.js. The team had to decide how to render views, submit transactions, and reflect contract events in the interface. The repository documents the prototype and the trade-offs behind it.</p>
         <a className={styles.textLink} href="https://github.com/arihantbansal/deaudit">Read the project README on GitHub ↗</a>
      </article>
   </PortfolioLayout>;
}
