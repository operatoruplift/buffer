'use client';

import { useState, type ReactNode } from 'react';

const STEPS = ['Connect', 'Deploy', 'Preview', 'Ship', 'Validate'] as const;
const STAGE_COPY = [
  { title: 'Connect a wallet', second: 'or paste a public account', text: 'Read-only. Buffer never asks for a signature.' },
  { title: 'Deploy the price proxy', second: 'one endpoint for every market', text: 'Supra prices are served from a single place.' },
  { title: 'Preview the markets', second: 'before a single read', text: 'Prices and coverage are visible first.' },
  { title: 'Ship the explorer', second: 'positions and math in the open', text: 'Every number keeps its source attached.' },
  { title: 'Validate every read', second: 'source and assumptions', text: 'Nothing is presented that cannot be traced.' },
] as const;

/** Compact stepper for the prices section. Tabs switch one stage. The page does not grow by a viewport per step. */
export function BuildDeploySteps({ srcs = [], top, left, right }: { srcs?: string[]; top?: ReactNode; left?: ReactNode; right: ReactNode }) {
  const [active, setActive] = useState(0);
  const at = (i: number) => (srcs.length ? srcs[i % srcs.length] : undefined);
  const image = at(active);
  return (
    <div className="buffer-steps-track">
      <div className="buffer-steps-pin">
        {top}
        <div className="buffer-steps-row" role="tablist" aria-label="Build and deploy steps">
          {STEPS.map((step, index) => (
            <button
              key={step}
              type="button"
              role="tab"
              aria-selected={index === active}
              onClick={() => setActive(index)}
              className={`buffer-step-cell${index === active ? ' is-active' : ''}`}
            >
              {step}
            </button>
          ))}
        </div>
        <div className="buffer-steps-view">
          <div className="buffer-stage-group">
            <div className="buffer-stage-row">
              <div className="buffer-stage-copy">
                <h3>{STAGE_COPY[active].title}</h3>
                <span className="buffer-stage-copy-sub">{STAGE_COPY[active].second}</span>
                <p>{STAGE_COPY[active].text}</p>
                {left}
                <div className="buffer-stage-thumbs">
                  <div className="buffer-stage-thumb" style={at(active + 1) ? { backgroundImage: `url(${at(active + 1)})` } : undefined} />
                  <div className="buffer-stage-thumb" style={at(active + 2) ? { backgroundImage: `url(${at(active + 2)})` } : undefined} />
                </div>
              </div>
              <div className="buffer-stage-media" style={{ backgroundColor: '#131316', ...(image ? { backgroundImage: `url(${image})` } : {}) }}>
                <div className="buffer-explainer-frame" aria-hidden="true" />
                {right}
              </div>
            </div>
            <div className="buffer-diagonal-row" aria-hidden="true" />
          </div>
        </div>
      </div>
    </div>
  );
}
