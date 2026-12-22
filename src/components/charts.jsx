import { useId, useMemo, useState } from 'react';
import { compactCurrency } from '../utils/metrics.js';

function niceStep(raw) {
  if (raw <= 0) return 1;
  const exp = Math.floor(Math.log10(raw));
  const base = Math.pow(10, exp);
  const frac = raw / base;
  const nice = frac <= 1 ? 1 : frac <= 2 ? 2 : frac <= 5 ? 5 : 10;
  return nice * base;
}

function smoothPath(points) {
  if (!points.length) return '';
  let d = `M ${points[0][0]},${points[0][1]}`;
  for (let i = 0; i < points.length - 1; i++) {
    const [x0, y0] = points[i];
    const [x1, y1] = points[i + 1];
    const cx = (x0 + x1) / 2;
    d += ` C ${cx},${y0} ${cx},${y1} ${x1},${y1}`;
  }
  return d;
}

const clamp = (v, min, max) => Math.min(max, Math.max(min, v));

/**
 * Multi-series smooth area / line chart with hover crosshair and tooltip.
 * series: [{ name, color, data: number[], area?: boolean, dashed?: boolean }]
 */
export function AreaChart({ labels, series, height = 280, yFormat = compactCurrency, fillOpacity = 0.22 }) {
  const uid = useId().replace(/[:]/g, '');
  const [hover, setHover] = useState(null);
  const W = 720;
  const H = height;
  const padL = 54;
  const padR = 16;
  const padT = 16;
  const padB = 30;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;

  const { minY, maxY, ticks } = useMemo(() => {
    const all = series.flatMap((s) => s.data);
    const rawMax = Math.max(1, ...all);
    const rawMin = Math.min(0, ...all);
    let step = niceStep((rawMax - rawMin) / 4);
    if (step <= 0) step = 1;
    const top = Math.ceil(rawMax / step) * step;
    const bottom = Math.floor(rawMin / step) * step;
    const tickVals = [];
    for (let v = bottom; v <= top + step * 0.001; v += step) tickVals.push(Math.round(v * 100) / 100);
    return { minY: bottom, maxY: top, ticks: tickVals };
  }, [series]);

  const xAt = (i) => padL + (labels.length <= 1 ? innerW / 2 : (i * innerW) / (labels.length - 1));
  const yAt = (v) => padT + innerH - ((v - minY) / (maxY - minY || 1)) * innerH;

  const handleMove = (e) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const relX = ((e.clientX - rect.left) / rect.width) * W;
    const idx = Math.round(((relX - padL) / innerW) * (labels.length - 1));
    setHover(clamp(idx, 0, labels.length - 1));
  };

  const labelStep = labels.length > 8 ? 2 : 1;
  const hoverLeftPct = hover != null ? (xAt(hover) / W) * 100 : 0;
  const tooltipOnLeft = hover != null && hoverLeftPct > 62;

  return (
    <div className="chart-wrap">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="chart-svg"
        role="img"
        aria-label="Time series chart"
        onMouseMove={handleMove}
        onMouseLeave={() => setHover(null)}
      >
        <defs>
          {series.map((s, i) => (
            <linearGradient key={i} id={`${uid}-g${i}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={s.color} stopOpacity={fillOpacity} />
              <stop offset="100%" stopColor={s.color} stopOpacity="0" />
            </linearGradient>
          ))}
        </defs>

        {ticks.map((v) => (
          <g key={v}>
            <line x1={padL} x2={W - padR} y1={yAt(v)} y2={yAt(v)} stroke="rgba(148,163,184,0.12)" strokeDasharray="3 5" />
            <text x={padL - 10} y={yAt(v) + 4} textAnchor="end" className="chart-axis-text">
              {yFormat(v)}
            </text>
          </g>
        ))}

        {labels.map((l, i) =>
          i % labelStep === 0 ? (
            <text key={l + i} x={xAt(i)} y={H - 8} textAnchor="middle" className="chart-axis-text">
              {l}
            </text>
          ) : null
        )}

        {series.map((s, si) => {
          const pts = s.data.map((v, i) => [xAt(i), yAt(v)]);
          const line = smoothPath(pts);
          const baseY = padT + innerH;
          const areaPath = s.area === false ? null : `${line} L ${pts[pts.length - 1][0]},${baseY} L ${pts[0][0]},${baseY} Z`;
          return (
            <g key={s.name || si}>
              {areaPath && <path d={areaPath} fill={`url(#${uid}-g${si})`} />}
              <path
                d={line}
                fill="none"
                stroke={s.color}
                strokeWidth={s.dashed ? 1.6 : 2.6}
                strokeDasharray={s.dashed ? '5 6' : undefined}
                strokeLinecap="round"
              />
            </g>
          );
        })}

        {hover != null && (
          <g>
            <line x1={xAt(hover)} x2={xAt(hover)} y1={padT} y2={padT + innerH} stroke="rgba(226,232,240,0.28)" strokeDasharray="3 4" />
            {series.map((s, si) => (
              <g key={si}>
                <circle cx={xAt(hover)} cy={yAt(s.data[hover])} r={6} fill="#0b1220" stroke={s.color} strokeWidth={2.5} />
              </g>
            ))}
          </g>
        )}
      </svg>

      {hover != null && (
        <div className="chart-tooltip" style={{ left: `${hoverLeftPct}%`, transform: tooltipOnLeft ? 'translate(-108%, 0)' : 'translate(14px, 0)' }}>
          <div className="chart-tooltip-title">{labels[hover]}</div>
          {series.map((s) => (
            <div className="chart-tooltip-row" key={s.name}>
              <span className="legend-dot" style={{ background: s.color }} />
              <span>{s.name}</span>
              <strong>{yFormat(s.data[hover])}</strong>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/** Vertical bar chart with hover value labels. */
export function BarChart({ data, height = 230, color = '#22d3ee', valueFormat = (v) => v, showValues = false }) {
  const uid = useId().replace(/[:]/g, '');
  const [hover, setHover] = useState(null);
  const W = 720;
  const H = height;
  const padL = data.some((d) => d.value >= 1000) ? 50 : 14;
  const padR = 12;
  const padT = showValues ? 24 : 14;
  const padB = 28;
  const innerW = W - padL - padR;
  const innerH = H - padT - padB;
  const maxV = Math.max(1, ...data.map((d) => d.value));
  const step = niceStep(maxV / 4);
  const top = Math.ceil(maxV / step) * step;
  const ticks = [];
  for (let v = 0; v <= top + step * 0.001; v += step) ticks.push(v);

  const slot = innerW / Math.max(1, data.length);
  const barW = Math.min(38, slot * 0.58);
  const yAt = (v) => padT + innerH - (v / top) * innerH;

  return (
    <div className="chart-wrap">
      <svg viewBox={`0 0 ${W} ${H}`} className="chart-svg" role="img" aria-label="Bar chart">
        <defs>
          <linearGradient id={`${uid}-bar`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={color} stopOpacity="1" />
            <stop offset="100%" stopColor={color} stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {padL > 20 &&
          ticks.map((v) => (
            <g key={v}>
              <line x1={padL} x2={W - padR} y1={yAt(v)} y2={yAt(v)} stroke="rgba(148,163,184,0.1)" strokeDasharray="3 5" />
              <text x={padL - 8} y={yAt(v) + 4} textAnchor="end" className="chart-axis-text">
                {valueFormat(v)}
              </text>
            </g>
          ))}

        {data.map((d, i) => {
          const cx = padL + slot * i + slot / 2;
          const y = yAt(d.value);
          const h = Math.max(2, padT + innerH - y);
          const active = hover === i;
          return (
            <g key={d.label + i} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <rect x={cx - slot / 2} y={padT} width={slot} height={innerH + padB} fill="transparent" />
              <rect
                x={cx - barW / 2}
                y={y}
                width={barW}
                height={h}
                rx={Math.min(6, barW / 2)}
                fill={`url(#${uid}-bar)`}
                opacity={hover == null || active ? 1 : 0.35}
                style={{ transition: 'opacity 0.15s ease' }}
              />
              {(showValues || active) && (
                <text x={cx} y={y - 7} textAnchor="middle" className="chart-value-text" opacity={active || showValues ? 1 : 0}>
                  {valueFormat(d.value)}
                </text>
              )}
              <text x={cx} y={H - 8} textAnchor="middle" className="chart-axis-text">
                {d.label}
              </text>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

/** Donut chart with optional centre stat. */
export function DonutChart({ data, size = 190, thickness = 20, centerValue, centerLabel }) {
  const total = data.reduce((s, d) => s + d.value, 0);
  const r = (size - thickness) / 2;
  const c = size / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} role="img" aria-label="Plan distribution">
        <circle cx={c} cy={c} r={r} fill="none" stroke="rgba(148,163,184,0.12)" strokeWidth={thickness} />
        <g transform={`rotate(-90 ${c} ${c})`}>
          {total > 0 &&
            data.map((d) => {
              const frac = d.value / total;
              const len = frac * circ;
              const dash = `${Math.max(0, len - 2)} ${circ - Math.max(0, len - 2)}`;
              const el = (
                <circle
                  key={d.label}
                  cx={c}
                  cy={c}
                  r={r}
                  fill="none"
                  stroke={d.color}
                  strokeWidth={thickness}
                  strokeDasharray={dash}
                  strokeDashoffset={-offset}
                  strokeLinecap="butt"
                >
                  <title>{`${d.label}: ${d.value} members`}</title>
                </circle>
              );
              offset += len;
              return el;
            })}
        </g>
      </svg>
      {(centerValue || centerLabel) && (
        <div className="donut-center">
          <strong>{centerValue}</strong>
          <span>{centerLabel}</span>
        </div>
      )}
    </div>
  );
}

export function Sparkline({ values, color = '#22d3ee', width = 120, height = 40 }) {
  if (!values || values.length < 2) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const range = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1)) * width, height - 3 - ((v - min) / range) * (height - 6)]);
  return (
    <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="sparkline" aria-hidden="true">
      <path d={smoothPath(pts)} fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

export function ProgressBar({ value, color = '#22d3ee', height = 8 }) {
  return (
    <div className="progress" style={{ height }}>
      <div className="progress-fill" style={{ width: `${clamp(value, 0, 100)}%`, background: color }} />
    </div>
  );
}
