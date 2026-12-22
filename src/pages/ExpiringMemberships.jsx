import { useEffect, useMemo, useState } from 'react';
import { CalendarClock, AlarmClock, CircleDollarSign, UserX } from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { useUi } from '../store/UiContext.jsx';
import { daysLeft, currency, filterMembers, statusLabel, memberStatus } from '../utils/metrics.js';
import { Card, StatCard, Badge, Segmented } from '../components/ui.jsx';
import MembersTable, { MemberToolbar } from '../components/MembersTable.jsx';

const URGENCY = [
  { value: 'all', label: 'All 30 days' },
  { value: 'week', label: 'Next 7 days' },
  { value: 'month', label: '8–30 days' },
];

export default function ExpiringMemberships() {
  const { members, plans, memberQuery, setMemberQuery } = useApp();
  const { openView, openEdit, openRenew } = useUi();
  const [planId, setPlanId] = useState('all');
  const [urgency, setUrgency] = useState('all');
  const [page, setPage] = useState(1);
  const [lapsedPage, setLapsedPage] = useState(1);

  const planMap = useMemo(() => Object.fromEntries(plans.map((p) => [p.id, p])), [plans]);

  const expiringAll = useMemo(
    () =>
      members
        .filter((m) => {
          const l = daysLeft(m);
          return l >= 0 && l <= 30 && !m.frozen;
        })
        .sort((a, b) => daysLeft(a) - daysLeft(b)),
    [members]
  );

  const in7 = expiringAll.filter((m) => daysLeft(m) <= 7).length;
  const in8to30 = expiringAll.length - in7;
  const valueAtRisk = expiringAll.reduce((s, m) => s + (planMap[m.planId]?.price || 0), 0);

  const lapsed = useMemo(
    () =>
      filterMembers(members, { search: memberQuery, planId, status: 'expired', sort: 'expiry' })
        .sort((a, b) => daysLeft(b) - daysLeft(a)),
    [members, memberQuery, planId]
  );

  const rows = useMemo(() => {
    const q = memberQuery.trim().toLowerCase();
    return expiringAll.filter((m) => {
      if (planId !== 'all' && m.planId !== planId) return false;
      if (urgency === 'week' && daysLeft(m) > 7) return false;
      if (urgency === 'month' && daysLeft(m) <= 7) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.email.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q)
      );
    });
  }, [expiringAll, planId, urgency, memberQuery]);

  useEffect(() => {
    setPage(1);
  }, [memberQuery, planId, urgency]);
  useEffect(() => {
    setLapsedPage(1);
  }, [memberQuery, planId]);

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard label="Due in 7 days" value={in7} icon={AlarmClock} tone="red" footnote="Urgent renewal outreach" />
        <StatCard label="Due in 8–30 days" value={in8to30} icon={CalendarClock} tone="amber" footnote="Upcoming renewals" />
        <StatCard label="Renewal value at risk" value={currency(valueAtRisk)} icon={CircleDollarSign} tone="violet" footnote={`${expiringAll.length} memberships expiring`} />
        <StatCard label="Lapsed memberships" value={lapsed.length} icon={UserX} tone="cyan" footnote="Expired — win-back candidates" />
      </div>

      <Card
        title="Renewal Pipeline"
        subtitle="Memberships ending in the next 30 days — renew in one click"
        action={<Segmented options={URGENCY} value={urgency} onChange={setUrgency} label="Expiry window" />}
        padded={false}
      >
        <MemberToolbar
          search={memberQuery}
          setSearch={setMemberQuery}
          planId={planId}
          setPlanId={setPlanId}
          showStatus={false}
          showSort={false}
          searchPlaceholder="Search expiring members…"
        />
        <MembersTable
          rows={rows}
          page={page}
          pageSize={8}
          onPage={setPage}
          onView={openView}
          onEdit={openEdit}
          onRenew={openRenew}
          emptyTitle="Nothing expiring in this window"
          emptyMessage="No memberships match this urgency window. Try “All 30 days” or another plan."
        />
      </Card>

      <Card
        title="Lapsed Memberships"
        subtitle="Expired memberships — renew to reactivate instantly"
        action={<Badge tone="red">{lapsed.length} lapsed</Badge>}
        padded={false}
      >
        <MembersTable
          rows={lapsed}
          page={lapsedPage}
          pageSize={6}
          onPage={setLapsedPage}
          onView={openView}
          onEdit={openEdit}
          onRenew={openRenew}
          emptyTitle="No lapsed memberships"
          emptyMessage="Every member currently holds a valid, unexpired plan."
        />
      </Card>
    </div>
  );
}
