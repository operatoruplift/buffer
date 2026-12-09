'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Brand } from './Brand';
import { Icon } from './Icons';
import AccountPanel from './AccountPanel';
import { formatDecimal, formatUtc } from '@/lib/format';
import {
  FUNDING_METHOD,
  isFundingBoard,
  type FundingBoard,
  type FundingPrint,
  type Payer,
  type SolanaSpread,
} from '@/lib/funding-board';
import { ThemeToggle } from './ThemeToggle';
import { AppHeaderMenu } from './AppHeaderMenu';
import styles from './FundingBoard.module.css';

const PAYER_LABEL: Record<Payer, string> = {
  longs: 'longs pay',
  shorts: 'shorts pay',
  flat: 'flat print',
};

function isPrint(value: FundingPrint | null | undefined): value is FundingPrint {
  return Boolean(value && typeof value.percentPerHour === 'string' && typeof value.eightHourRestatement === 'string' && value.payer in PAYER_LABEL);
}

function rateText(print: FundingPrint, eightHour: boolean): string {
  const value = eightHour ? print.eightHourRestatement : print.percentPerHour;
  const shown = formatDecimal(value, 6, true);
  return shown === '—' ? 'Unavailable' : `${shown}%`;
}

function money(value: string | null, places = 2): string {
  if (value === null) return 'Unavailable';
  const shown = formatDecimal(value, places);
  return shown === '—' ? 'Unavailable' : shown;
}

function Rate({ print, eightHour }: { print: FundingPrint | null; eightHour: boolean }) {
  if (!isPrint(print)) return <span>Unavailable</span>;
  return <>
    <strong className={`${styles.rate} ${styles[`pay-${print.payer}`]}`}>{rateText(print, eightHour)}</strong>
    <span className={styles.sub}>{PAYER_LABEL[print.payer]}{eightHour ? ' · 8 hour restatement' : ' per hour'}</span>
    <span className={styles.sub}>{print.settledAt ? formatUtc(print.settledAt) : 'As of this read'}</span>
  </>;
}

function spreadText(spread: SolanaSpread | null): string {
  if (!spread) return 'Fewer than two Solana prints';
  if (spread.highest.join() === spread.lowest.join()) return `${spread.highest.join(' and ')} match`;
  return `High ${spread.highest.join(' and ')}. Low ${spread.lowest.join(' and ')}.`;
}

async function readBoard(signal: AbortSignal): Promise<FundingBoard> {
  const response = await fetch('/api/funding', { cache: 'no-store', signal, headers: { Accept: 'application/json' } });
  let body: unknown = null;
  try { body = await response.json(); } catch { body = null; }
  if (response.status === 429) throw new Error('Too many funding reads from this connection. Wait a moment and retry.');
  if (!response.ok || !isFundingBoard(body)) {
    const message = body && typeof body === 'object' && 'error' in body && body.error && typeof body.error === 'object' && 'message' in body.error && typeof body.error.message === 'string'
      ? body.error.message
      : 'Funding rates did not load. Please retry.';
    throw new Error(message);
  }
  return body;
}

export default function FundingBoardView() {
  const [board, setBoard] = useState<FundingBoard | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [eightHour, setEightHour] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    void readBoard(controller.signal).then((next) => {
      if (!controller.signal.aborted) { setBoard(next); setLoading(false); }
    }).catch((reason: unknown) => {
      if (controller.signal.aborted) return;
      setError(reason instanceof Error ? reason.message : 'Funding rates did not load. Please retry.');
      setLoading(false);
    });
    return () => controller.abort();
  }, []);

  async function refresh() {
    setRefreshing(true);
    setError(null);
    try { setBoard(await readBoard(new AbortController().signal)); }
    catch (reason: unknown) { setError(reason instanceof Error ? reason.message : 'Funding rates did not load. Please retry.'); }
    finally { setRefreshing(false); }
  }

  const partial = board?.sources.some((source) => source.state === 'unavailable') ?? false;

  return <div className="buffer-app">
    <a className="skip-link" href="#funding-main">Skip to funding</a>
    <header className="header">
      <div className="header-inner">
        <Link className="brand" href="/" style={{ textDecoration: 'none', color: 'inherit' }}>
          <Brand />
          <span className="brand-divider" />
          <span className="descriptor">Solana <span>·</span> Funding</span>
        </Link>
        <div className="header-actions">
          <ThemeToggle className="buffer-theme-toggle app-theme-toggle" />
          <AppHeaderMenu>
            <Link className="button subtle" href="/app/funding" aria-current="page">Funding</Link>
            <AccountPanel report={null} />
          </AppHeaderMenu>
          <Link className="button subtle app-header-primary" href="/app">Explorer</Link>
        </div>
      </div>
    </header>
    <main id="funding-main" className="dashboard" data-testid="funding-board">
      <div className="page-heading">
        <div className={styles.intro}>
          <div className="eyebrow">PUBLIC MARKET CARRY</div>
          <h1>Funding and liquidations.</h1>
          <p>Hourly funding for Velocity perpetual markets, from public prints, plus recent Velocity liquidation prints. The price scenario still leaves funding out. Nothing here is a forecast of your account.</p>
        </div>
      </div>
      <div className={styles.toolbar}>
        <button className="button" type="button" onClick={() => void refresh()} disabled={loading || refreshing}>
          <Icon name="refresh" size={15} />
          {refreshing ? 'Refreshing' : 'Refresh'}
        </button>
        <span className={styles.stamp}>{board ? `Read ${formatUtc(board.retrievedAt)}` : loading ? 'Reading public funding rates.' : 'No read yet.'}</span>
        <label className={styles.toggle}>
          <input type="checkbox" checked={eightHour} onChange={(event) => setEightHour(event.target.checked)} />
          Show the 8 hour restatement
        </label>
      </div>
      <p className={styles.hint}>The restatement is the hourly percent times 8. It is not a rate a venue settled. A positive percent means longs pay shorts.</p>
      {error && <p className={styles.alert} role="alert">{error}</p>}
      {loading && <div className={styles.skeleton} role="status" aria-label="Reading Velocity, Pacifica, Phoenix, and the Hyperliquid reference.">
        <span className="sr-only">Reading Velocity, Pacifica, Phoenix, and the Hyperliquid reference.</span>
        {Array.from({ length: 6 }, (_, index) => <span key={index} className={styles.skeletonRow} />)}
      </div>}
      {board && <>
        <ul className={styles.sources} aria-label="Source status">
          {board.sources.map((source) => <li key={source.id} data-state={source.state} data-testid={`source-${source.id}`}><strong>{source.label}</strong> · {source.state === 'ready' ? 'Ready' : 'Unavailable'}</li>)}
        </ul>
        {partial && <p className={styles.note}>One or more sources did not load. Unavailable cells were not filled in.</p>}
        <div className={styles.scroll} tabIndex={0} aria-label="Funding comparison">
          <table className={styles.table}>
            <caption className={styles.caption}>Hourly funding by market and venue. Hyperliquid is a reference and does not settle on Solana.</caption>
            <thead>
              <tr>
                <th className={styles.market} scope="col">Market</th>
                <th scope="col">Oracle</th>
                <th scope="col">Velocity</th>
                <th scope="col">Pacifica</th>
                <th scope="col">Phoenix</th>
                <th scope="col">Hyperliquid reference</th>
                <th scope="col">Solana spread</th>
              </tr>
            </thead>
            <tbody>
              {board.rows.length === 0 && <tr><td className={styles.empty} colSpan={7}>No Velocity perpetual markets were available for this read.</td></tr>}
              {board.rows.map((row) => <tr key={row.market} data-testid={`funding-row-${row.base}`}>
                <th className={styles.market} scope="row"><strong>{row.market}</strong><span>{row.base}</span></th>
                <td>{row.oraclePrice ? `${money(row.oraclePrice)} USD` : 'Unavailable'}</td>
                <td data-testid={`funding-velocity-${row.base}`}>
                  <Rate print={row.velocityLast} eightHour={eightHour} />
                  <span className={styles.sub}>24h avg {row.velocityAverage24h ? `${formatDecimal(row.velocityAverage24h, 6, true)}% per hour` : 'Unavailable'}</span>
                  <span className={styles.sub}>7d avg {row.velocityAverage7d ? `${formatDecimal(row.velocityAverage7d, 6, true)}% per hour` : 'Unavailable'}</span>
                </td>
                <td data-testid={`funding-pacifica-${row.base}`}>
                  <span className={styles.sub}>Next hour</span>
                  <Rate print={row.pacificaNext} eightHour={eightHour} />
                  <span className={styles.sub}>Last settled {isPrint(row.pacificaLast) ? `${rateText(row.pacificaLast, eightHour)}${eightHour ? ' restatement' : ''}` : 'Unavailable'}</span>
                  <span className={styles.sub}>Open interest {row.pacificaOpenInterestUsd ? `${money(row.pacificaOpenInterestUsd)} USD` : 'Unavailable'}</span>
                </td>
                <td data-testid={`funding-phoenix-${row.base}`}><Rate print={row.phoenixLast} eightHour={eightHour} /></td>
                <td data-testid={`funding-hyperliquid-${row.base}`}><Rate print={row.hyperliquid} eightHour={eightHour} /></td>
                <td>{spreadText(row.solanaSpread)}</td>
              </tr>)}
            </tbody>
          </table>
        </div>
        <section className={styles.section} aria-labelledby="liquidation-heading">
          <h2 id="liquidation-heading">Recent liquidation prints</h2>
          <p className={styles.note}>Public Velocity liquidatePerp records. Positive base is a long in the position record. Notional is absolute base times that print&apos;s oracle. The rows are the newest prints in this response. The totals are the endpoint&apos;s own figures, counted separately.</p>
          <p className={styles.stats}>
            <span>Published 24 hour total <strong>{board.liquidationStats.dayCount ?? 'Unavailable'}</strong> prints, <strong>{board.liquidationStats.dayAmountUsd ? `${money(board.liquidationStats.dayAmountUsd)} USD` : 'Unavailable'}</strong></span>
            <span>Published 30 day total <strong>{board.liquidationStats.monthCount ?? 'Unavailable'}</strong> prints, <strong>{board.liquidationStats.monthAmountUsd ? `${money(board.liquidationStats.monthAmountUsd)} USD` : 'Unavailable'}</strong></span>
          </p>
          <div className={styles.scroll} tabIndex={0} aria-label="Recent liquidation prints">
            <table className={styles.table}>
              <caption className={styles.caption}>Recent Velocity liquidation prints, newest first.</caption>
              <thead>
                <tr>
                  <th scope="col">Time</th>
                  <th scope="col">Market</th>
                  <th scope="col">Position</th>
                  <th scope="col">Base size</th>
                  <th scope="col">Oracle</th>
                  <th scope="col">Notional</th>
                  <th scope="col">Margin freed</th>
                  <th scope="col">Transaction</th>
                </tr>
              </thead>
              <tbody>
                {board.liquidations.length === 0 && <tr><td className={styles.empty} colSpan={8}>No liquidation prints were available for this read.</td></tr>}
                {board.liquidations.map((row) => <tr key={`${row.signature}-${row.at}`} data-testid="liquidation-row">
                  <td>{formatUtc(row.at)}</td>
                  <td>{row.market}</td>
                  <td>{row.side === 'long' ? 'Long' : 'Short'}</td>
                  <td>{money(row.baseSize, 4)}</td>
                  <td>{money(row.oraclePrice)} USD</td>
                  <td>{row.notionalUsd ? `${money(row.notionalUsd)} USD` : 'Unavailable'}</td>
                  <td>{row.marginFreedUsd ? `${money(row.marginFreedUsd)} USD` : 'Unavailable'}</td>
                  <td><a className={styles.link} href={`https://solscan.io/tx/${encodeURIComponent(row.signature)}`} target="_blank" rel="noreferrer">{row.signature.slice(0, 4)}…{row.signature.slice(-4)}</a></td>
                </tr>)}
              </tbody>
            </table>
          </div>
        </section>
        <details className={styles.method}>
          <summary>How these numbers are read</summary>
          <ul>{FUNDING_METHOD.map((line) => <li key={line}>{line}</li>)}</ul>
          <ul className={styles.detail}>
            {board.sources.map((source) => <li key={source.id}>{source.label}: {source.detail}</li>)}
          </ul>
        </details>
      </>}
    </main>
  </div>;
}
