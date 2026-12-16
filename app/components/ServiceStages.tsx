import Link from 'next/link';
import { services } from '@/lib/site';
import styles from './ServiceStages.module.css';

export const stages = [
  { key: 'build', title: 'Build', text: 'Custom software for your team or your customers.',
    slugs: ['ai-product-development', 'ai-agents', 'workflow-automation'] },
  { key: 'launch', title: 'Launch', text: 'Get a first version into the hands of real users.',
    slugs: ['ai-mvp-development', 'api-integrations'] },
  { key: 'maintain', title: 'Maintain', text: 'Fix what breaks and keep improving after launch.',
    slugs: ['maintenance-support', 'ai-product-rescue', 'automation-repair'] },
];

export function DiagonalArrow() {
  return <svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 19 19 5M5 5h14v14"/></svg>;
}

export function StageArt({ stage }: { stage: string }) {
  return <span className={styles.art + ' ' + styles[stage]} aria-hidden="true" />;
}

export default function ServiceStages() {
  return <section aria-label="Studio services" id="studio-services" className={'wrap ' + styles.stages}>
    {stages.map(group => <section key={group.key} className={styles.stage}>
      <Link className={styles.cover} href={'/services#' + group.key}>
        <div>
          <h2>{group.title}</h2>
          <p>{group.text}</p>
        </div>
        <StageArt stage={group.key} />
      </Link>
      <div className={styles.links}>
        {group.slugs.map(slug => <Link key={slug} href={'/services/' + slug}>
          {services.find(item => item.slug === slug)?.name}<DiagonalArrow />
        </Link>)}
        {group.key === 'launch' && <Link href="/services/ai-product-development#agency">White-label development<DiagonalArrow /></Link>}
      </div>
    </section>)}
  </section>;
}
