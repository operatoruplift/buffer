'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

const STEPS = ['Connect', 'Deploy', 'Preview', 'Ship', 'Validate'] as const;
const STAGE_COLORS = ['#00ff00', '#ff5c00', '#00c2ff', '#ff00d4', '#ffd400'] as const;
const STAGE_COPY = [
  { title: 'Connect a wallet', second: 'or paste a public account', text: 'Read-only. Buffer never asks for a signature.' },
  { title: 'Deploy the price proxy', second: 'one endpoint for every market', text: 'Supra prices are served from a single place.' },
  { title: 'Preview the markets', second: 'before a single read', text: 'Prices and coverage are visible first.' },
  { title: 'Ship the explorer', second: 'positions and math in the open', text: 'Every number keeps its source attached.' },
  { title: 'Validate every read', second: 'source and assumptions', text: 'Nothing is presented that cannot be traced.' },
] as const;

/** One flat row of build-and-deploy steps; the selected cell is the active one.
 *  `left` is optional copy injected into the text column; `right` is required and
 *  fills the coloured media block. */
export function BuildDeploySteps({ srcs = [], top, left, right }: { srcs?: string[]; top?: ReactNode; left?: ReactNode; right: ReactNode }) {
  const [active, setActive] = useState(0);
  const track = useRef<HTMLDivElement | null>(null);
  const windowRef = useRef<HTMLDivElement | null>(null);
  const flow = useRef<HTMLDivElement | null>(null);
  const count = STAGE_COLORS.length;
  useEffect(() => {
    // No rAF: the pin must follow the scroll even in a throttled/background tab.
    const update = () => {
      const el = track.current;
      if (!el) return;
      const box = el.getBoundingClientRect();
      const span = box.height - window.innerHeight;
      if (span <= 0) return;
      const progress = Math.min(1, Math.max(0, -box.top / span));
      setActive(Math.min(count - 1, Math.round(progress * (count - 1))));
      // The flow slides through the fixed-height window like a normal scroll, not a cut.
      const inner = flow.current;
      const win = windowRef.current;
      if (!inner) return;
      if (win && window.matchMedia('(min-width: 768px)').matches) {
        const shift = Math.max(0, inner.scrollHeight - win.clientHeight);
        inner.style.transform = `translateY(${(-progress * shift).toFixed(1)}px)`;
      } else {
        inner.style.transform = '';
      }
    };
    update();
    window.addEventListener('scroll', update, { passive: true });
    window.addEventListener('resize', update);
    return () => {
      window.removeEventListener('scroll', update);
      window.removeEventListener('resize', update);
    };
  }, [count]);
  // A click moves the page to that stage's slice of the track.
  const goTo = (index: number) => {
    const el = track.current;
    if (!el) return;
    const top = el.getBoundingClientRect().top + window.scrollY;
    const span = el.offsetHeight - window.innerHeight;
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: top + (count > 1 ? index / (count - 1) : 0) * span, behavior: reduce ? 'auto' : 'smooth' });
    setActive(index);
  };
  const at = (i: number) => (srcs.length ? srcs[i % srcs.length] : undefined);
  return (
    <div ref={track} className="buffer-steps-track" style={{ height: `${count * 100}vh` }}>
      <div className="buffer-steps-pin">
        {top}
        <div className="buffer-steps-row" role="tablist" aria-label="Build and deploy steps">
          {STEPS.map((step, index) => (
            <button
              key={step}
              type="button"
              role="tab"
              aria-selected={index === active}
              onClick={() => goTo(index)}
              className={`buffer-step-cell${index === active ? ' is-active' : ''}`}
            >
              {step}
            </button>
          ))}
        </div>
        <div className="buffer-steps-view">
          <div ref={windowRef} className="buffer-steps-column">
            <div ref={flow} className="buffer-steps-flow">
              {STAGE_COLORS.map((color, index) => (
                <div key={color} className="buffer-stage-group">
                  <div className="buffer-stage-row">
                    <div className="buffer-stage-copy">
                      <h3>{STAGE_COPY[index].title}</h3>
                      <span className="buffer-stage-copy-sub">{STAGE_COPY[index].second}</span>
                      <p>{STAGE_COPY[index].text}</p>
                      {left}
                      <div className="buffer-stage-thumbs">
                        <div className="buffer-stage-thumb" style={at(index + 1) ? { backgroundImage: `url(${at(index + 1)})` } : undefined} />
                        <div className="buffer-stage-thumb" style={at(index + 2) ? { backgroundImage: `url(${at(index + 2)})` } : undefined} />
                      </div>
                    </div>
                    <div className="buffer-stage-media" style={{ background: color, ...(at(index) ? { backgroundImage: `url(${at(index)})` } : {}) }}>
                      <div className="buffer-explainer-frame" aria-hidden="true" />
                      {right}
                    </div>
                  </div>
                  <div className="buffer-diagonal-row" aria-hidden="true" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
