'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useState } from 'react';
import { catalog } from '@/lib/catalog';
import { Icon, Save } from './StoreControls';

const filters = [['All products','all'], ['CRM','users'], ['Invoices','receipt'], ['Lead tracking','lead'], ['Free tools','spark']] as const;

export default function Catalog({ free = false }: { free?: boolean }) {
  const [filter, select] = useState('All products');
  const [sort, change] = useState('Featured');
  const items = catalog.filter(item => (!free || !item.price) && (filter === 'All products' || item.task === filter || (filter === 'Free tools' && !item.price)));
  if (sort === 'Price: low to high') items.sort((a,b) => a.price - b.price);
  if (sort === 'Price: high to low') items.sort((a,b) => b.price - a.price);
  if (sort === 'Name A–Z') items.sort((a,b) => a.name.localeCompare(b.name));
  return <section className="inventory" id="catalog" aria-label="Store catalog">
    {!free && <div className="catalog-bar">
      <div className="catalog-filters" role="group" aria-label="Filter products">
        {filters.map(([label,icon]) => <button key={label} type="button" aria-pressed={label === filter} onClick={() => select(label)}><Icon name={icon} size={16}/>{label}</button>)}
      </div>
      <label className="sort-shop"><Icon name="sort" size={16}/>{sort}<Icon name="down" size={15}/>
        <select aria-label="Sort products" value={sort} onChange={e => change(e.currentTarget.value)}>
          {['Featured','Price: low to high','Price: high to low','Name A–Z'].map(label => <option key={label}>{label}</option>)}
        </select>
      </label>
    </div>}
    <span aria-live="polite" className="sr-shop">{items.length} {items.length === 1 ? 'product' : 'products'}</span>
    <div className="stock">
      {items.map(({ name, art, price, task, text, href }) => <article className="item" key={href}>
        <div className={'art art-' + art}><Image src={'/shop/' + art + '.svg'} width={400} height={216} unoptimized alt=""/><Save art={art} name={name}/></div>
        <div className="listing">
          <div className="item-meta">{task}<i/>{price ? 'Offline CSV tool' : art === 'mapper' ? 'AI tool' : 'Browser tool'}</div>
          <h2><Link href={href}>{name}</Link></h2>
          <p>{text}</p>
          <div className="item-action"><b>{price ? '$' + price : 'Free'}</b>{price ? 'USD once' : 'in your browser'}<span>{price ? 'View product' : 'Open tool'} <Icon name="arrow" size={17}/></span></div>
        </div>
      </article>)}
    </div>
  </section>;
}
