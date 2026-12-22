import { Eye, CalendarPlus, Pencil, Trash2, Snowflake, Play, Search, X } from 'lucide-react';
import { Avatar, StatusBadge, EmptyState, Pagination } from './ui.jsx';
import { useApp } from '../store/AppStore.jsx';
import { formatShortDate, formatDate, daysLeft, memberStatus, statusLabel } from '../utils/metrics.js';

export function ExpiryChip({ member }) {
  const left = daysLeft(member);
  const tone = left < 0 ? 'red' : left <= 7 ? 'amber' : left <= 30 ? 'amber' : 'green';
  const label = left < 0 ? `Lapsed ${Math.abs(left)}d ago` : left === 0 ? 'Expires today' : left === 1 ? '1 day left' : `${left} days left`;
  return <span className={`expiry-chip tone-${tone}`}>{label}</span>;
}

export function MemberToolbar({
  search,
  setSearch,
  planId,
  setPlanId,
  status,
  setStatus,
  sort,
  setSort,
  showStatus = true,
  showSort = true,
  right,
  searchPlaceholder = 'Search by name, ID, email or phone…',
}) {
  const { plans } = useApp();
  return (
    <div className="table-toolbar">
      <div className="search-box">
        <Search size={16} />
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={searchPlaceholder}
          aria-label="Search members"
        />
        {search && (
          <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search">
            <X size={14} />
          </button>
        )}
      </div>
      <div className="toolbar-filters">
        {setPlanId && (
          <select className="select select-sm" value={planId} onChange={(e) => setPlanId(e.target.value)} aria-label="Filter by plan">
            <option value="all">All plans</option>
            {plans.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        )}
        {showStatus && setStatus && (
          <select className="select select-sm" value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
            <option value="all">All statuses</option>
            <option value="active">Active</option>
            <option value="expiring">Expiring soon</option>
            <option value="expired">Lapsed</option>
            <option value="frozen">Frozen</option>
          </select>
        )}
        {showSort && setSort && (
          <select className="select select-sm" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort members">
            <option value="name">Sort: Name A–Z</option>
            <option value="expiry">Sort: Expiry soonest</option>
            <option value="joined">Sort: Newest joined</option>
            <option value="status">Sort: Status priority</option>
          </select>
        )}
        {right}
      </div>
    </div>
  );
}

export default function MembersTable({
  rows,
  page = 1,
  pageSize = 10,
  onPage,
  onView,
  onEdit,
  onRenew,
  onDelete,
  onFreeze,
  showRenew = true,
  emptyTitle = 'No members match your filters',
  emptyMessage = 'Try a different search term, plan or status.',
}) {
  const { plans } = useApp();
  const planMap = Object.fromEntries(plans.map((p) => [p.id, p]));

  if (!rows.length) {
    return <EmptyState title={emptyTitle} message={emptyMessage} />;
  }

  const start = (page - 1) * pageSize;
  const slice = rows.slice(start, start + pageSize);
  const pageCount = Math.ceil(rows.length / pageSize);

  return (
    <>
      <div className="table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>Member</th>
              <th className="col-plan">Plan</th>
              <th>Status</th>
              <th>Expiry</th>
              <th className="col-visit">Last visit</th>
              <th className="th-actions">Actions</th>
            </tr>
          </thead>
          <tbody>
            {slice.map((m) => {
              const status = memberStatus(m);
              const plan = planMap[m.planId];
              return (
                <tr key={m.id}>
                  <td>
                    <button className="member-cell" onClick={() => onView?.(m.id)} title={`View ${m.name}`}>
                      <Avatar name={m.name} color={m.avatarColor} />
                      <span>
                        <strong>{m.name}</strong>
                        <em>
                          {m.id} · {m.phone}
                        </em>
                      </span>
                    </button>
                  </td>
                  <td className="col-plan">
                    <span className="plan-tag">
                      <span className="plan-dot" style={{ background: plan?.color || '#94a3b8' }} />
                      {plan?.name || '—'}
                    </span>
                    <em className="cell-sub">${plan?.price ?? '—'} / {plan?.durationDays ?? '—'}d</em>
                  </td>
                  <td>
                    <StatusBadge status={status} label={statusLabel(status)} />
                  </td>
                  <td>
                    <div className="expiry-cell">
                      <strong>{formatShortDate(m.expiryDate)}</strong>
                      <ExpiryChip member={m} />
                    </div>
                  </td>
                  <td className="col-visit">
                    <span className="muted">{formatDate(m.lastVisit)}</span>
                  </td>
                  <td>
                    <div className="row-actions">
                      {onView && (
                        <button className="row-btn" onClick={() => onView(m.id)} title="View profile" aria-label={`View ${m.name}`}>
                          <Eye size={16} />
                        </button>
                      )}
                      {showRenew && onRenew && (
                        <button className="row-btn accent" onClick={() => onRenew(m.id)} title="Renew membership" aria-label={`Renew ${m.name}`}>
                          <CalendarPlus size={16} />
                        </button>
                      )}
                      {onEdit && (
                        <button className="row-btn" onClick={() => onEdit(m.id)} title="Edit member" aria-label={`Edit ${m.name}`}>
                          <Pencil size={15} />
                        </button>
                      )}
                      {onFreeze && (
                        <button
                          className={`row-btn ${m.frozen ? 'active-toggle' : ''}`}
                          onClick={() => onFreeze(m.id)}
                          title={m.frozen ? 'Unfreeze membership' : 'Freeze membership'}
                          aria-label={`${m.frozen ? 'Unfreeze' : 'Freeze'} ${m.name}`}
                        >
                          {m.frozen ? <Play size={15} /> : <Snowflake size={15} />}
                        </button>
                      )}
                      {onDelete && (
                        <button className="row-btn danger" onClick={() => onDelete(m.id)} title="Delete member" aria-label={`Delete ${m.name}`}>
                          <Trash2 size={15} />
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      {onPage && <Pagination page={page} pageCount={pageCount} onChange={onPage} total={rows.length} pageSize={pageSize} />}
    </>
  );
}
