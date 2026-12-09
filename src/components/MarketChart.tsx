'use client';

import { useEffect, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { MARKET_WINDOWS, marketSeries, type CatalogMarket, type MarketWindow } from '@/lib/market-catalog';
import { formatDecimal } from '@/lib/format';

export function MarketChart({ market }: { market: CatalogMarket }) {
  const [frame, setFrame] = useState<MarketWindow>('1D');
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(document.documentElement.dataset.theme === 'dark');
    read();
    window.addEventListener('buffer-theme', read);
    return () => window.removeEventListener('buffer-theme', read);
  }, []);
  const series = marketSeries(market, frame);
  const ink = dark ? '#e8edf7' : '#18251e';
  const grid = dark ? '#2e3139' : '#e2e2d8';
  const tip = dark ? '#131316' : '#ffffff';
  return <div className="chart">
    <div className="windows" role="tablist" aria-label="Chart window">
      {MARKET_WINDOWS.map(item => <button key={item} type="button" role="tab" aria-selected={item === frame} onClick={() => setFrame(item)}>{item}</button>)}
    </div>
    <div className="frame">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={series.rows} margin={{ top: 16, right: 8, bottom: 0, left: 0 }}>
          <XAxis dataKey="step" hide />
          <YAxis hide domain={['dataMin', 'dataMax']} />
          <Tooltip
            cursor={{ stroke: grid, strokeWidth: 1 }}
            contentStyle={{ background: tip, border: `1px solid ${grid}`, borderRadius: 0, color: ink, fontSize: 12 }}
            labelFormatter={() => 'Illustrative'}
            formatter={(value) => [formatDecimal(String(value), market.kind === 'prediction' ? 2 : 4), 'Price']}
          />
          <Area type="monotone" dataKey="value" stroke="#315fe8" strokeWidth={1.5} fill="#315fe822" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
    <p>Illustrative path from the captured price. Not a live print.</p>
  </div>;
}
