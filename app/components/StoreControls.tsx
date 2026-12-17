'use client';
import Link from 'next/link';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { catalog } from '@/lib/catalog';

const paths = {
  save: 'M6 4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v17l-6-4-6 4Z',
  search: 'M17 10.5a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM15 15l6 6',
  all: 'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
  spark: 'M10 4Q9 12 2 13q7 1 8 9 1-8 8-9-7-1-8-9ZM19 2v6m-3-3h6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  sort: 'M7 4v16m-4-4 4 4 4-4m6 4V4m-4 4 4-4 4 4',
  down: 'M6 10l6 6 6-6',
  close: 'M5 5l14 14M19 5 5 19',
  receipt: 'M5 3h14v18l-4-2-3 2-3-2-4 2ZM9 8h6m-6 5h4',
  users: 'M15 7a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM3 21v-1a7 6 0 0 1 14 0v1M18 4q5 4 0 7m1 4q3 2 2 6',
  lead: 'M3 4h18l-7 8v7l-4 2v-9Z',
};
export function Icon({ name, size = 18, fill = false }: { name: keyof typeof paths; size?: number; fill?: boolean }) {
  return <svg aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill={fill ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d={paths[name]}/></svg>;
}

const storageKey = 'buildzn-saved-tools';
let memory: string | undefined;
function subscribe(update: () => void) {
  window.addEventListener('storage', update);
  window.addEventListener(storageKey, update);
  return () => { window.removeEventListener('storage', update); window.removeEventListener(storageKey, update); };
}
function read() {
  try { return memory ?? localStorage.getItem(storageKey) ?? ''; } catch { return memory ?? ''; }
}
function useSaved() {
  const ids = useSyncExternalStore(subscribe, read, () => '').split(',');
  return catalog.filter(item => ids.includes(item.art));
}
export function Save({ art, name }: { art: string; name: string }) {
  const saved = useSaved().map(item => item.art);
  const active = saved.includes(art);
  function toggle() {
    const next = (active ? saved.filter(id => id !== art) : [...saved, art]).join(',');
    try { localStorage.setItem(storageKey, next); memory = undefined; } catch { memory = next; }
    window.dispatchEvent(new Event(storageKey));
  }
  return <button type="button" className="save-tool" onClick={toggle} aria-pressed={active} aria-label={active ? 'Remove ' + name + ' from saved' : 'Save ' + name}><Icon name="save" size={19} fill={active}/></button>;
}

type Guide = { href: string; name: string; keywords: string };
export function StoreControls({ guides }: { guides: Guide[] }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState('');
  const [query, setQuery] = useState('');
  const saved = useSaved();
  function show(next: string) {
    setMode(next);
    setQuery('');
    dialog.current?.showModal();
    if (next === 'search') requestAnimationFrame(() => input.current?.focus());
  }
  useEffect(() => {
    function shortcuts(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k' && !document.querySelector('dialog[open]')) {
        e.preventDefault();
        show('search');
      }
    }
    window.addEventListener('keydown', shortcuts);
    return () => window.removeEventListener('keydown', shortcuts);
  }, []);
  const tokens = query.trim().toLowerCase().split(/\s+/);
  const results = !mode ? [] : mode === 'saved' ? saved : [...catalog, ...guides].filter(item =>
    tokens.every(term => (item.name + ' ' + item.keywords + ('text' in item ? ' ' + item.text : '')).toLowerCase().includes(term)));
  return <div className="utilities">
    <button className="find-toggle" onClick={() => show('search')} aria-haspopup="dialog" aria-label="Search tools and guides"><Icon name="search" size={20}/><span>Search</span><kbd>⌘ K</kbd></button>
    <button className="saved-toggle" onClick={() => show('saved')} aria-haspopup="dialog" aria-label={'Saved tools, ' + saved.length}><Icon name="save" size={22}/>{saved.length > 0 && <b>{saved.length}</b>}</button>
    <dialog ref={dialog} onClose={event => {
      // A queued close from Escape may arrive after Ctrl+K reopens search.
      if (!event.currentTarget.open) { setMode(''); setQuery(''); }
    }} className="finder" aria-labelledby="finder-title" onClick={e => { if (e.target === e.currentTarget) dialog.current?.close(); }}>
      <div>
        <div className="finder-head"><h2 id="finder-title">{mode === 'saved' ? 'Saved tools' : 'Search tools and guides'}</h2>
          <button type="button" aria-label="Close" onClick={() => dialog.current?.close()}><Icon name="close" size={21}/></button></div>
        {mode === 'search' ? <input type="search" aria-label="Search the store" placeholder="Try invoices, HubSpot or missing leads" autoComplete="off" maxLength={80} ref={input} value={query} onChange={event => setQuery(event.target.value)}/> : <p>Bookmarks are saved in this browser.</p>}
        <div className="find-results">
          {results.map(item => <div key={item.href}>
            <Link href={item.href} prefetch={false} onClick={() => dialog.current?.close()}><span>{'price' in item ? (item.price ? '$' + item.price : 'Free') : 'Guide'}</span>{item.name}</Link>
            {'art' in item && typeof item.art === 'string' && <Save art={item.art} name={item.name}/>}
          </div>)}
          {!results.length && <p role="status">{mode === 'saved' ? 'Use the bookmark on any tool to keep it here.' : 'No matches. Try a shorter search.'}</p>}
        </div>
        {mode && <Link href="/products" className="text-link" onClick={() => dialog.current?.close()}>Browse all products →</Link>}
      </div>
    </dialog>
  </div>;
}
