import { useMemo, useState } from 'react';
import { Plus, Check, Pencil, Eye, EyeOff, Layers, Users, Tag, Crown } from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { currency, currencyExact, daysLeft } from '../utils/metrics.js';
import { revenueByPlan } from '../utils/series.js';
import { Card, StatCard, Badge, Modal } from '../components/ui.jsx';
import { BarChart, ProgressBar } from '../components/charts.jsx';

const EMPTY_FORM = { name: '', price: '', durationDays: '30', tagline: '', features: '' };

export default function MembershipPlans() {
  const { plans, members, payments, addPlan, updatePlan, togglePlanActive } = useApp();
  const [modal, setModal] = useState(null); // { mode: 'new' } | { mode: 'edit', planId }
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});

  const planRevenue = useMemo(() => revenueByPlan(payments, plans), [payments, plans]);
  const revMap = useMemo(() => Object.fromEntries(planRevenue.map((r, i) => [plans[i].id, r.value])), [planRevenue, plans]);
  const totalRevenue = planRevenue.reduce((s, r) => s + r.value, 0) || 1;

  const subscribers = (planId) => members.filter((m) => m.planId === planId).length;
  const activeOn = (planId) => members.filter((m) => m.planId === planId && daysLeft(m) >= 0).length;

  const topPlan = [...plans].sort((a, b) => subscribers(b.id) - subscribers(a.id))[0];
  const activePlans = plans.filter((p) => p.active).length;
  const avgPrice = plans.length ? Math.round(plans.reduce((s, p) => s + p.price, 0) / plans.length) : 0;

  const openNew = () => {
    setForm(EMPTY_FORM);
    setErrors({});
    setModal({ mode: 'new' });
  };

  const openEdit = (plan) => {
    setForm({
      name: plan.name,
      price: String(plan.price),
      durationDays: String(plan.durationDays),
      tagline: plan.tagline || '',
      features: (plan.features || []).join('\n'),
    });
    setErrors({});
    setModal({ mode: 'edit', planId: plan.id });
  };

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Give the plan a name';
    if (!(Number(form.price) > 0)) errs.price = 'Price must be greater than 0';
    if (!(Number(form.durationDays) >= 1)) errs.durationDays = 'Duration must be at least 1 day';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const payload = {
      name: form.name.trim(),
      price: Number(form.price),
      durationDays: Math.round(Number(form.durationDays)),
      tagline: form.tagline.trim(),
      features: form.features
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean),
    };

    if (modal.mode === 'new') addPlan(payload);
    else updatePlan(modal.planId, payload);
    setModal(null);
  };

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard label="Active Plans" value={activePlans} icon={Layers} tone="cyan" footnote={`${plans.length} plans in catalogue`} />
        <StatCard label="Subscribers" value={members.length} icon={Users} tone="green" footnote="Members assigned to a plan" />
        <StatCard label="Average plan price" value={currency(avgPrice)} icon={Tag} tone="violet" footnote="Across all membership tiers" />
        <StatCard label="Most popular plan" value={topPlan ? topPlan.name : '—'} icon={Crown} tone="amber" footnote={topPlan ? `${subscribers(topPlan.id)} members enrolled` : 'No plans yet'} />
      </div>

      <div className="plans-head">
        <div>
          <h2 className="section-title">Membership Plans</h2>
          <p className="section-sub">Pricing tiers, perks and performance — edit instantly or roll out a new plan.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={openNew}>
          <Plus size={16} /> New Plan
        </button>
      </div>

      <div className="plans-grid">
        {plans.map((plan) => {
          const count = subscribers(plan.id);
          return (
            <article key={plan.id} className={`plan-card ${plan.active ? '' : 'archived'}`}>
              <header className="plan-head">
                <div className="plan-title">
                  <span className="plan-dot lg" style={{ background: plan.color }} />
                  <div>
                    <h3>{plan.name}</h3>
                    <p>{plan.tagline || 'Membership plan'}</p>
                  </div>
                </div>
                <Badge tone={plan.active ? 'green' : 'gray'} dot>
                  {plan.active ? 'Published' : 'Archived'}
                </Badge>
              </header>

              <div className="plan-price">
                <strong>{currency(plan.price)}</strong>
                <span>
                  / {plan.durationDays} days · {currencyExact(Math.round((plan.price / plan.durationDays) * 30))}/mo
                </span>
              </div>

              <ul className="plan-features">
                {(plan.features || []).map((f) => (
                  <li key={f}>
                    <Check size={14} style={{ color: plan.color }} /> {f}
                  </li>
                ))}
              </ul>

              <div className="plan-stats">
                <div>
                  <strong>{count}</strong>
                  <span>members</span>
                </div>
                <div>
                  <strong>{activeOn(plan.id)}</strong>
                  <span>active</span>
                </div>
                <div>
                  <strong>{currency(revMap[plan.id] || 0)}</strong>
                  <span>collected</span>
                </div>
              </div>

              <footer className="plan-foot">
                <button className="btn btn-ghost btn-sm" onClick={() => openEdit(plan)}>
                  <Pencil size={14} /> Edit plan
                </button>
                <button className="btn btn-ghost btn-sm" onClick={() => togglePlanActive(plan.id)}>
                  {plan.active ? (
                    <>
                      <EyeOff size={14} /> Archive
                    </>
                  ) : (
                    <>
                      <Eye size={14} /> Publish
                    </>
                  )}
                </button>
              </footer>
            </article>
          );
        })}
      </div>

      <div className="grid grid-2">
        <Card title="Subscribers by Plan" subtitle="All-time members enrolled on each tier">
          <BarChart
            data={plans.map((p) => ({ label: p.name.split(' ')[0], value: subscribers(p.id), color: p.color }))}
            height={250}
            showValues
          />
        </Card>

        <Card title="Plan Revenue Leaderboard" subtitle="Paid revenue collected per plan">
          <div className="table-wrap table-inline">
            <table className="table">
              <thead>
                <tr>
                  <th>Plan</th>
                  <th>Active</th>
                  <th>Revenue</th>
                  <th className="col-wide">Share</th>
                </tr>
              </thead>
              <tbody>
                {[...plans]
                  .sort((a, b) => (revMap[b.id] || 0) - (revMap[a.id] || 0))
                  .map((p) => {
                    const rev = revMap[p.id] || 0;
                    const share = Math.round((rev / totalRevenue) * 100);
                    return (
                      <tr key={p.id}>
                        <td>
                          <span className="plan-tag">
                            <span className="plan-dot" style={{ background: p.color }} />
                            {p.name}
                          </span>
                        </td>
                        <td>{activeOn(p.id)}</td>
                        <td>
                          <strong>{currency(rev)}</strong>
                        </td>
                        <td className="col-wide">
                          <div className="attain-cell">
                            <ProgressBar value={share} color={p.color} height={6} />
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
      </div>

      <Modal
        open={!!modal}
        title={modal?.mode === 'edit' ? 'Edit membership plan' : 'Create membership plan'}
        subtitle={modal?.mode === 'edit' ? 'Changes apply to new renewals right away.' : 'Define pricing, duration and perks for a new tier.'}
        onClose={() => setModal(null)}
      >
        <form className="form" onSubmit={submit} noValidate>
          <div className="form-grid">
            <label className="field field-span-2">
              <span>Plan name</span>
              <input
                value={form.name}
                onChange={(e) => setField('name', e.target.value)}
                placeholder="e.g. Weekend Warrior"
                aria-invalid={!!errors.name}
              />
              {errors.name && <em className="field-error">{errors.name}</em>}
            </label>
            <label className="field">
              <span>Price (USD)</span>
              <input
                type="number"
                min="0"
                step="0.01"
                value={form.price}
                onChange={(e) => setField('price', e.target.value)}
                placeholder="49"
                aria-invalid={!!errors.price}
              />
              {errors.price && <em className="field-error">{errors.price}</em>}
            </label>
            <label className="field">
              <span>Duration (days)</span>
              <input
                type="number"
                min="1"
                step="1"
                value={form.durationDays}
                onChange={(e) => setField('durationDays', e.target.value)}
                placeholder="30"
                aria-invalid={!!errors.durationDays}
              />
              {errors.durationDays && <em className="field-error">{errors.durationDays}</em>}
            </label>
            <label className="field field-span-2">
              <span>Tagline</span>
              <input
                value={form.tagline}
                onChange={(e) => setField('tagline', e.target.value)}
                placeholder="One-line pitch shown on the plan card"
              />
            </label>
            <label className="field field-span-2">
              <span>Perks — one per line</span>
              <textarea
                rows={4}
                value={form.features}
                onChange={(e) => setField('features', e.target.value)}
                placeholder={'Gym floor access\nUnlimited classes\nLocker room'}
              />
            </label>
          </div>
          <div className="form-actions">
            <button type="button" className="btn btn-ghost" onClick={() => setModal(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary">
              {modal?.mode === 'edit' ? 'Save changes' : 'Create plan'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
