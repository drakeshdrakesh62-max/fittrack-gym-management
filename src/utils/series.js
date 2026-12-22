import { lastMonths, buildRevenueSeries } from '../data/sampleData.js';

/** Paid revenue per calendar month for the last `n` months, matched with targets. */
export function monthlyRevenue(payments, n = 12) {
  const months = lastMonths(n);
  const baseline = buildRevenueSeries();
  const paid = payments.filter((p) => p.status === 'Paid');
  return months.map((m, i) => {
    const revenue = paid.filter((p) => p.date.slice(0, 7) === m.key).reduce((s, p) => s + p.amount, 0);
    const base = baseline[i] || baseline[baseline.length - 1];
    return { ...m, revenue, target: base.target, expenses: base.expenses };
  });
}

/** New joiners per month for the last `n` months (plus cumulative member count). */
export function membershipGrowth(members, n = 12) {
  const months = lastMonths(n);
  return months.map((m) => {
    const joiners = members.filter((x) => x.joinDate.slice(0, 7) === m.key).length;
    return { ...m, joiners };
  });
}

/** Paid revenue grouped by plan. */
export function revenueByPlan(payments, plans) {
  const paid = payments.filter((p) => p.status === 'Paid');
  return plans.map((plan) => ({
    label: plan.name,
    value: paid.filter((p) => p.planId === plan.id).reduce((s, p) => s + p.amount, 0),
    color: plan.color,
  }));
}

/** Paid revenue grouped by payment method. */
export function revenueByMethod(payments) {
  const paid = payments.filter((p) => p.status === 'Paid');
  const map = new Map();
  paid.forEach((p) => map.set(p.method, (map.get(p.method) || 0) + p.amount));
  return [...map.entries()]
    .map(([label, value]) => ({ label, value }))
    .sort((a, b) => b.value - a.value);
}

/** Sum a numeric field across an array. */
export function sumBy(list, field) {
  return list.reduce((s, x) => s + (Number(x[field]) || 0), 0);
}
