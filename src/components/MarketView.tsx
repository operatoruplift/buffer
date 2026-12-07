'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { Icon } from '@/components/Icons';
import { TokenIcon } from '@/components/TokenIcon';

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
          <span>24h volume</span>
          <span>Market cap</span>
          <span />
        </div>
        {rows.map((row) => <div key={row.id} className="buffer-market-row">
          <span className="buffer-market-token" aria-hidden="true"><span className="buffer-market-token-inner"><TokenIcon asset={symbolOf(row.name)} size={34} /></span></span>
          <span className="buffer-market-name"><span>{row.name}</span><small className="buffer-market-subprice">{row.price}</small></span>
          <span className="buffer-market-meta">24h vol <b>{row.volume24h}</b></span>
          <span className="buffer-market-meta">mcap <b>{row.marketCap}</b></span>
          <span className="buffer-market-arrow" aria-hidden="true"><Icon name="arrow" size={16} /></span>
        </div>)}
        {!rows.length && <div className="buffer-market-row buffer-market-empty">
          <span className="buffer-market-name">{failed ? 'Could not load prices.' : 'Loading prices…'}</span>
        </div>}
        <div className="buffer-market-tail">
          <div className="buffer-market-fade" aria-hidden="true" />
          <button type="button" className="buffer-market-discover" aria-expanded={discoverOpen} onClick={() => setDiscoverOpen((open) => !open)}>Discover new prediction markets <Icon name="arrow" size={14} /></button>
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
            <b>{data?.fetchedAt ? new Date(data.fetchedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '—'}</b>
            <small>last read</small>
          </div>
          <div className="buffer-bento-tile buffer-bento-wide">
            <span>Read-only by design</span>
            <small>Every number keeps its source attached; Buffer never asks for a signature.</small>
          </div>
        </div>
      </div>
      <aside className="buffer-markets-aside">
        {aside ?? <div className="buffer-markets-image" style={{ background: '#00ff00', ...(src ? { backgroundImage: `url(${src})` } : {}) }} />}
      </aside>
    </div>
  </section>;
}
