'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';

const STEPS = ['Positions', 'Coverage', 'Math'] as const;
const STAGE_COLORS = ['#00ff00', '#00c2ff', '#ff00d4'] as const;
const STAGE_COPY = [
  {
    title: 'Perpetual positions',
    second: 'Positions',
    text: 'See the size and direction of each position. Start with a preset, or read a public account.',
    link: 'Explore positions',
  },
  {
    title: 'Model coverage',
    second: 'Coverage',
    text: 'Know what makes it into the model. Unsupported exposure stays visible with an explanation.',
    link: 'See what is included',
  },
  {
    title: 'Explainable math',
    second: 'Every contribution, explained.',
    text: 'Follow each position’s contribution. See the price effect separately from account equity or health.',
    link: 'Follow the calculation',
  },
] as const;

/** The fixture detail under each stage's copy. */
const STAGE_DETAIL = [
  <div key="positions" className="buffer-stage-facts">
    <div className="buffer-stage-fact"><span>SOL-PERP</span><small>Long · 100 SOL</small><b>150 <i>USDC</i></b></div>
    <div className="buffer-stage-fact"><span>BTC-PERP</span><small>Short · 0.5 BTC</small><b>100,000 <i>USDC</i></b></div>
    <div className="buffer-stage-tags"><span>2 positions</span><span>Fixed baseline prices</span><span>Your account stays yours.</span></div>
  </div>,
  <div key="coverage" className="buffer-stage-facts">
    <div className="buffer-stage-fact"><span>Model coverage</span><small>positions modeled</small><b>2 / 3</b></div>
    <div className="buffer-stage-fact"><span>SOL-PERP</span><small>Included</small></div>
    <div className="buffer-stage-fact"><span>BTC-PERP</span><small>Included</small></div>
    <div className="buffer-stage-fact is-excluded"><span>OTHER-PERP</span><small>Excluded · unsupported fixture</small></div>
  </div>,
  <div key="math" className="buffer-stage-facts buffer-stage-formula">
    <div className="buffer-stage-fact"><span>Signed size</span><b>100 <i>SOL</i></b></div>
    <div className="buffer-stage-fact"><span>Baseline</span><b>150 <i>USDC</i></b></div>
    <div className="buffer-stage-fact"><span>Price move</span><b>-10%</b><small>shared</small></div>
    <div className="buffer-stage-fact"><span>SOL price effect</span><b>−1,500 USDC</b></div>
    <div className="buffer-stage-fact"><span>Combined result</span><b>+3,500 USDC</b></div>
  </div>,
];

/** One flat row of build-and-deploy steps; the selected cell is the active one.
 *  `left` is optional copy injected into the text column; `right` is required and
 *  fills the coloured media block. */
export function BuildDeploySteps({ srcs = [], top, left, right }: { srcs?: string[]; top?: ReactNode; left?: ReactNode; right: ReactNode | ((index: number) => ReactNode) }) {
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
                      {STAGE_DETAIL[index]}
                      {left}
                      <a className="buffer-stage-link" href="#features">{STAGE_COPY[index].link}</a>
                      <div className="buffer-stage-thumbs">
                        <div className="buffer-stage-thumb" style={at(index + 1) ? { backgroundImage: `url(${at(index + 1)})` } : undefined} />
                        <div className="buffer-stage-thumb" style={at(index + 2) ? { backgroundImage: `url(${at(index + 2)})` } : undefined} />
                      </div>
                    </div>
                    <div className="buffer-stage-media" style={{ background: color, ...(at(index) ? { backgroundImage: `url(${at(index)})` } : {}) }}>
                      <div className="buffer-explainer-frame" aria-hidden="true" />
                      {typeof right === 'function' ? right(index) : right}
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
