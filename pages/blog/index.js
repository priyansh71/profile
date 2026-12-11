import Link from "next/link";
import PortfolioLayout from "@/components/PortfolioLayout";
import styles from "@/styles/Portfolio.module.css";

export default function Blog() {
   return <PortfolioLayout title="Blog">
      <div className={styles.pageIntro}>
         <p className={styles.eyebrow}>Writing archive</p>
         <h1>Blog</h1>
      </div>
      <section className={styles.section} aria-label="Articles">
         <Link className={styles.archiveItem} href="/blog/deaudit">
            <span>How DeAudit was built</span><span>Project notes ↗</span>
         </Link>
      </section>
   </PortfolioLayout>;
}
