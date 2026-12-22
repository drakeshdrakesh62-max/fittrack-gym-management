import { useMemo } from 'react';
import { DollarSign, Repeat, Landmark, AlertTriangle } from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { computeStats, currency, currencyExact, compactCurrency } from '../utils/metrics.js';
import { monthlyRevenue, revenueByPlan, revenueByMethod } from '../utils/series.js';
import { Card, StatCard, Badge } from '../components/ui.jsx';
import { AreaChart, DonutChart, BarChart, ProgressBar } from '../components/charts.jsx';

export default function RevenueOverview() {
  const { members, payments, plans } = useApp();
  const stats = useMemo(() => computeStats(members, payments, plans), [members, payments, plans]);
  const rev = useMemo(() => monthlyRevenue(payments), [payments]);
  const byPlan = useMemo(() => revenueByPlan(payments, plans), [payments, plans]);
  const byMethod = useMemo(() => revenueByMethod(payments), [payments]);

  const totalCollected = byPlan.reduce((s, d) => s + d.value, 0) || 1;
  const ytdRevenue = rev.reduce((s, r) => s + r.revenue, 0);
  const latest = rev[rev.length - 1];

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard
          label="Revenue · last 30 days"
          value={currency(stats.rev30)}
          icon={DollarSign}
          tone="cyan"
          delta={stats.revGrowth}
          deltaLabel="vs prior 30 days"
        />
        <StatCard label="Monthly recurring" value={currency(stats.mrr)} icon={Repeat} tone="violet" footnote="Normalized across active plans" />
        <StatCard label="Total collected" value={currency(stats.totalRevenue)} icon={Landmark} tone="green" footnote={`${stats.paidCount} paid invoices`} />
        <StatCard
          label="Outstanding dues"
          value={currency(stats.outstanding)}
          icon={AlertTriangle}
          tone="amber"
          footnote={`${stats.pendingCount} pending · ${stats.failedCount} failed`}
        />
      </div>

      <Card
        title="Revenue vs Target"
        subtitle="Paid revenue against monthly growth targets · last 12 months"
        action={
          <div className="card-head-right">
            <Badge tone="green">{currency(ytdRevenue)} collected</Badge>
            <div className="legend">
              <span><i style={{ background: '#22d3ee' }} /> Revenue</span>
              <span><i style={{ background: '#a78bfa' }} /> Target</span>
            </div>
          </div>
        }
      >
        <AreaChart
          labels={rev.map((r) => r.label)}
          series={[
            { name: 'Revenue', color: '#22d3ee', data: rev.map((r) => r.revenue) },
            { name: 'Target', color: '#a78bfa', data: rev.map((r) => r.target), dashed: true, area: false },
          ]}
          height={300}
        />
      </Card>

      <div className="grid grid-2">
        <Card title="Revenue by Plan" subtitle="Paid revenue contribution per membership plan">
          <div className="donut-layout">
            <DonutChart data={byPlan.filter((d) => d.value > 0)} centerValue={compactCurrency(totalCollected)} centerLabel="total collected" />
            <ul className="legend-list">
              {byPlan
                .filter((d) => d.value > 0)
                .sort((a, b) => b.value - a.value)
                .map((d) => (
                  <li key={d.label}>
                    <span className="legend-dot" style={{ background: d.color }} />
                    <span className="legend-name">{d.label}</span>
                    <strong>{currency(d.value)}</strong>
                    <em>{Math.round((d.value / totalCollected) * 100)}%</em>
                  </li>
                ))}
            </ul>
          </div>
        </Card>

        <Card title="Revenue by Payment Method" subtitle="Collected across card, UPI, bank transfer, cash and auto-debit">
          {byMethod.length ? (
            <BarChart data={byMethod} height={260} color="#a78bfa" valueFormat={currency} showValues />
          ) : (
            <p className="muted">No paid payments yet.</p>
          )}
        </Card>
      </div>

      <Card title="Monthly Breakdown" subtitle="Collected vs target, operating costs and net position">
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th>Month</th>
                <th>Collected</th>
                <th>Target</th>
                <th>Variance</th>
                <th className="col-wide">Attainment</th>
                <th>Expenses</th>
                <th>Net</th>
              </tr>
            </thead>
            <tbody>
              {[...rev].reverse().map((r) => {
                const variance = r.revenue - r.target;
                const attainment = r.target ? Math.min(140, Math.round((r.revenue / r.target) * 100)) : 0;
                const net = r.revenue - r.expenses;
                return (
                  <tr key={r.key}>
                    <td>
                      <strong>{r.label}</strong>
                    </td>
                    <td>{currency(r.revenue)}</td>
                    <td className="muted">{currency(r.target)}</td>
                    <td>
                      <span className={`delta ${variance >= 0 ? 'up' : 'down'}`}>
                        {variance >= 0 ? '+' : '−'}
                        {currencyExact(Math.abs(variance))}
                      </span>
                    </td>
                    <td className="col-wide">
                      <div className="attain-cell">
                        <ProgressBar value={Math.min(100, attainment)} color={attainment >= 100 ? '#a3e635' : '#22d3ee'} height={6} />
                        <span>{attainment}%</span>
                      </div>
                    </td>
                    <td className="muted">{currency(r.expenses)}</td>
                    <td>
                      <strong className={net >= 0 ? 'text-green' : 'text-red'}>{currency(net)}</strong>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <p className="note-line note-pad">
          <Badge tone="gray" dot>Demo data</Badge>
          <span>
            Billing is simulated in this workspace. Latest month: {latest.label} · {currency(latest.revenue)} collected against a{' '}
            {currency(latest.target)} target.
          </span>
        </p>
      </Card>
    </div>
  );
}
