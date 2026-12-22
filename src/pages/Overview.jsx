import { useMemo } from 'react';
import {
  Users, UserCheck, CalendarClock, DollarSign, Plus, QrCode, CreditCard,
  BarChart3, Activity, RefreshCw, UserPlus, Layers, ArrowRight,
} from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { useUi } from '../store/UiContext.jsx';
import {
  computeStats, currency, daysLeft, timeAgo, statusLabel, memberStatus,
  compactCurrency,
} from '../utils/metrics.js';
import { monthlyRevenue, membershipGrowth } from '../utils/series.js';
import { weekdayAttendance } from '../data/sampleData.js';
import { Card, StatCard, Badge, Avatar, StatusBadge } from '../components/ui.jsx';
import { AreaChart, DonutChart, BarChart } from '../components/charts.jsx';
import { ExpiryChip } from '../components/MembersTable.jsx';

const ACT_ICON = {
  payment: CreditCard,
  signup: UserPlus,
  renewal: RefreshCw,
  expiring: CalendarClock,
  status: Activity,
  plan: Layers,
};

export default function Overview() {
  const { members, payments, plans, activities, plans: _p, notify, resetDemo } = useApp();
  const { navigate, openAdd, openRenew, openView } = useUi();

  const stats = useMemo(() => computeStats(members, payments, plans), [members, payments, plans]);
  const rev = useMemo(() => monthlyRevenue(payments), [payments]);
  const growth = useMemo(() => membershipGrowth(members), [members]);
  const planMap = useMemo(() => Object.fromEntries(plans.map((p) => [p.id, p])), [plans]);

  const expiringList = useMemo(
    () =>
      members
        .filter((m) => {
          const l = daysLeft(m);
          return l >= 0 && l <= 30 && !m.frozen;
        })
        .sort((a, b) => daysLeft(a) - daysLeft(b))
        .slice(0, 6),
    [members]
  );

  const planDist = stats.planDistribution.filter((d) => d.value > 0);
  const activeTotal = planDist.reduce((s, d) => s + d.value, 0) || 1;

  const quickActions = [
    { label: 'Add member', icon: UserPlus, onClick: openAdd, tone: 'cyan' },
    { label: 'QR signup', icon: QrCode, onClick: () => navigate('qr'), tone: 'violet' },
    { label: 'Record payment', icon: CreditCard, onClick: () => navigate('payments'), tone: 'green' },
    { label: 'Reports', icon: BarChart3, onClick: () => navigate('reports'), tone: 'amber' },
  ];

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard
          label="Total Members"
          value={stats.total}
          icon={Users}
          tone="cyan"
          deltaLabel={`+${stats.newThisMonth} joined this month`}
          spark={growth.map((g) => g.joiners)}
          sparkColor="#22d3ee"
          onClick={() => navigate('members-all')}
        />
        <StatCard
          label="Active Members"
          value={stats.active}
          icon={UserCheck}
          tone="green"
          footnote={`${stats.activeRate}% of the roster is active`}
          onClick={() => navigate('members-active')}
        />
        <StatCard
          label="Expiring in 30 days"
          value={stats.expiring}
          icon={CalendarClock}
          tone="amber"
          footnote={`${stats.expired} lapsed · ${stats.frozen} frozen`}
          onClick={() => navigate('members-expiring')}
        />
        <StatCard
          label="Revenue · last 30 days"
          value={currency(stats.rev30)}
          icon={DollarSign}
          tone="violet"
          delta={stats.revGrowth}
          deltaLabel="vs prior 30 days"
          spark={rev.map((r) => r.revenue)}
          sparkColor="#a78bfa"
          onClick={() => navigate('revenue')}
        />
      </div>

      <div className="grid grid-chart-row">
        <Card
          title="Revenue Trend"
          subtitle="Paid revenue vs monthly target · last 12 months"
          action={
            <div className="legend">
              <span><i style={{ background: '#22d3ee' }} /> Revenue</span>
              <span><i style={{ background: '#a78bfa' }} /> Target</span>
            </div>
          }
        >
          <AreaChart
            labels={rev.map((r) => r.label)}
            series={[
              { name: 'Revenue', color: '#22d3ee', data: rev.map((r) => r.revenue) },
              { name: 'Target', color: '#a78bfa', data: rev.map((r) => r.target), dashed: true, area: false },
            ]}
            height={280}
          />
        </Card>

        <Card title="Plan Distribution" subtitle="Active memberships by plan">
          <div className="donut-layout">
            <DonutChart data={planDist} centerValue={stats.active} centerLabel="active members" />
            <ul className="legend-list">
              {planDist.map((d) => (
                <li key={d.label}>
                  <span className="legend-dot" style={{ background: d.color }} />
                  <span className="legend-name">{d.label}</span>
                  <strong>{d.value}</strong>
                  <em>{Math.round((d.value / activeTotal) * 100)}%</em>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card
          title="Expiring Soon"
          subtitle="Memberships ending within 30 days — act before they lapse"
          action={
            <button className="link-btn" onClick={() => navigate('members-expiring')}>
              View all <ArrowRight size={14} />
            </button>
          }
        >
          {expiringList.length === 0 ? (
            <p className="muted">No memberships expiring in the next 30 days.</p>
          ) : (
            <ul className="list-rows">
              {expiringList.map((m) => (
                <li key={m.id} className="list-row">
                  <button className="member-cell" onClick={() => openView(m.id)}>
                    <Avatar name={m.name} color={m.avatarColor} size="sm" />
                    <span>
                      <strong>{m.name}</strong>
                      <em>
                        {planMap[m.planId]?.name || '—'} · {m.id}
                      </em>
                    </span>
                  </button>
                  <div className="list-row-right">
                    <ExpiryChip member={m} />
                    <button className="btn btn-xs btn-primary" onClick={() => openRenew(m.id)}>
                      Renew
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Recent Activity" subtitle="Live feed from desk, online and QR signups">
          <ul className="activity-list">
            {activities.slice(0, 6).map((a) => {
              const Icon = ACT_ICON[a.type] || Activity;
              return (
                <li key={a.id} className="activity-row">
                  <span className={`activity-icon act-${a.type}`}>
                    <Icon size={15} />
                  </span>
                  <div className="activity-text">
                    <strong>{a.text}</strong>
                    <em>{a.detail}</em>
                  </div>
                  <span className="activity-time">{timeAgo(a.minsAgo)}</span>
                </li>
              );
            })}
          </ul>
        </Card>
      </div>

      <div className="grid grid-2">
        <Card title="Weekly Check-in Rhythm" subtitle="Average daily visits over the last 8 weeks">
          <BarChart data={weekdayAttendance} height={220} color="#22d3ee" showValues />
        </Card>

        <Card title="Billing Health" subtitle="Simulated payments across all methods">
          <div className="billing-grid">
            <div className="billing-tile">
              <span>Collected</span>
              <strong>{currency(stats.totalRevenue)}</strong>
              <em>{stats.paidCount} paid invoices</em>
            </div>
            <div className="billing-tile tone-amber">
              <span>Outstanding</span>
              <strong>{currency(stats.outstanding)}</strong>
              <em>{stats.pendingCount} pending</em>
            </div>
            <div className="billing-tile tone-red">
              <span>Failed</span>
              <strong>{stats.failedCount}</strong>
              <em>needs retry</em>
            </div>
          </div>
          <div className="quick-grid">
            {quickActions.map(({ label, icon: Icon, onClick, tone }) => (
              <button key={label} className={`quick-tile tone-${tone}`} onClick={onClick}>
                <span className="quick-icon"><Icon size={18} /></span>
                <span>{label}</span>
              </button>
            ))}
          </div>
          <div className="note-line">
            <Badge tone="gray" dot>Demo mode</Badge>
            <span>All figures are sample data — no database or payment gateway is connected.</span>
            <button className="link-btn" onClick={resetDemo}>Reset sample data</button>
          </div>
        </Card>
      </div>
    </div>
  );
}
