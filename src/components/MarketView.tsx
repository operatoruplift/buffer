'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { autoUpdate, flip, FloatingPortal, offset, shift, useFloating } from '@floating-ui/react';
import { Icon } from '@/components/Icons';
import { TokenIcon } from '@/components/TokenIcon';
import { PortfolioChart } from '@/components/PortfolioChart';

const RANGES = ['7D', '30D', '60D', '90D'] as const;

/** A small live column of vertical bars per pair: volume over recent ticks. */
function VolumeSpark({ index, base }: { index: number; base: number[] }) {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setTick((value) => value + 1), 2400);
    return () => window.clearInterval(id);
  }, []);
  return (
    <span className="buffer-volume-spark" aria-hidden="true">
      {base.map((value, i) => {
        const height = Math.max(10, Math.min(100, value + Math.sin((i + tick) * 0.9 + index) * 16));
        return <i key={i} style={{ height: `${Math.round(height)}%` }} />;
      })}
    </span>
  );
}

/** Inline range pill that opens a floating list of 7/30/60/90 day windows. */
function PortfolioRange({ range, onChange }: { range: string; onChange: (range: string) => void }) {
  const [open, setOpen] = useState(false);
  const { refs, floatingStyles } = useFloating({
    open,
    onOpenChange: setOpen,
    placement: 'bottom-start',
    whileElementsMounted: autoUpdate,
    middleware: [offset(6), flip(), shift()],
  });
  return <>
    <button ref={refs.setReference} type="button" className="buffer-bento-range" aria-expanded={open} aria-haspopup="listbox" onClick={() => setOpen((value) => !value)}>{range}</button>
    {open && <FloatingPortal>
      <div ref={refs.setFloating} style={floatingStyles} className="buffer-bento-range-menu" role="listbox" aria-label="Portfolio range">
        {RANGES.map((option) => <button key={option} type="button" role="option" aria-selected={option === range} className={option === range ? 'is-active' : ''} onClick={() => { onChange(option); setOpen(false); }}>{option}</button>)}
      </div>
    </FloatingPortal>}
  </>;
}

type Row = { id: string; name: string; price: string; volume24h: string; marketCap: string };
type MarketData = { source: 'supra' | 'sample'; fetchedAt?: string; capturedAt?: string; rows: Row[] };

function symbolOf(name: string): string {
  const cleaned = name.replace(/[-_/].*$/, '').trim();
  return (cleaned.split(/\s+/)[0] || name).toUpperCase();
}

/**
 * Market view: a column of rows with the on-chain prices the Supra proxy
 * serves, falling back to the captured sample (clearly labelled).
 */
export function MarketView({ src, aside }: { src?: string; aside?: ReactNode }) {
  const [data, setData] = useState<MarketData | null>(null);
  const [failed, setFailed] = useState(false);
  const [discoverOpen, setDiscoverOpen] = useState(false);
  const [range, setRange] = useState('30D');

  useEffect(() => {
    let alive = true;
    fetch('/api/markets')
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error(String(response.status)))))
      .then((body: MarketData) => { if (alive) setData(body); })
      .catch(() => { if (alive) setFailed(true); });
    return () => { alive = false; };
  }, []);

  const rows = data?.rows.slice(0, 8) ?? [];

  return <section className="buffer-markets" aria-label="Market prices">
    <div className="buffer-markets-inner">
      <div className="buffer-markets-list">
        <div className="buffer-market-header" aria-hidden="true">
          <span>Market</span>
          <span>Price</span>
          <span>24h volume</span>
          <span>Market cap</span>
          <span />
        </div>
        {rows.map((row) => <div key={row.id} className="buffer-market-row">
          <span className="buffer-market-identity">
            <span className="buffer-market-token" aria-hidden="true"><span className="buffer-market-token-inner"><TokenIcon asset={symbolOf(row.name)} size={34} /></span></span>
            <span className="buffer-market-name">{row.name}</span>
          </span>
          <span className="buffer-market-price">{row.price}</span>
          <span className="buffer-market-meta">{row.volume24h}</span>
          <span className="buffer-market-meta">{row.marketCap}</span>
          <span className="buffer-market-arrow" aria-hidden="true"><Icon name="arrow" size={16} /></span>
        </div>)}
        {!rows.length && !failed && Array.from({ length: 8 }, (_, index) => <div key={index} className="buffer-market-row buffer-market-skeleton" aria-hidden="true">
          <span className="buffer-market-identity">
            <span className="buffer-skeleton buffer-skeleton-token" />
            <span className="buffer-skeleton buffer-skeleton-name" />
          </span>
          <span className="buffer-skeleton buffer-skeleton-cell" />
          <span className="buffer-skeleton buffer-skeleton-cell" />
          <span className="buffer-skeleton buffer-skeleton-cell" />
          <span />
        </div>)}
        {!rows.length && failed && <div className="buffer-market-row buffer-market-empty">
          <span className="buffer-market-name">Could not load prices.</span>
        </div>}
        <div className="buffer-market-tail">
          <div className="buffer-market-fade" aria-hidden="true" />
          <button type="button" className="buffer-market-discover" aria-expanded={discoverOpen} onClick={() => setDiscoverOpen((open) => !open)}>Discover new prediction markets <span className="buffer-discover-stack" aria-hidden="true"><span /><span /><span /></span> <Icon name="arrow" size={14} /></button>
          {discoverOpen && <div className="buffer-market-cards" role="list">
            <article className="buffer-market-card" role="listitem">
              <span className="buffer-market-card-kicker">Prediction</span>
              <h4>ETH closes above $4k this month?</h4>
              <div className="buffer-market-card-bar" aria-hidden="true"><span style={{ width: '64%' }} /></div>
              <small>64% implied · settles on the Supra read</small>
            </article>
            <article className="buffer-market-card" role="listitem">
              <span className="buffer-market-card-kicker">Prediction</span>
              <h4>BTC dominance under 55% by Friday?</h4>
              <div className="buffer-market-card-bar" aria-hidden="true"><span style={{ width: '41%' }} /></div>
              <small>41% implied · one source per leg</small>
            </article>
            <article className="buffer-market-card" role="listitem">
              <span className="buffer-market-card-kicker">Prediction</span>
              <h4>SOL higher at the weekly close?</h4>
              <div className="buffer-market-card-bar" aria-hidden="true"><span style={{ width: '57%' }} /></div>
              <small>57% implied · every number traceable</small>
            </article>
          </div>}
        </div>
        <div className="buffer-market-bento" aria-label="Market summary">
          <div className="buffer-bento-tile buffer-bento-lead buffer-volume-tile" aria-label="Pair volume">
            {(() => {
              const pairs = rows.slice(0, 5);
              const values = pairs.map((row, i) => Number.parseFloat((row.volume24h || '').replace(/[^0-9.]/g, '')) || 80 - i * 12);
              const max = Math.max(...values, 1);
              return pairs.map((row, i) => {
                const base = Array.from({ length: 16 }, (_, k) => 25 + 70 * Math.abs(Math.sin(k * 0.7 + i * 1.3)));
                return (
                  <div key={row.id} className="buffer-volume-row" style={{ animationDelay: `${i * 90}ms` }}>
                    <span className="buffer-volume-token" aria-hidden="true"><TokenIcon asset={symbolOf(row.name)} size={22} /></span>
                    <span className="buffer-volume-lines">
                      <span className="buffer-volume-name">{row.name}</span>
                      <VolumeSpark index={i} base={base} />
                    </span>
                  </div>
                );
              });
            })()}
          </div>
          <div className="buffer-bento-tile">
            <span>Source</span>
            <b>{data?.source === 'supra' ? 'Supra' : 'Sample'}</b>
            <small>price proxy</small>
          </div>
          <div className="buffer-bento-tile">
            <span>Freshness</span>
            <b>{data?.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : data?.capturedAt ? new Date(data.capturedAt).toLocaleDateString([], { month: 'short', day: 'numeric' }) : 'live'}</b>
            <small>{data?.source === 'sample' ? 'captured sample' : 'last read'}</small>
          </div>
          <div className="buffer-bento-tile buffer-bento-wide">
            <p className="buffer-bento-value">
              <span><PortfolioRange range={range} onChange={setRange} /> Portfolio Value</span>
              <b>$100</b>
            </p>
            <PortfolioChart range={range} />
          </div>
        </div>
      </div>
      <aside className="buffer-markets-aside">
        {aside ?? <div className="buffer-markets-image" style={{ background: '#00ff00', ...(src ? { backgroundImage: `url(${src})` } : {}) }} />}
      </aside>
    </div>
  </section>;
}
