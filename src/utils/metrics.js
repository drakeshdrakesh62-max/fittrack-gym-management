import { daysUntil, parseISO } from '../data/sampleData.js';

export const EXPIRING_WINDOW_DAYS = 30;

export function memberStatus(member) {
  const left = daysUntil(member.expiryDate);
  if (left < 0) return 'expired';
  if (member.frozen) return 'frozen';
  if (left <= EXPIRING_WINDOW_DAYS) return 'expiring';
  return 'active';
}

export function daysLeft(member) {
  return daysUntil(member.expiryDate);
}

export function isActive(member) {
  return daysLeft(member) >= 0 && !member.frozen;
}

export function isExpiring(member) {
  const left = daysLeft(member);
  return left >= 0 && left <= EXPIRING_WINDOW_DAYS && !member.frozen;
}

export function currency(value) {
  return `$${Number(value || 0).toLocaleString('en-US', { maximumFractionDigits: 0 })}`;
}

export function currencyExact(value) {
  return `$${Number(value || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function compactCurrency(value) {
  if (Math.abs(value) >= 1000) return `$${(value / 1000).toFixed(value % 1000 === 0 ? 0 : 1)}k`;
  return `$${value}`;
}

export function formatDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  });
}

export function formatShortDate(iso) {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export function timeAgo(minsAgo) {
  if (minsAgo < 1) return 'just now';
  if (minsAgo < 60) return `${Math.round(minsAgo)}m ago`;
  if (minsAgo < 1440) return `${Math.round(minsAgo / 60)}h ago`;
  return `${Math.round(minsAgo / 1440)}d ago`;
}

export function monthKey(iso) {
  return iso.slice(0, 7);
}

/** Month-over-month % change, guarding against divide-by-zero. */
export function pctChange(current, previous) {
  if (!previous) return current ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function statusTone(status) {
  switch (status) {
    case 'active':
      return 'green';
    case 'expiring':
      return 'amber';
    case 'expired':
      return 'red';
    case 'frozen':
      return 'blue';
    case 'Paid':
      return 'green';
    case 'Pending':
      return 'amber';
    case 'Failed':
      return 'red';
    case 'Refunded':
      return 'purple';
    default:
      return 'gray';
  }
}

export function statusLabel(status) {
  switch (status) {
    case 'active':
      return 'Active';
    case 'expiring':
      return 'Expiring';
    case 'expired':
      return 'Expired';
    case 'frozen':
      return 'Frozen';
    default:
      return status;
  }
}

export function computeStats(members, payments, plans) {
  const total = members.length;
  const active = members.filter(isActive).length;
  const expiring = members.filter(isExpiring).length;
  const expired = members.filter((m) => daysLeft(m) < 0).length;
  const frozen = members.filter((m) => m.frozen && daysLeft(m) >= 0).length;

  const paid = payments.filter((p) => p.status === 'Paid');
  const pending = payments.filter((p) => p.status === 'Pending');
  const failed = payments.filter((p) => p.status === 'Failed');
  const refunded = payments.filter((p) => p.status === 'Refunded');

  const totalRevenue = paid.reduce((s, p) => s + p.amount, 0);
  const outstanding = pending.reduce((s, p) => s + p.amount, 0);

  // Revenue in the last 30 days vs prior 30 days
  const nowKey = parseISO(new Date().toISOString().slice(0, 10));
  const inWindow = (p, from, to) => {
    const t = parseISO(p.date);
    return t >= nowKey - from * 86400000 && t <= nowKey - to * 86400000;
  };
  const rev30 = paid.filter((p) => inWindow(p, 30, -1)).reduce((s, p) => s + p.amount, 0);
  const revPrev30 = paid.filter((p) => inWindow(p, 60, 30)).reduce((s, p) => s + p.amount, 0);

  // MRR: normalize active memberships by plan price per 30 days
  const planById = Object.fromEntries(plans.map((p) => [p.id, p]));
  const mrr = members
    .filter((m) => daysLeft(m) >= 0)
    .reduce((sum, m) => {
      const plan = planById[m.planId];
      if (!plan) return sum;
      return sum + (plan.price / plan.durationDays) * 30;
    }, 0);

  // New joiners this month
  const now = new Date();
  const thisMonthStart = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-01`;
  const newThisMonth = members.filter((m) => m.joinDate >= thisMonthStart).length;

  const avgTenureDays = total
    ? Math.round(members.reduce((s, m) => s + (daysUntil(m.joinDate) * -1), 0) / total)
    : 0;

  // Plan distribution
  const planDistribution = plans.map((p) => ({
    label: p.name,
    value: members.filter((m) => m.planId === p.id && daysLeft(m) >= 0).length,
    color: p.color,
  }));

  return {
    total, active, expiring, expired, frozen, newThisMonth,
    activeRate: total ? Math.round((active / total) * 100) : 0,
    retentionRate: total ? Math.round(((total - expired) / total) * 100) : 0,
    totalRevenue, outstanding, mrr, rev30, revPrev30,
    revGrowth: rev30 && revPrev30 ? pctChange(rev30, revPrev30) : null,
    avgTenureDays,
    pendingCount: pending.length, failedCount: failed.length, refundedCount: refunded.length,
    paidCount: paid.length,
    avgMemberValue: active ? Math.round(mrr / active) : 0,
    planDistribution,
  };
}

export function filterMembers(members, { search = '', planId = 'all', status = 'all', sort = 'name' } = {}) {
  const q = search.trim().toLowerCase();
  let list = members.filter((m) => {
    if (planId !== 'all' && m.planId !== planId) return false;
    if (status !== 'all' && memberStatus(m) !== status) return false;
    if (!q) return true;
    return (
      m.name.toLowerCase().includes(q) ||
      m.email.toLowerCase().includes(q) ||
      m.id.toLowerCase().includes(q) ||
      m.phone.toLowerCase().includes(q)
    );
  });

  const statusRank = { expiring: 0, active: 1, frozen: 2, expired: 3 };
  list = [...list].sort((a, b) => {
    switch (sort) {
      case 'expiry':
        return daysLeft(a) - daysLeft(b);
      case 'joined':
        return a.joinDate < b.joinDate ? 1 : -1;
      case 'status':
        return statusRank[memberStatus(a)] - statusRank[memberStatus(b)] || a.name.localeCompare(b.name);
      default:
        return a.name.localeCompare(b.name);
    }
  });
  return list;
}
