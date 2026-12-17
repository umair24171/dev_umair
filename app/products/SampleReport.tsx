'use client';

import { useState } from 'react';
import type { Product, SampleRow } from '@/lib/products';
import { track } from '@/app/components/Analytics';
import styles from './products.module.css';

export default function SampleReport({ rows, columns, samples }: Pick<Product, 'rows' | 'columns' | 'samples'>) {
  const [filter, setFilter] = useState<'All' | SampleRow['group']>('All');
  const options = ['All' as const, 'Review' as const, ...new Set(rows.map(row => row.group).filter(group => group !== 'Review'))];
  const visible = rows.map((row, index) => ({ ...row, number: index + 1 })).filter(row => filter === 'All' || row.group === filter);
  return <section className={styles.report} id="sample-report" aria-labelledby="report-title">
    <div className={styles.reportHead}>
      <div><h2 id="report-title">Sample report</h2>
        <p>Explore the results from eight fictional records. Row numbers exclude the header.</p></div>
      <div className={styles.downloads}>{samples.map(([label, file]) =>
        <a key={file} download href={'/products/' + file} onClick={() => track('product_sample_download')}>
          <span aria-hidden="true">↓ </span>{label}</a>)}</div>
    </div>
    <div className={styles.filters} role="group" aria-label="Filter sample rows">
      {options.map(value => <button key={value} type="button" aria-pressed={value === filter}
        onClick={() => { setFilter(value); track('product_sample_filter'); }}>
        {value} <span>{value === 'All' ? rows.length : rows.filter(row => row.group === value).length}</span>
      </button>)}
    </div>
    <div className={styles.table} tabIndex={0} role="region" aria-label="Sample records">
      <table><thead><tr><th scope="col">Row</th><th scope="col">{columns[0]}</th><th scope="col">{columns[1]}</th><th scope="col">Result</th><th scope="col">Reason</th></tr></thead>
        <tbody>{visible.map(row => <tr key={row.number}>
          <td>{row.number}</td><th scope="row">{row.record}</th><td>{row.key}</td>
          <td><span className={row.group === 'Review' ? styles.flag : styles.ok}>{row.group}</span></td><td>{row.reason}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <div className={styles.reportHead}>
      <p role="status" className={styles.count}>Showing {visible.length} of {rows.length} rows</p>
      <a className="text-link" href="#order">See license options ↓</a>
    </div>
  </section>;
}
