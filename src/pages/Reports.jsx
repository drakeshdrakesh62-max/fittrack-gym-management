import { useMemo } from 'react';
import {
  Download, UserCheck, Repeat, CalendarDays, Activity, FileSpreadsheet, Dumbbell, Clock3,
} from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { computeStats, currency, memberStatus, statusLabel } from '../utils/metrics.js';
import { membershipGrowth, monthlyRevenue, revenueByPlan } from '../utils/series.js';
import { weekdayAttendance, hourlyTraffic, classPerformance, retentionCohorts } from '../data/sampleData.js';
import { downloadCSV } from '../utils/csv.js';
import { Card, StatCard, Badge } from '../components/ui.jsx';
import { AreaChart, BarChart, ProgressBar } from '../components/charts.jsx';

export default function Reports() {
  const { members, payments, plans, notify } = useApp();

  const stats = useMemo(() => computeStats(members, payments, plans), [members, payments, plans]);
  const growth = useMemo(() => membershipGrowth(members, 12), [members]);
  const rev = useMemo(() => monthlyRevenue(payments, 12), [payments]);
  const planRev = useMemo(() => revenueByPlan(payments, plans), [payments, plans]);
  const planMap = useMemo(() => Object.fromEntries(plans.map((p) => [p.id, p])), [plans]);

  const totalAttendance = weekdayAttendance.reduce((s, d) => s + d.value, 0);
  const avgDaily = Math.round(totalAttendance / weekdayAttendance.length);
  const peakHour = [...hourlyTraffic].sort((a, b) => b.value - a.value)[0];
  const peakDay = [...weekdayAttendance].sort((a, b) => b.value - a.value)[0];
  const totalRevPaid = planRev.reduce((s, r) => s + r.value, 0) || 1;

  const exportMembers = () => {
    downloadCSV(
      'fittrack-members.csv',
      ['ID', 'Name', 'Email', 'Phone', 'Plan', 'Status', 'Join date', 'Expiry date', 'Source', 'Last visit'],
      members.map((m) => [
        m.id,
        m.name,
        m.email,
        m.phone,
        planMap[m.planId]?.name || '',
        statusLabel(memberStatus(m)),
        m.joinDate,
        m.expiryDate,
        m.source,
        m.lastVisit,
      ])
    );
    notify(`Exported ${members.length} members to CSV`, 'success');
  };

  const exportPayments = () => {
    downloadCSV(
      'fittrack-payments.csv',
      ['Transaction', 'Invoice', 'Member', 'Plan', 'Date', 'Method', 'Amount', 'Status'],
      payments.map((p) => [p.id, p.invoice, p.memberName, p.planName, p.date, p.method, p.amount, p.status])
    );
    notify(`Exported ${payments.length} payments to CSV`, 'success');
  };

  return (
    <div className="page">
      <Card>
        <div className="report-bar">
          <div className="report-bar-text">
            <Badge tone="cyan" dot>
              Sample dataset
            </Badge>
            <span>
              Analytics below are computed live from the demo workspace. Exports download the current session data as CSV.
            </span>
          </div>
          <div className="report-actions">
            <button className="btn btn-outline btn-sm" onClick={exportMembers}>
              <FileSpreadsheet size={15} /> Members CSV
            </button>
            <button className="btn btn-outline btn-sm" onClick={exportPayments}>
              <Download size={15} /> Payments CSV
            </button>
          </div>
        </div>
      </Card>

      <div className="stat-grid stat-grid-4">
        <StatCard label="Active rate" value={`${stats.activeRate}%`} icon={UserCheck} tone="green" footnote={`${stats.active} of ${stats.total} memberships live`} />
        <StatCard label="Retention rate" value={`${stats.retentionRate}%`} icon={Repeat} tone="cyan" footnote="Share of recent joiners still active" />
        <StatCard label="Avg member tenure" value={`${stats.avgTenureDays} days`} icon={CalendarDays} tone="violet" footnote="Average time since joining" />
        <StatCard label="Avg daily check-ins" value={avgDaily} icon={Activity} tone="amber" footnote={`Busiest day: ${peakDay.label} · ${peakDay.value}`} />
      </div>

      <div className="grid grid-2">
        <Card title="New Members per Month" subtitle="Joiners recorded over the last 12 months">
          <BarChart
            data={growth.map((g) => ({ label: g.label, value: g.joiners }))}
            color="#22d3ee"
            height={250}
            showValues
          />
        </Card>

        <Card title="Attendance by Weekday" subtitle="Average visits per weekday across the last 8 weeks">
          <BarChart
            data={weekdayAttendance.map((d) => ({ label: d.label, value: d.value }))}
            color="#a3e635"
            height={250}
            showValues
          />
        </Card>
      </div>

      <Card title="Revenue vs Target" subtitle="Paid revenue and monthly target over the last 12 months">
        <AreaChart
          labels={rev.map((r) => r.label)}
          series={[
            { name: 'Revenue', color: '#22d3ee', data: rev.map((r) => r.revenue) },
            { name: 'Target', color: '#a78bfa', data: rev.map((r) => r.target), area: false },
          ]}
          height={290}
        />
      </Card>

      <Card
        title="Hourly Gym Traffic"
        subtitle="Average check-ins per hour — plan staffing around the peaks"
        action={<Badge tone="violet" dot>Peak {peakHour.label}m · {peakHour.value} visits</Badge>}
      >
        <BarChart
          data={hourlyTraffic.map((h) => ({ label: h.label, value: h.value }))}
          color="#a78bfa"
          height={230}
        />
      </Card>

      <div className="grid grid-2">
        <Card title="Class Performance" subtitle="Attendance and fill rate by group class" padded={false}>
          <div className="table-wrap">
            <table className="table table-inline">
              <thead>
                <tr>
                  <th>Class</th>
                  <th>Avg class size</th>
                  <th className="col-wide">Fill rate</th>
                  <th>Monthly visits</th>
                </tr>
              </thead>
              <tbody>
                {classPerformance.map((c) => (
                  <tr key={c.name}>
                    <td>
                      <strong>{c.name}</strong>
                      <em className="cell-sub">{c.coach}</em>
                    </td>
                    <td>
                      {Math.round((c.fill / 100) * c.capacity)} / {c.capacity}
                    </td>
                    <td className="col-wide">
                      <div className="attain-cell">
                        <ProgressBar value={c.fill} color={c.fill >= 80 ? '#34d399' : c.fill >= 65 ? '#22d3ee' : '#fbbf24'} height={6} />
                        <span>{c.fill}%</span>
                      </div>
                    </td>
                    <td>
                      <strong>{c.attendance}</strong>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Member Retention Curve" subtitle="Share of each signup cohort still active by month">
          <BarChart
            data={retentionCohorts.map((c) => ({ label: c.period.replace('Month ', 'M'), value: c.retained }))}
            color="#f472b6"
            height={250}
            showValues
            valueFormat={(v) => `${v}%`}
          />
          <p className="note-line">
            <Dumbbell size={13} /> Biggest drop-off is between month 2 and month 4 — a targeted renewal nudge at day 45 could lift
            this curve.
          </p>
        </Card>
      </div>

      <Card title="Plan Performance" subtitle="Paid revenue and average member value by plan" padded={false}>
        <div className="table-wrap">
          <table className="table table-inline">
            <thead>
              <tr>
                <th>Plan</th>
                <th>Members</th>
                <th>Active</th>
                <th>Revenue</th>
                <th>ARPU</th>
                <th className="col-wide">Revenue share</th>
              </tr>
            </thead>
            <tbody>
              {[...plans]
                .map((p, i) => ({ plan: p, rev: planRev[i]?.value || 0 }))
                .sort((a, b) => b.rev - a.rev)
                .map(({ plan, rev: r }) => {
                  const enrolled = members.filter((m) => m.planId === plan.id).length;
                  const active = stats.planDistribution.find((d) => d.label === plan.name)?.value ?? 0;
                  const share = Math.round((r / totalRevPaid) * 100);
                  return (
                    <tr key={plan.id}>
                      <td>
                        <span className="plan-tag">
                          <span className="plan-dot" style={{ background: plan.color }} />
                          <strong>{plan.name}</strong>
                        </span>
                      </td>
                      <td>{enrolled}</td>
                      <td>{active}</td>
                      <td>
                        <strong>{currency(r)}</strong>
                      </td>
                      <td>{enrolled ? currency(Math.round(r / enrolled)) : '—'}</td>
                      <td className="col-wide">
                        <div className="attain-cell">
                          <ProgressBar value={share} color={plan.color} height={6} />
                          <span>{share}%</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
            </tbody>
          </table>
        </div>
      </Card>

      <p className="note-line">
        <Clock3 size={13} /> Reports are generated client-side from in-browser sample data — no database, export pipeline or
        payment gateway is connected yet.
      </p>
    </div>
  );
}
