import Image from "next/image";
import portrait from "@/assets/myself.jpg";
import PortfolioLayout, { ContactLinks } from "@/components/PortfolioLayout";
import styles from "@/styles/Portfolio.module.css";

export default function Home() {
   return <PortfolioLayout title="Software Engineer" className={styles.home}>
      <div className={styles.intro}>
         <div className={styles.hero}>
            <div className={styles.heroHeading}>
               <p className={styles.eyebrow}>Software Engineer II · Wayfair</p>
               <h1>Priyansh Vyas</h1>
            </div>
            <div className={styles.heroBody}>
               <p className={styles.lead}>I build software. I’m 24, originally from Bikaner, Rajasthan, and currently living in Bengaluru.</p>
               <p className={styles.bio}>I studied computer science at BITS Pilani, Goa Campus.</p>
               <p className={styles.bio}>
                  On weekends I follow Tottenham Hotspur in football and Ferrari in Formula 1. I’m a fan of Star Wars, HBO’s <em>Succession</em>, and Batman, and I log movies on <a href="https://letterboxd.com/priyansh71/">Letterboxd</a>.
               </p>
               <p className={styles.bio}>
                  I listen to Linkin Park, Jagjit Singh, Ankit Tiwari, Cigarettes After Sex, Radiohead, Tame Impala, and Joji. Find me on <a href="https://open.spotify.com/user/31p63gpkkyycyxyujobxyhki6pc4">Spotify</a>.
               </p>
               <ContactLinks />
            </div>
         </div>
         <Image className={styles.portrait} src={portrait} alt="Priyansh Vyas" sizes="(max-width: 620px) 20vw, (max-width: 900px) 33vw, 384px" priority />
      </div>
   </PortfolioLayout>;
}
