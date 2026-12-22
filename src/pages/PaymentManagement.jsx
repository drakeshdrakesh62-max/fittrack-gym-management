import { useEffect, useMemo, useState } from 'react';
import {
  DollarSign, Clock, AlertTriangle, RotateCcw, Plus, CheckCircle2, Search, X, ReceiptText,
} from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { currency, formatShortDate, statusLabel } from '../utils/metrics.js';
import { TODAY_ISO } from '../data/sampleData.js';
import { Card, StatCard, Badge, Modal, StatusBadge, Pagination, Segmented, EmptyState } from '../components/ui.jsx';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'Paid', label: 'Paid' },
  { value: 'Pending', label: 'Pending' },
  { value: 'Failed', label: 'Failed' },
  { value: 'Refunded', label: 'Refunded' },
];

const METHODS = ['Card', 'UPI', 'Bank Transfer', 'Cash', 'Auto-Debit'];

export default function PaymentManagement() {
  const { payments, plans, members, memberMap, recordPayment, setPaymentStatus, notify } = useApp();

  const [status, setStatus] = useState('all');
  const [method, setMethod] = useState('all');
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);

  const totals = useMemo(() => {
    const sum = (st) => payments.filter((p) => p.status === st).reduce((s, p) => s + p.amount, 0);
    const count = (st) => payments.filter((p) => p.status === st).length;
    return {
      collected: sum('Paid'), collectedCount: count('Paid'),
      pending: sum('Pending'), pendingCount: count('Pending'),
      failed: sum('Failed'), failedCount: count('Failed'),
      refunded: sum('Refunded'), refundedCount: count('Refunded'),
    };
  }, [payments]);

  const rows = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = payments.filter((p) => {
      if (status !== 'all' && p.status !== status) return false;
      if (method !== 'all' && p.method !== method) return false;
      if (!q) return true;
      return (
        p.id.toLowerCase().includes(q) ||
        p.memberName.toLowerCase().includes(q) ||
        p.planName.toLowerCase().includes(q) ||
        p.invoice.toLowerCase().includes(q)
      );
    });
    list.sort((a, b) => {
      if (sort === 'amount') return b.amount - a.amount;
      if (sort === 'oldest') return a.date < b.date ? -1 : 1;
      return a.date < b.date ? 1 : a.date > b.date ? -1 : b.id.localeCompare(a.id);
    });
    return list;
  }, [payments, status, method, search, sort]);

  useEffect(() => {
    setPage(1);
  }, [status, method, search, sort]);

  const pageCount = Math.ceil(rows.length / 10);
  const slice = rows.slice((page - 1) * 10, page * 10);

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard label="Collected" value={currency(totals.collected)} icon={DollarSign} tone="green" footnote={`${totals.collectedCount} paid transactions`} />
        <StatCard label="Pending" value={currency(totals.pending)} icon={Clock} tone="amber" footnote={`${totals.pendingCount} awaiting settlement`} />
        <StatCard label="Failed" value={currency(totals.failed)} icon={AlertTriangle} tone="red" footnote={`${totals.failedCount} needing retry`} />
        <StatCard label="Refunded" value={currency(totals.refunded)} icon={RotateCcw} tone="violet" footnote={`${totals.refundedCount} refunds issued`} />
      </div>

      <Card
        title="Transactions"
        subtitle="Every membership payment recorded in this workspace — simulated, no gateway connected"
        action={
          <div className="card-head-right">
            <Badge tone="gray">{rows.length} records</Badge>
            <button className="btn btn-primary btn-sm" onClick={() => setModalOpen(true)}>
              <Plus size={16} /> Record Payment
            </button>
          </div>
        }
        padded={false}
      >
        <div className="table-toolbar">
          <div className="search-box">
            <Search size={16} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search transaction, member, invoice or plan…"
              aria-label="Search transactions"
            />
            {search && (
              <button type="button" className="search-clear" onClick={() => setSearch('')} aria-label="Clear search">
                <X size={14} />
              </button>
            )}
          </div>
          <div className="toolbar-filters">
            <Segmented options={STATUS_TABS} value={status} onChange={setStatus} label="Payment status" />
            <select className="select select-sm" value={method} onChange={(e) => setMethod(e.target.value)} aria-label="Filter by payment method">
              <option value="all">All methods</option>
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
            <select className="select select-sm" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort transactions">
              <option value="newest">Sort: Newest first</option>
              <option value="oldest">Sort: Oldest first</option>
              <option value="amount">Sort: Highest amount</option>
            </select>
          </div>
        </div>

        {rows.length === 0 ? (
          <EmptyState title="No transactions match" message="Clear the search or switch the status tab to see recorded payments." />
        ) : (
          <>
            <div className="table-wrap">
              <table className="table">
                <thead>
                  <tr>
                    <th>Transaction</th>
                    <th>Member</th>
                    <th className="col-plan">Plan</th>
                    <th>Date</th>
                    <th className="col-visit">Method</th>
                    <th>Amount</th>
                    <th>Status</th>
                    <th className="th-actions">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {slice.map((p) => (
                    <tr key={p.id}>
                      <td>
                        <strong>{p.id}</strong>
                        <em className="cell-sub">{p.invoice}</em>
                      </td>
                      <td>{p.memberName}</td>
                      <td className="col-plan">{p.planName}</td>
                      <td>{formatShortDate(p.date)}</td>
                      <td className="col-visit">
                        <span className="method-tag">{p.method}</span>
                      </td>
                      <td>
                        <strong>{currency(p.amount)}</strong>
                      </td>
                      <td>
                        <StatusBadge status={p.status} label={p.status} />
                      </td>
                      <td>
                        <div className="row-actions">
                          {(p.status === 'Pending' || p.status === 'Failed') && (
                            <button
                              className="btn btn-xs btn-primary"
                              onClick={() => setPaymentStatus(p.id, 'Paid')}
                              aria-label={`Mark ${p.id} as paid`}
                              title="Mark as paid"
                            >
                              <CheckCircle2 size={14} /> Mark paid
                            </button>
                          )}
                          {p.status === 'Paid' && (
                            <button
                              className="row-btn"
                              onClick={() => setPaymentStatus(p.id, 'Refunded')}
                              aria-label={`Refund ${p.id}`}
                              title="Refund payment"
                            >
                              <RotateCcw size={15} />
                            </button>
                          )}
                          {p.status === 'Refunded' && <span className="muted">—</span>}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={page} pageCount={pageCount} onChange={setPage} total={rows.length} pageSize={10} />
          </>
        )}
      </Card>

      <RecordPaymentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        plans={plans}
        members={members}
        memberMap={memberMap}
        onSave={(payload) => {
          const payment = recordPayment(payload);
          notify(`Payment ${payment.status.toLowerCase()} · ${currency(payment.amount)} — ${payment.memberName}`, 'success');
          setModalOpen(false);
        }}
      />
    </div>
  );
}

function RecordPaymentModal({ open, onClose, plans, members, memberMap, onSave }) {
  const defaultPlan = plans[0];
  const [form, setForm] = useState({
    memberId: '',
    planId: defaultPlan?.id || '',
    amount: defaultPlan ? String(defaultPlan.price) : '',
    method: 'Card',
    status: 'Paid',
    date: TODAY_ISO,
  });
  const [errors, setErrors] = useState({});

  useEffect(() => {
    if (open) {
      setForm({
        memberId: '',
        planId: defaultPlan?.id || '',
        amount: defaultPlan ? String(defaultPlan.price) : '',
        method: 'Card',
        status: 'Paid',
        date: TODAY_ISO,
      });
      setErrors({});
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const onPlanChange = (planId) => {
    const plan = plans.find((p) => p.id === planId);
    setForm((f) => ({ ...f, planId, amount: plan ? String(plan.price) : f.amount }));
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (!form.memberId) errs.memberId = 'Choose a member';
    if (!(Number(form.amount) > 0)) errs.amount = 'Enter an amount greater than 0';
    if (!form.date) errs.date = 'Pick a payment date';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const member = memberMap[form.memberId];
    const plan = plans.find((p) => p.id === form.planId);
    onSave({
      memberId: form.memberId,
      memberName: member?.name || 'Walk-in Guest',
      planId: plan?.id,
      planName: plan?.name,
      amount: Number(form.amount),
      method: form.method,
      status: form.status,
      date: form.date,
    });
  };

  const sortedMembers = [...members].sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Modal
      open={open}
      title="Record a payment"
      subtitle="Simulated transaction — nothing is charged to a real gateway."
      onClose={onClose}
      size="sm"
    >
      <form className="form" onSubmit={submit} noValidate>
        <div className="form-grid">
          <label className="field field-span-2">
            <span>Member</span>
            <select value={form.memberId} onChange={(e) => setField('memberId', e.target.value)} aria-invalid={!!errors.memberId}>
              <option value="">Select a member…</option>
              {sortedMembers.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name} · {m.id}
                </option>
              ))}
            </select>
            {errors.memberId && <em className="field-error">{errors.memberId}</em>}
          </label>

          <label className="field">
            <span>Plan</span>
            <select value={form.planId} onChange={(e) => onPlanChange(e.target.value)}>
              {plans.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} · {currency(p.price)}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Amount (USD)</span>
            <input
              type="number"
              min="0"
              step="0.01"
              value={form.amount}
              onChange={(e) => setField('amount', e.target.value)}
              aria-invalid={!!errors.amount}
            />
            {errors.amount && <em className="field-error">{errors.amount}</em>}
          </label>

          <label className="field">
            <span>Method</span>
            <select value={form.method} onChange={(e) => setField('method', e.target.value)}>
              {METHODS.map((m) => (
                <option key={m} value={m}>
                  {m}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span>Status</span>
            <select value={form.status} onChange={(e) => setField('status', e.target.value)}>
              <option value="Paid">Paid</option>
              <option value="Pending">Pending</option>
            </select>
          </label>

          <label className="field field-span-2">
            <span>Payment date</span>
            <input type="date" value={form.date} max={TODAY_ISO} onChange={(e) => setField('date', e.target.value)} aria-invalid={!!errors.date} />
            {errors.date && <em className="field-error">{errors.date}</em>}
          </label>
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Cancel
          </button>
          <button type="submit" className="btn btn-primary">
            <ReceiptText size={16} /> Save payment
          </button>
        </div>
      </form>
    </Modal>
  );
}
