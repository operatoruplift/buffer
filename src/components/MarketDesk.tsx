'use client';

import { useState } from 'react';
import Link from 'next/link';
import { findMarket, relatedMarkets } from '@/lib/market-catalog';
import { marketSeries } from '@/lib/market-catalog';
import { readPaper } from '@/lib/paper-book';
import { formatDecimal } from '@/lib/format';
import { Brand } from '@/components/Brand';
import { ThemeToggle } from '@/components/ThemeToggle';
import { AppHeaderMenu } from '@/components/AppHeaderMenu';
import AccountPanel from '@/components/AccountPanel';
import { MarketChart } from '@/components/MarketChart';
import { OrderTicket } from '@/components/OrderTicket';
import styles from './MarketDesk.module.css';
import './AppWorkspace.css';

export function MarketDesk({ id }: { id: string }) {
  const market = findMarket(id);
  const [tab, setTab] = useState<'about' | 'activity' | 'positions'>('about');
  const [sheet, setSheet] = useState(false);
  const [positions, setPositions] = useState(() => readPaper().filter(row => row.marketId === id.toLowerCase()));
  if (!market) return <p>This market is not in the catalog. <Link href="/app">Back to the explorer</Link></p>;
  const change = marketSeries(market, '1D').change;
  const related = relatedMarkets(market.id);
  const refresh = () => setPositions(readPaper().filter(row => row.marketId === market.id));
  return <div className="buffer-app">
    <header className="header">
      <div className="header-inner">
        <Link className="brand" href="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Brand />
          <span className="brand-divider" />
          <span className="descriptor">Solana <span>·</span> Market</span>
        </Link>
        <div className="header-actions">
          <ThemeToggle className="buffer-theme-toggle app-theme-toggle" />
          <AppHeaderMenu>
            <Link className="button subtle" href="/app/funding">Funding</Link>
            <AccountPanel report={null} />
          </AppHeaderMenu>
          <Link className="button subtle app-header-primary" href="/app">Explorer</Link>
        </div>
      </div>
    </header>
    <main className="dashboard">
      <div className={styles.desk}>
        <div className={styles.main}>
          <p className={styles.crumb}><Link href="/app">Explorer</Link><span aria-hidden="true">/</span><span>{market.name}</span></p>
          <header className={styles.head}>
            <div>
              <p className="eyebrow">{market.kind === 'prediction' ? 'Prediction' : 'Perpetual'}</p>
              <h1>{market.name}</h1>
              <p>{market.summary}</p>
            </div>
            <div className={styles.price}>
              <strong>{formatDecimal(market.price, market.kind === 'prediction' ? 2 : 4)}</strong>
              <span className={change >= 0 ? 'up' : 'down'} title="Illustrative window from the captured price. Not a live 24h print.">{change >= 0 ? '+' : ''}{(change * 100).toFixed(2)}% illustrative</span>
            </div>
          </header>
          <dl className={styles.stats}>
            <div><dt>Kind</dt><dd>{market.kind === 'prediction' ? 'Yes / No' : 'Long / Short'}</dd></div>
            <div><dt>Source</dt><dd>Sample</dd></div>
            <div><dt>24h volume</dt><dd title="Not included in this source">n/a</dd></div>
          </dl>
          <MarketChart market={market} />
          <div className={styles.tabs} role="tablist" aria-label="Market sections">
            <button type="button" role="tab" aria-selected={tab === 'about'} onClick={() => setTab('about')}>About</button>
            <button type="button" role="tab" aria-selected={tab === 'activity'} onClick={() => setTab('activity')}>Recent activity</button>
            <button type="button" role="tab" aria-selected={tab === 'positions'} onClick={() => setTab('positions')}>Your positions</button>
          </div>
          <section className={styles.panel}>
            {tab === 'about' && <><h2>Rules</h2><p>{market.rules}</p></>}
            {tab === 'activity' && <><h2>Recent activity</h2><p>No prints yet. This catalog does not include a trade tape.</p></>}
            {tab === 'positions' && <><h2>Your positions</h2>
              {positions.length === 0 && <p>No simulated position on this market yet.</p>}
              <ul>{positions.map(row => <li key={row.id}>{row.side} {row.amount} USDC at {formatDecimal(row.entryPrice, 4)}. Simulated.</li>)}</ul>
            </>}
          </section>
          <section className={styles.panel}>
            <h2>Related markets</h2>
            <div className={styles.related}>{related.map(item => <Link key={item.id} href={`/app/market/${item.id}`}><span>{item.name}</span><span>{formatDecimal(item.price, item.kind === 'prediction' ? 2 : 2)}</span></Link>)}</div>
          </section>
        </div>
        <div className={sheet ? `${styles.dock} ${styles['is-open']}` : styles.dock}>
          <button type="button" className={styles.open} onClick={() => setSheet(true)}>Open order ticket</button>
          <div>
            <button type="button" className={styles.close} onClick={() => setSheet(false)} aria-label="Close order ticket">×</button>
            <OrderTicket market={market} onFilled={() => { refresh(); setTab('positions'); }} />
          </div>
        </div>
      </div>
    </main>
  </div>;
}
