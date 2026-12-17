'use client';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
const DemoWorkbench = dynamic(() => import('./DemoWorkbench'));

const workflows = [
  { slug: 'inquiry-assistant', name: 'Lead intake' },
  { slug: 'support-assistant', name: 'Support' },
  { slug: 'document-processing', name: 'Invoices' },
];

export default function WorkflowPreview() {
  const modal = useRef<HTMLDialogElement>(null);
  const [active, setActive] = useState(0);
  const [visited, setVisited] = useState<number[]>([]);

  function choose(index: number) {
    setActive(index);
    setVisited(previous => previous.includes(index) ? previous : [...previous, index]);
    modal.current?.scrollTo(0, 0);
  }

  function preview(index: number) {
    choose(index);
    modal.current?.showModal();
  }

  return <>
    <button type="button" className="btn secondary" aria-haspopup="dialog" onClick={() => preview(0)}>Try a demo</button>
    <dialog ref={modal} id="sample" aria-labelledby="preview-title"
      onClick={event => {
        if (event.target !== event.currentTarget) return;
        const rect = event.currentTarget.getBoundingClientRect();
        if (event.clientX < rect.left || event.clientX > rect.right ||
          event.clientY < rect.top || event.clientY > rect.bottom) modal.current?.close();
      }}>
      <div className="dialog-head">
        <h2 id="preview-title">Try a workflow</h2>
        <button className="close" aria-label="Close demo" onClick={() => modal.current?.close()} />
      </div>
      <div className="selector" role="group" aria-label="Choose a workflow">
        {workflows.map((item, index) => <button key={item.slug} aria-pressed={active === index}
          onClick={() => choose(index)}>{item.name}</button>)}
      </div>
      <div id="demo-stage" className="work-content">
        {visited.map(index => <div key={index} hidden={index !== active}>
          <DemoWorkbench slug={workflows[index].slug} />
        </div>)}
      </div>
      <Link href={'/work/' + workflows[active].slug} className="text-link" onClick={() => modal.current?.close()}>
        Read the case study
      </Link>
    </dialog>
  </>;
}
