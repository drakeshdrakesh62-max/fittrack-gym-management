import { Menu, Search, Bell, Plus, X, CalendarDays } from 'lucide-react';
import { useUi } from '../store/UiContext.jsx';
import { useApp, useAlertCounts } from '../store/AppStore.jsx';
import { PAGE_META } from '../nav.js';

export default function Topbar({ onMenu }) {
  const { page, navigate, openAdd } = useUi();
  const { memberQuery, setMemberQuery } = useApp();
  const alerts = useAlertCounts();
  const meta = PAGE_META[page] || PAGE_META.overview;

  const today = new Date().toLocaleDateString('en-US', { weekday: 'short', month: 'long', day: 'numeric' });

  const onSearch = (e) => {
    e.preventDefault();
    navigate('members-all');
  };

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button className="icon-btn menu-btn" onClick={onMenu} aria-label="Open navigation">
          <Menu size={20} />
        </button>
        <div className="topbar-title">
          <h1>{meta.title}</h1>
          <p>{meta.sub}</p>
        </div>
      </div>

      <div className="topbar-right">
        <form className="topbar-search" onSubmit={onSearch} role="search">
          <Search size={16} className="search-icon" />
          <input
            value={memberQuery}
            onChange={(e) => setMemberQuery(e.target.value)}
            placeholder="Search members, IDs, phone…"
            aria-label="Search members"
          />
          {memberQuery && (
            <button type="button" className="search-clear" onClick={() => setMemberQuery('')} aria-label="Clear search">
              <X size={14} />
            </button>
          )}
        </form>

        <span className="topbar-date">
          <CalendarDays size={15} /> {today}
        </span>

        <button
          className="icon-btn bell-btn"
          onClick={() => navigate('members-expiring')}
          aria-label={`${alerts.expiring} memberships expiring soon`}
          title="Expiring memberships"
        >
          <Bell size={18} />
          {alerts.expiring > 0 && <span className="bell-dot" />}
        </button>

        <button className="btn btn-primary btn-topbar" onClick={openAdd}>
          <Plus size={16} />
          <span>Add Member</span>
        </button>

        <div className="user-chip" title="Studio manager">
          <span className="user-avatar">AM</span>
          <div>
            <strong>Alex Morgan</strong>
            <span>Studio Manager</span>
          </div>
        </div>
      </div>
    </header>
  );
}
