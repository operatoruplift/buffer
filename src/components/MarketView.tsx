'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { autoUpdate, flip, FloatingPortal, offset, shift, useFloating } from '@floating-ui/react';
import { Icon } from '@/components/Icons';
import { TokenIcon } from '@/components/TokenIcon';
import { PortfolioChart } from '@/components/PortfolioChart';

const RANGES = ['7D', '30D', '60D', '90D'] as const;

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
  const setRangeReference = refs.setReference;
  const setRangeFloating = refs.setFloating;
  return <>
    {/* Floating UI hands back callback refs. They are not ref.current. */}
    {/* eslint-disable-next-line react-hooks/refs */}
    <button ref={setRangeReference} type="button" className="buffer-bento-range" aria-expanded={open} aria-haspopup="listbox" onClick={() => setOpen((value) => !value)}>{range}</button>
    {open && <FloatingPortal>
      {/* eslint-disable-next-line react-hooks/refs */}
      <div ref={setRangeFloating} style={floatingStyles} className="buffer-bento-range-menu" role="listbox" aria-label="Portfolio range">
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
          <span />
          <span>Market</span>
          <span>Price</span>
          <span>24h volume</span>
          <span>Market cap</span>
          <span />
        </div>
        {rows.map((row) => <div key={row.id} className="buffer-market-row">
          <span className="buffer-market-token" aria-hidden="true"><span className="buffer-market-token-inner"><TokenIcon asset={symbolOf(row.name)} size={34} /></span></span>
          <span className="buffer-market-name"><span>{row.name}</span></span>
          <span className="buffer-market-price">{row.price}</span>
          <span className="buffer-market-meta">24h vol <b>{row.volume24h}</b></span>
          <span className="buffer-market-meta">mcap <b>{row.marketCap}</b></span>
          <span className="buffer-market-arrow" aria-hidden="true"><Icon name="arrow" size={16} /></span>
        </div>)}
        {!rows.length && failed && <div className="buffer-market-row buffer-market-empty">
          <span className="buffer-market-name">Could not load prices.</span>
        </div>}
        {!rows.length && !failed && <>
          <p className="sr-only" role="status">Loading prices.</p>
          {Array.from({ length: 8 }, (_, index) => <div key={index} className="buffer-market-row buffer-market-skeleton" aria-hidden="true">
            <span className="buffer-skel buffer-skel-token" />
            <span className="buffer-skel buffer-skel-name" />
            <span className="buffer-skel buffer-skel-price" />
            <span className="buffer-skel buffer-skel-meta" />
            <span className="buffer-skel buffer-skel-meta" />
            <span />
          </div>)}
        </>}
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
          <div className="buffer-bento-tile buffer-bento-lead">
            <span>Pairs listed</span>
            <b>{rows.length}</b>
            <small>one column, eight markets</small>
          </div>
          <div className="buffer-bento-tile">
            <span>Source</span>
            <b>{data?.source === 'supra' ? 'Supra' : 'Sample'}</b>
            <small>price proxy</small>
          </div>
          <div className="buffer-bento-tile">
            <span>Freshness</span>
            <b>{data?.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Waiting'}</b>
            <small>last read</small>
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
      {(aside || src) && <aside className="buffer-markets-aside">
        {aside ?? <div className="buffer-markets-image" style={{ backgroundImage: `url(${src})` }} />}
      </aside>}
    </div>
  </section>;
}
