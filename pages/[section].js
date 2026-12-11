import profile from "@/assets/Myself.json";
import PortfolioLayout from "@/components/PortfolioLayout";
import ProjectShelf from "@/components/ProjectShelf";
import styles from "@/styles/Portfolio.module.css";

const pages = {
   projects: { title: "Projects", label: "Project shelf", subtitle: "When I find the time outside of work, I end up working on some personal projects like these." },
   experience: { title: "Experience", label: "Career", subtitle: "Roles, education, and milestones." },
   "tech-stack": { title: "Tech Stack", label: "Tools", subtitle: "Languages, libraries, and tools I’ve worked with." },
};

function Entries({ title, entries }) {
   return <section className={styles.section}>
      {title && <h2>{title}</h2>}
      <ul className={styles.entries}>{entries.map((entry) => <li key={entry}>{entry}</li>)}</ul>
   </section>;
}

function Experience() {
   return <>
      <section className={styles.section}>
         <h2>Work & communities</h2>
         <ol className={styles.timeline}>
            {profile.Experience.map((entry) => {
               const [role, period] = entry.split(" [");
               return <li key={entry}>
                  <p className={styles.note}>{period?.replace(/\]$/, "")}</p>
                  <h3>{role.replace(/\.$/, "")}</h3>
               </li>;
            })}
         </ol>
      </section>
      <Entries title="Education" entries={profile.Education} />
      <Entries title="Achievements" entries={profile.Achievments} />
      <Entries title="Certifications & teaching" entries={profile.Certifications} />
   </>;
}

function TechStack() {
   return <>
      <section className={styles.section}>
         <h2>Languages & tools</h2>
         <ul className={styles.skills}>{profile.TechStack.map(([skill]) => <li key={skill}>{skill}</li>)}</ul>
      </section>
      <Entries title="What I’m learning" entries={profile.Learning} />
   </>;
}

export default function PortfolioSection({ section }) {
   const { title, label, subtitle } = pages[section];
   return <PortfolioLayout title={title}>
      <div className={styles.pageIntro}>
         <p className={styles.eyebrow}>{label}</p>
         <h1>{title}</h1>
         <p className={styles.lead}>{subtitle}</p>
      </div>
      {section === "projects" && <>
         <section className={styles.section}><ProjectShelf /></section>
         <Entries title="More development work" entries={profile.Projects.slice(3)} />
      </>}
      {section === "experience" && <Experience />}
      {section === "tech-stack" && <TechStack />}
   </PortfolioLayout>;
}

export function getStaticPaths() {
   return { paths: Object.keys(pages).map((section) => ({ params: { section } })), fallback: false };
}

export function getStaticProps({ params }) {
   return { props: { section: params.section } };
}
