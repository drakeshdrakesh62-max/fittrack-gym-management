import { useEffect } from 'react';
import { ArrowDownRight, ArrowUpRight, X, ChevronLeft, ChevronRight, Inbox } from 'lucide-react';
import { statusTone } from '../utils/metrics.js';
import { Sparkline } from './charts.jsx';

export function Badge({ tone = 'gray', children, dot = false }) {
  return (
    <span className={`badge badge-${tone}`}>
      {dot && <span className="badge-dot" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status, label }) {
  return (
    <Badge tone={statusTone(status)} dot>
      {label || status}
    </Badge>
  );
}

export function Avatar({ name, color = '#22d3ee', size = 'md' }) {
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
  return (
    <span
      className={`avatar avatar-${size}`}
      style={{ background: `${color}1f`, color, borderColor: `${color}55` }}
      aria-hidden="true"
    >
      {initials}
    </span>
  );
}

export function StatCard({ label, value, icon: Icon, tone = 'cyan', delta, deltaSuffix = '%', deltaLabel, spark, sparkColor, footnote, onClick }) {
  const up = delta != null && delta >= 0;
  return (
    <div className={`stat-card tone-${tone} ${onClick ? 'clickable' : ''}`} onClick={onClick} role={onClick ? 'button' : undefined} tabIndex={onClick ? 0 : undefined}>
      <div className="stat-card-top">
        <div className="stat-icon">
          {Icon && <Icon size={19} strokeWidth={2} />}
        </div>
        {spark && <Sparkline values={spark} color={sparkColor || 'currentColor'} />}
      </div>
      <div className="stat-label">{label}</div>
      <div className="stat-value">{value}</div>
      <div className="stat-foot">
        {delta != null && (
          <span className={`delta ${up ? 'up' : 'down'}`}>
            {up ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
            {up ? '+' : ''}
            {Math.abs(delta).toFixed(1)}
            {deltaSuffix}
          </span>
        )}
        {deltaLabel && <span className="stat-note">{deltaLabel}</span>}
        {footnote && <span className="stat-note">{footnote}</span>}
      </div>
    </div>
  );
}

export function Card({ title, subtitle, action, children, className = '', padded = true }) {
  return (
    <section className={`card ${className}`}>
      {(title || action) && (
        <header className="card-head">
          <div>
            {title && <h3 className="card-title">{title}</h3>}
            {subtitle && <p className="card-sub">{subtitle}</p>}
          </div>
          {action}
        </header>
      )}
      <div className={padded ? 'card-body' : ''}>{children}</div>
    </section>
  );
}

export function Modal({ open, title, subtitle, onClose, children, footer, size = 'md' }) {
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="modal-backdrop" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`modal modal-${size}`} role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <div>
            <h3>{title}</h3>
            {subtitle && <p>{subtitle}</p>}
          </div>
          <button className="icon-btn" onClick={onClose} aria-label="Close dialog">
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">{children}</div>
        {footer && <div className="modal-foot">{footer}</div>}
      </div>
    </div>
  );
}

export function Toggle({ checked, onChange, label, disabled = false }) {
  return (
    <button
      type="button"
      className={`toggle ${checked ? 'on' : ''}`}
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={onChange}
    >
      <span className="toggle-knob" />
    </button>
  );
}

export function Pagination({ page, pageCount, onChange, total, pageSize }) {
  if (pageCount <= 1) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(total, page * pageSize);
  const pages = [];
  for (let i = 1; i <= pageCount; i++) {
    if (pageCount > 7 && i !== 1 && i !== pageCount && Math.abs(i - page) > 1) {
      if (pages[pages.length - 1] !== '…') pages.push('…');
      continue;
    }
    pages.push(i);
  }
  return (
    <div className="pagination">
      <span className="page-info">
        Showing <strong>{from}</strong>–<strong>{to}</strong> of <strong>{total}</strong>
      </span>
      <div className="page-controls">
        <button className="page-btn" disabled={page === 1} onClick={() => onChange(page - 1)} aria-label="Previous page">
          <ChevronLeft size={16} />
        </button>
        {pages.map((p, idx) =>
          p === '…' ? (
            <span key={`gap-${idx}`} className="page-gap">
              …
            </span>
          ) : (
            <button key={p} className={`page-btn ${p === page ? 'active' : ''}`} onClick={() => onChange(p)}>
              {p}
            </button>
          )
        )}
        <button className="page-btn" disabled={page === pageCount} onClick={() => onChange(page + 1)} aria-label="Next page">
          <ChevronRight size={16} />
        </button>
      </div>
    </div>
  );
}

export function EmptyState({ title, message, action }) {
  return (
    <div className="empty">
      <div className="empty-icon">
        <Inbox size={22} />
      </div>
      <strong>{title}</strong>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function Segmented({ options, value, onChange, label }) {
  return (
    <div className="segmented" role="tablist" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          role="tab"
          aria-selected={value === opt.value}
          className={value === opt.value ? 'active' : ''}
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}
