'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { PAPER_EVENT, readPaper, type PaperPosition } from '@/lib/paper-book';

export default function SimulatedPositions() {
  const [rows, setRows] = useState<PaperPosition[]>([]);
  useEffect(() => {
    const load = () => setRows(readPaper());
    load();
    window.addEventListener(PAPER_EVENT, load);
    window.addEventListener('storage', load);
    return () => {
      window.removeEventListener(PAPER_EVENT, load);
      window.removeEventListener('storage', load);
    };
  }, []);
  if (!rows.length) return null;
  return <section className="surface" aria-label="Simulated positions" style={{ marginBottom: 16, padding: 16 }}>
    <h2 style={{ fontSize: 16, lineHeight: 1.3, fontWeight: 600 }}>Simulated positions</h2>
    <p style={{ color: 'var(--muted)', fontSize: 12, lineHeight: 1.5, margin: '6px 0 10px' }}>Paper only. No funds move.</p>
    <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 8 }}>
      {rows.map(row => <li key={row.id}><Link href={`/app/market/${row.marketId}`}>{row.name}</Link> {row.side} {row.amount} USDC</li>)}
    </ul>
  </section>;
}
