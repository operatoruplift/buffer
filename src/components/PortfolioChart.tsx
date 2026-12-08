'use client';

import { useEffect, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';

// Deterministic 90-day sample series that ends at the $100 shown above the chart.
const RAW = Array.from({ length: 90 }, (_, index) => {
  const trend = 40 + 60 * (index / 89);
  const wobble = Math.sin(index / 3.1) * 6 + Math.sin(index / 7.7) * 4 + Math.sin(index / 1.7) * 1.5;
  return Math.max(18, trend + wobble);
});
const SCALE = 100 / RAW[RAW.length - 1];
const DATA = RAW.map((value, index) => ({ day: index + 1, value: Math.round(value * SCALE) }));

/** Sample portfolio value chart for the bento tile, sliced to the chosen range. */
export function PortfolioChart({ range = '30D' }: { range?: string }) {
  const days = Number.parseInt(range, 10) || 30;
  const data = DATA.slice(-days);
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(document.documentElement.dataset.theme === 'dark');
    read();
    window.addEventListener('buffer-theme', read);
    return () => window.removeEventListener('buffer-theme', read);
  }, []);
  const ink = dark ? '#e8eef6' : '#172332';
  const grid = dark ? '#2a3344' : '#d5dbe6';
  const tip = dark ? '#121722' : '#ffffff';
  return (
    <div className="buffer-bento-graph">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 12, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id="buffer-portfolio-fill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#315fe8" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#315fe8" stopOpacity={0} />
            </linearGradient>
          </defs>
          <XAxis dataKey="day" hide padding={{ left: 0, right: 0 }} />
          <YAxis hide width={0} domain={['dataMin - 10', 'dataMax + 5']} />
          <Tooltip
            cursor={{ stroke: grid }}
            contentStyle={{ background: tip, border: `1px solid ${grid}`, borderRadius: 8, color: ink, fontSize: 12 }}
            labelFormatter={(day) => `Day ${day}`}
            formatter={(value) => [`$${value}`, 'Value']}
          />
          <Area type="monotone" dataKey="value" stroke="#315fe8" strokeWidth={1.5} fill="url(#buffer-portfolio-fill)" isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
