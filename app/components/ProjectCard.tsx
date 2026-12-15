import Link from 'next/link';
import { projects } from '@/lib/site';

const samples: Record<string, [string, string]> = {
  'inquiry-assistant': ['Review an inquiry', 'Turn a form submission into a structured lead and a reply for approval.'],
  'support-assistant': ['Answer a support question', 'Check a request against source policies and flag questions for a person.'],
  'document-processing': ['Validate an invoice', 'Extract the fields, correct a total and download a reviewed record.'],
};

export default function ProjectCard({ project }: { project: (typeof projects)[number] }) {
  const sample = samples[project.slug];
  if (sample) return <Link className="work-sample project-card" href={`/work/${project.slug}`}>
    <div className="work-sample-image" data-illustration={project.slug} aria-hidden="true"/>
    <div className="work-sample-info">
      <span className="work-run-label">Interactive sample</span>
      <h3>{sample[0]}</h3><p>{sample[1]}</p><span className="work-open">Run workflow</span>
    </div>
  </Link>;
  return <Link className="work-row project-card" href={`/work/${project.slug}`}>
    <div><span className="work-kind">{project.category}</span><h3>{project.name}</h3></div><p>{project.summary}</p>
  </Link>;
}
