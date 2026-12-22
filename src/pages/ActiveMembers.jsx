import { useEffect, useMemo, useState } from 'react';
import { UserCheck, TrendingUp, UserPlus, Dumbbell } from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { useUi } from '../store/UiContext.jsx';
import { computeStats, filterMembers, isActive, daysLeft } from '../utils/metrics.js';
import { weekdayAttendance } from '../data/sampleData.js';
import { Card, StatCard, Badge } from '../components/ui.jsx';
import { BarChart, ProgressBar } from '../components/charts.jsx';
import MembersTable, { MemberToolbar } from '../components/MembersTable.jsx';

export default function ActiveMembers() {
  const { members, payments, plans, memberQuery, setMemberQuery } = useApp();
  const { openView, openEdit, openRenew } = useUi();
  const [planId, setPlanId] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);

  const stats = useMemo(() => computeStats(members, payments, plans), [members, payments, plans]);
  const activeMembers = useMemo(() => members.filter(isActive), [members]);

  const rows = useMemo(
    () => filterMembers(members, { search: memberQuery, planId, status: 'active', sort }),
    [members, memberQuery, planId, sort]
  );

  const avgCheckins = activeMembers.length
    ? Math.round(activeMembers.reduce((s, m) => s + (m.checkinsThisMonth || 0), 0) / activeMembers.length)
    : 0;

  const planBreakdown = useMemo(
    () =>
      plans.map((p) => {
        const active = activeMembers.filter((m) => m.planId === p.id).length;
        const all = members.filter((m) => m.planId === p.id).length;
        return { ...p, active, all, share: all ? Math.round((active / all) * 100) : 0 };
      }),
    [plans, activeMembers, members]
  );

  useEffect(() => {
    setPage(1);
  }, [memberQuery, planId, sort]);

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard label="Active Members" value={stats.active} icon={UserCheck} tone="green" footnote="Memberships valid today" />
        <StatCard label="Active rate" value={`${stats.activeRate}%`} icon={TrendingUp} tone="cyan" footnote="Share of total roster" />
        <StatCard label="New this month" value={stats.newThisMonth} icon={UserPlus} tone="violet" footnote="Joined since the 1st" />
        <StatCard label="Avg visits / member" value={avgCheckins} icon={Dumbbell} tone="amber" footnote="Check-ins this month" />
      </div>

      <div className="grid grid-2">
        <Card title="Weekly Check-in Rhythm" subtitle="Average daily visits over the last 8 weeks">
          <BarChart data={weekdayAttendance} height={230} color="#a3e635" showValues />
        </Card>
        <Card title="Active Members by Plan" subtitle="Retention of active vs total sign-ups per plan">
          <ul className="progress-list">
            {planBreakdown.map((p) => (
              <li key={p.id}>
                <div className="progress-head">
                  <span className="plan-tag">
                    <span className="plan-dot" style={{ background: p.color }} />
                    {p.name}
                  </span>
                  <span className="progress-value">
                    <strong>{p.active}</strong> active · {p.share}%
                  </span>
                </div>
                <ProgressBar value={p.share} color={p.color} />
              </li>
            ))}
          </ul>
        </Card>
      </div>

      <Card
        title="Active Member List"
        subtitle="Members with a valid, unfrozen membership that is not expiring this month"
        action={<Badge tone="green">{rows.length} active shown</Badge>}
        padded={false}
      >
        <MemberToolbar
          search={memberQuery}
          setSearch={setMemberQuery}
          planId={planId}
          setPlanId={setPlanId}
          sort={sort}
          setSort={setSort}
          showStatus={false}
        />
        <MembersTable
          rows={rows}
          page={page}
          pageSize={10}
          onPage={setPage}
          onView={openView}
          onEdit={openEdit}
          onRenew={openRenew}
          emptyTitle="No active members match"
          emptyMessage="Try clearing the search or choosing a different plan."
        />
      </Card>
    </div>
  );
}
