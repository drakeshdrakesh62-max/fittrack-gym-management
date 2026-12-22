import { useEffect, useMemo, useState } from 'react';
import { Users, UserCheck, CalendarClock, Wallet } from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { useUi } from '../store/UiContext.jsx';
import { computeStats, filterMembers, currency } from '../utils/metrics.js';
import { Card, StatCard, Badge } from '../components/ui.jsx';
import MembersTable, { MemberToolbar } from '../components/MembersTable.jsx';

export default function TotalMembers() {
  const { members, payments, plans, memberQuery, setMemberQuery } = useApp();
  const { openView, openEdit, openRenew } = useUi();
  const [planId, setPlanId] = useState('all');
  const [status, setStatus] = useState('all');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);

  const stats = useMemo(() => computeStats(members, payments, plans), [members, payments, plans]);
  const rows = useMemo(
    () => filterMembers(members, { search: memberQuery, planId, status, sort }),
    [members, memberQuery, planId, status, sort]
  );

  useEffect(() => {
    setPage(1);
  }, [memberQuery, planId, status, sort]);

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard label="Total Members" value={stats.total} icon={Users} tone="cyan" footnote={`${stats.newThisMonth} joined this month`} />
        <StatCard label="Active" value={stats.active} icon={UserCheck} tone="green" footnote={`${stats.activeRate}% of roster`} />
        <StatCard label="Expiring in 30 days" value={stats.expiring} icon={CalendarClock} tone="amber" footnote={`${stats.expired} lapsed memberships`} />
        <StatCard label="Avg member value" value={currency(stats.avgMemberValue)} icon={Wallet} tone="violet" footnote="Recurring revenue per active member" />
      </div>

      <Card
        title="Member Directory"
        subtitle="The complete roster — every member who has joined FITTRACK"
        action={<Badge tone="cyan">{rows.length} shown</Badge>}
        padded={false}
      >
        <MemberToolbar
          search={memberQuery}
          setSearch={setMemberQuery}
          planId={planId}
          setPlanId={setPlanId}
          status={status}
          setStatus={setStatus}
          sort={sort}
          setSort={setSort}
        />
        <MembersTable
          rows={rows}
          page={page}
          pageSize={10}
          onPage={setPage}
          onView={openView}
          onEdit={openEdit}
          onRenew={openRenew}
          emptyTitle="No members found"
          emptyMessage="No member matches that search, plan or status. Clear the filters to see the full roster."
        />
      </Card>
    </div>
  );
}
