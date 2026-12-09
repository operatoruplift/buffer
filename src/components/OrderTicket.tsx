'use client';

import { useState } from 'react';
import type { CatalogMarket } from '@/lib/market-catalog';
import { estimateTicket, PAPER_MAX, readPaper, ticketError, usedPaper, writePaper, type PaperOrder, type PaperSide } from '@/lib/paper-book';
import { formatDecimal } from '@/lib/format';

export function OrderTicket({ market, onFilled }: { market: CatalogMarket; onFilled: () => void }) {
  const [side, setSide] = useState<PaperSide>(market.kind === 'prediction' ? 'yes' : 'long');
  const [amount, setAmount] = useState('');
  const [orderType, setOrderType] = useState<PaperOrder>('market');
  const [limitPrice, setLimitPrice] = useState('');
  const [leverage, setLeverage] = useState(2);
  const [step, setStep] = useState<'edit' | 'review' | 'done'>('edit');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const sides: PaperSide[] = market.kind === 'prediction' ? ['yes', 'no'] : ['long', 'short'];
  const input = { kind: market.kind, side, amount, orderType, limitPrice, leverage, markPrice: market.price };
  const estimate = estimateTicket(input);

  function review() {
    const problem = ticketError(input, usedPaper());
    setError(problem);
    if (!problem) setStep('review');
  }
  function confirm() {
    const problem = ticketError(input, usedPaper());
    if (problem || !estimate) { setError(problem || 'Check the order and try again.'); setStep('edit'); return; }
    try {
      const rows = readPaper();
      rows.push({
        id: `paper-${Date.now()}`,
        marketId: market.id,
        name: market.name,
        kind: market.kind,
        side,
        amount: Number(amount).toString(),
        leverage: market.kind === 'perp' ? leverage : 1,
        orderType,
        entryPrice: String(estimate.fill),
        createdAt: new Date().toISOString(),
      });
      writePaper(rows);
      setStep('done');
      setMessage('Simulated position opened. It is stored on this device.');
      setError('');
      onFilled();
    } catch {
      setError('This browser could not store the simulated position.');
      setStep('edit');
    }
  }

  return <form className="ticket" aria-label="Order ticket" onSubmit={event => { event.preventDefault(); step === 'review' ? confirm() : review(); }}>
    <p>Simulated. No wallet signature and no funds move.</p>
    <div className="row" role="group" aria-label={market.kind === 'prediction' ? 'Outcome' : 'Direction'}>
      {sides.map(item => <button key={item} type="button" aria-pressed={side === item} onClick={() => { setSide(item); setStep('edit'); }}>{item === 'yes' ? 'Yes' : item === 'no' ? 'No' : item === 'long' ? 'Long' : 'Short'}</button>)}
    </div>
    <label>Amount, USDC
      <input inputMode="decimal" value={amount} onChange={event => { setAmount(event.target.value); setStep('edit'); }} />
    </label>
    <div className="row">
      {['10', '25', '100'].map(preset => <button key={preset} type="button" onClick={() => { setAmount(preset); setStep('edit'); }}>{preset}</button>)}
      <button type="button" onClick={() => { setAmount(String(Math.max(0, PAPER_MAX - usedPaper()))); setStep('edit'); }}>Max</button>
    </div>
    <div className="row" role="group" aria-label="Order type">
      {(['market', 'limit'] as const).map(item => <button key={item} type="button" aria-pressed={orderType === item} onClick={() => { setOrderType(item); setStep('edit'); }}>{item === 'market' ? 'Market' : 'Limit'}</button>)}
    </div>
    {orderType === 'limit' && <label>Limit price
      <input inputMode="decimal" value={limitPrice} onChange={event => { setLimitPrice(event.target.value); setStep('edit'); }} />
    </label>}
    {market.kind === 'perp' && <label>Leverage, {leverage}x
      <input type="range" min={1} max={20} step={1} value={leverage} onChange={event => { setLeverage(Number(event.target.value)); setStep('edit'); }} />
    </label>}
    {estimate && <dl className="estimate">
      <div><dt>Estimated fill</dt><dd>{formatDecimal(String(estimate.fill), market.kind === 'prediction' ? 2 : 4)}</dd></div>
      <div><dt>Simulated fee</dt><dd>{formatDecimal(String(estimate.fee), 4)} USDC</dd></div>
      {estimate.liquidation != null && <div><dt>Illustrative liquidation</dt><dd>{formatDecimal(String(estimate.liquidation), 4)}</dd></div>}
      {estimate.reward != null && <div><dt>If right, you get rewarded</dt><dd>{formatDecimal(String(estimate.reward), 2)} USDC</dd></div>}
      <div><dt>Resulting position</dt><dd>{side} {amount || '0'} USDC{market.kind === 'perp' ? ` at ${leverage}x` : ''}</dd></div>
    </dl>}
    <p>{market.kind === 'perp' ? 'Illustrative liquidation only. This is not the explorer price scenario.' : 'A simulated commitment. If the outcome is right, you get rewarded the figure above.'}</p>
    {error && <p role="alert">{error}</p>}
    {message && <p role="status">{message}</p>}
    {step === 'review' ? <>
      <p>Confirm this simulated order. No funds move.</p>
      <button type="submit">Confirm simulated order</button>
      <button type="button" onClick={() => setStep('edit')}>Back</button>
    </> : <button type="submit" disabled={step === 'done'}>Review order</button>}
  </form>;
}
