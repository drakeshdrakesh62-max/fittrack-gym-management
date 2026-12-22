import { Dumbbell, X, RotateCcw } from 'lucide-react';
import { NAV_GROUPS } from '../nav.js';
import { useUi } from '../store/UiContext.jsx';
import { useApp, useAlertCounts } from '../store/AppStore.jsx';
import { computeStats } from '../utils/metrics.js';
import { ProgressBar } from './charts.jsx';

export default function Sidebar({ open, onClose }) {
  const { page, navigate } = useUi();
  const { members, payments, plans, resetDemo } = useApp();
  const alerts = useAlertCounts();
  const stats = computeStats(members, payments, plans);

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Primary navigation">
        <div className="sidebar-top">
          <div className="brand">
            <span className="brand-mark" aria-hidden="true">
              <Dumbbell size={20} strokeWidth={2.4} />
            </span>
            <div className="brand-text">
              <strong>FITTRACK</strong>
              <span>Gym Management Suite</span>
            </div>
          </div>
          <button className="icon-btn sidebar-close" onClick={onClose} aria-label="Close navigation">
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_GROUPS.map((group) => (
            <div className="nav-group" key={group.label}>
              <span className="nav-label">{group.label}</span>
              {group.items.map((item) => {
                const Icon = item.icon;
                const badge = item.badge ? alerts[item.badge] : null;
                const active = page === item.key;
                return (
                  <button
                    key={item.key}
                    className={`nav-item ${active ? 'active' : ''}`}
                    onClick={() => navigate(item.key)}
                    aria-current={active ? 'page' : undefined}
                  >
                    <Icon size={18} strokeWidth={2} className="nav-icon" />
                    <span className="nav-text">{item.label}</span>
                    {badge > 0 && <span className="nav-badge">{badge}</span>}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-foot">
          <div className="sidebar-stat">
            <div className="sidebar-stat-row">
              <span>Active membership rate</span>
              <strong>{stats.activeRate}%</strong>
            </div>
            <ProgressBar value={stats.activeRate} color="linear-gradient(90deg,#22d3ee,#a3e635)" height={6} />
            <p>
              {stats.active} active · {stats.expiring} expiring soon
            </p>
          </div>
          <button className="btn-reset" onClick={resetDemo}>
            <RotateCcw size={15} />
            Reset sample data
          </button>
        </div>
      </aside>
      {open && <div className="sidebar-backdrop" onClick={onClose} aria-hidden="true" />}
    </>
  );
}
