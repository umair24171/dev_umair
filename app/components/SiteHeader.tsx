'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef } from 'react';
import Logo from './Logo';
import TrackedLink from './TrackedLink';

const links = [
  ['Services', '/services'], ['Work', '/work'], ['Products', '/products'], ['Pricing', '/pricing'],
  ['About', '/about'], ['Insights', '/blog'],
];

export default function SiteHeader() {
  const pathname = usePathname();
  const panel = useRef<HTMLDialogElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width:761px)');
    function onChange() {
      if (desktop.matches) panel.current?.close();
    }
    desktop.addEventListener('change', onChange);
    return () => desktop.removeEventListener('change', onChange);
  }, []);

  const navigation = links.map(([name, href]) =>
    <Link key={href} href={href}
      aria-current={pathname === href ? 'page' : pathname.startsWith(href + '/') ? 'location' : undefined}
      onClick={() => panel.current?.close()}>{name}</Link>
  );

  return <header className="mast">
    <div className="wrap mast-in">
      <Link href="/" aria-label="BuildZn home"><Logo /></Link>
      <nav className="desktop-nav" aria-label="Main navigation">{navigation}</nav>
      <TrackedLink className="head-contact" href="/contact" location="header">Let’s talk</TrackedLink>
      <button type="button" ref={trigger} className="menu" aria-label="Open menu"
        aria-controls="mobile-menu" aria-haspopup="dialog" onClick={() => panel.current?.showModal()}>
        <span /><span />
      </button>
    </div>
    <dialog ref={panel} id="mobile-menu" aria-label="Navigation menu" onClose={() => trigger.current?.focus()}
      onKeyDown={event => {
        if (event.key !== 'Tab') return;
        const items = event.currentTarget.querySelectorAll<HTMLElement>('button, a[href]');
        const first = items[0], last = items[items.length - 1];
        if (event.shiftKey && event.target === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && event.target === last) {
          event.preventDefault();
          first.focus();
        }
      }}>
      <div className="mobile-menu-top">
        <Logo />
        <button type="button" className="close" aria-label="Close menu" onClick={() => panel.current?.close()} />
      </div>
      <nav aria-label="Mobile navigation">
        {navigation}
        <Link href="/contact" onClick={() => panel.current?.close()}>Discuss your workflow</Link>
      </nav>
    </dialog>
  </header>;
}
