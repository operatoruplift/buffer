'use client';

import { useEffect, useState } from 'react';

export type ExplainerPhase = { label: string; text: string };

const PHASES: ExplainerPhase[] = [
  { label: 'Quote', text: 'The price proxy reads every market from one place.' },
  { label: 'Preview', text: 'Prices and coverage are visible before a single read.' },
  { label: 'Position', text: 'A trade moves the collateral, not the reference price.' },
  { label: 'Settle', text: 'Every number keeps its source attached.' },
];

/** One set of phases per stage, so each stage explains itself. */
export const STAGE_EXPLAINERS: ExplainerPhase[][] = [
  [
    { label: 'Connect', text: 'Read-only: a public address, never a signature.' },
    { label: 'Preset', text: 'Start from a preset or read a public account.' },
  ],
  [
    { label: 'Coverage', text: 'Two of three positions enter the model.' },
    { label: 'Excluded', text: 'Unsupported exposure stays visible with its reason.' },
  ],
  [
    { label: 'Sign', text: 'Signed size times baseline times move.' },
    { label: 'Limits', text: 'Funding, fees, collateral and liquidation stay outside.' },
  ],
];

/** One flat card that cycles 1-4 short phases with a small transition. */
export function StageExplainer({ phases = PHASES, interval = 2800 }: { phases?: ExplainerPhase[]; interval?: number }) {
  const [index, setIndex] = useState(0);
  const count = Math.max(1, phases.length);
  useEffect(() => {
    if (count < 2) return;
    const id = setInterval(() => setIndex((v) => (v + 1) % count), interval);
    return () => clearInterval(id);
  }, [count, interval]);
  const phase = phases[index % count] ?? phases[0] ?? { label: '', text: '' };
  return (
    <div className="buffer-explainer" aria-live="polite">
      <div className="buffer-explainer-head">
        <span className="buffer-explainer-dot" aria-hidden="true" />
        <span>{phase.label}</span>
        <span className="buffer-explainer-count">{index % count + 1}/{count}</span>
      </div>
      <p key={index} className="buffer-explainer-text">{phase.text}</p>
    </div>
  );
}
