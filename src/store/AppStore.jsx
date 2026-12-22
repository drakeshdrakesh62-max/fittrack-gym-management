import { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import { buildSeedState, seedActivities, dateISO, daysUntil, TODAY_ISO } from '../data/sampleData.js';
import { daysLeft } from '../utils/metrics.js';

const AppContext = createContext(null);

const AVATAR_COLORS = ['#22d3ee', '#a78bfa', '#a3e635', '#fb923c', '#38bdf8', '#f472b6', '#facc15', '#34d399'];
let toastSeq = 0;

export function AppProvider({ children }) {
  const seed = useMemo(() => buildSeedState(), []);
  const [plans, setPlans] = useState(seed.plans);
  const [members, setMembers] = useState(seed.members);
  const [payments, setPayments] = useState(seed.payments);
  const [activities, setActivities] = useState(seedActivities);
  const [toasts, setToasts] = useState([]);
  const [memberQuery, setMemberQuery] = useState('');

  const memberMap = useMemo(() => Object.fromEntries(members.map((m) => [m.id, m])), [members]);

  const notify = useCallback((message, tone = 'success') => {
    const id = ++toastSeq;
    setToasts((t) => [...t, { id, message, tone }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4500);
  }, []);

  const dismissToast = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const pushActivity = useCallback((type, text, detail) => {
    const id = `act-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setActivities((a) => [{ id, type, text, detail, minsAgo: 0 }, ...a].slice(0, 30));
  }, []);

  const nextMemberId = useCallback(() => {
    const max = members.reduce((acc, m) => Math.max(acc, Number(String(m.id).replace('FT-', '')) || 1000), 1000);
    return `FT-${max + 1}`;
  }, [members]);

  const nextTxn = useCallback(() => {
    const max = payments.reduce((acc, p) => Math.max(acc, Number(String(p.id).replace('TXN-', '')) || 48000), 48000);
    return `TXN-${max + 1}`;
  }, [payments]);

  const recordPayment = useCallback(
    (payload, opts = {}) => {
      const plan = plans.find((p) => p.id === payload.planId);
      const member = memberMap[payload.memberId];
      const payment = {
        id: nextTxn(),
        memberId: payload.memberId || 'WALK-IN',
        memberName: payload.memberName || member?.name || 'Walk-in Guest',
        planId: plan?.id || payload.planId || 'custom',
        planName: plan?.name || payload.planName || 'Custom Charge',
        amount: Number(payload.amount ?? plan?.price ?? 0),
        date: payload.date || TODAY_ISO,
        method: payload.method || 'Card',
        status: payload.status || 'Paid',
        invoice: payload.invoice || `INV-${2620 + Math.floor(Math.random() * 700)}`,
      };
      setPayments((prev) => [payment, ...prev]);
      if (!opts.silent) {
        pushActivity('payment', `Payment ${payment.status.toLowerCase()} — ${payment.memberName}`, `${payment.planName} · $${payment.amount}`);
      }
      return payment;
    },
    [plans, memberMap, nextTxn, pushActivity]
  );

  const addMember = useCallback(
    (input, opts = {}) => {
      const plan = plans.find((p) => p.id === input.planId) || plans[0];
      if (!plan) return null;
      const id = nextMemberId();
      const member = {
        id,
        name: input.name.trim(),
        email: (input.email || '').trim().toLowerCase(),
        phone: input.phone || '',
        gender: input.gender || 'Other',
        age: Number(input.age) || 28,
        planId: plan.id,
        joinDate: TODAY_ISO,
        expiryDate: dateISO(plan.durationDays),
        frozen: false,
        lastVisit: TODAY_ISO,
        checkinsThisMonth: 0,
        source: opts.source || 'Front Desk',
        avatarColor: AVATAR_COLORS[members.length % AVATAR_COLORS.length],
      };
      setMembers((prev) => [...prev, member]);
      if (input.paid !== false) {
        recordPayment(
          { memberId: id, planId: plan.id, amount: plan.price, method: input.method || 'Card', status: 'Paid' },
          { silent: true }
        );
      }
      pushActivity(
        'signup',
        `${member.source === 'QR Self-Signup' ? 'New QR self-signup' : 'New member'}: ${member.name}`,
        `${plan.name} · $${plan.price}${input.paid === false ? ' · payment pending' : ''}`
      );
      notify(`${member.name} added on ${plan.name} · ${member.id}`, 'success');
      return member;
    },
    [plans, members.length, nextMemberId, recordPayment, pushActivity, notify]
  );

  const updateMember = useCallback(
    (id, patch) => {
      setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
    },
    []
  );

  const deleteMember = useCallback(
    (id) => {
      const member = memberMap[id];
      setMembers((prev) => prev.filter((m) => m.id !== id));
      if (member) notify(`${member.name} removed from the roster`, 'info');
    },
    [memberMap, notify]
  );

  const toggleFreeze = useCallback(
    (id) => {
      const member = memberMap[id];
      if (!member) return;
      const next = !member.frozen;
      setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, frozen: next } : m)));
      notify(`${member.name}'s membership ${next ? 'frozen' : 'reactivated'}`, next ? 'info' : 'success');
      pushActivity('status', `Membership ${next ? 'frozen' : 'reactivated'} — ${member.name}`, member.id);
    },
    [memberMap, notify, pushActivity]
  );

  const renewMember = useCallback(
    (id, planId) => {
      const member = memberMap[id];
      if (!member) return;
      const plan = plans.find((p) => p.id === planId) || plans.find((p) => p.id === member.planId);
      if (!plan) return;
      const base = Math.max(0, daysUntil(member.expiryDate));
      const newExpiry = dateISO(base + plan.durationDays);
      setMembers((prev) => prev.map((m) => (m.id === id ? { ...m, planId: plan.id, expiryDate: newExpiry, frozen: false } : m)));
      const payment = recordPayment({ memberId: id, planId: plan.id, amount: plan.price, method: 'Card', status: 'Paid' }, { silent: true });
      pushActivity('renewal', `Renewed ${plan.name} for ${member.name}`, `$${plan.price} · ${payment.id} · expires ${newExpiry}`);
      notify(`${member.name} renewed on ${plan.name} until ${newExpiry}`, 'success');
      return payment;
    },
    [memberMap, plans, recordPayment, pushActivity, notify]
  );

  const registerViaQR = useCallback(
    (payload) => addMember({ ...payload, paid: true, method: 'Card' }, { source: 'QR Self-Signup' }),
    [addMember]
  );

  const setPaymentStatus = useCallback(
    (id, status) => {
      const payment = payments.find((p) => p.id === id);
      if (!payment) return;
      setPayments((prev) => prev.map((p) => (p.id === id ? { ...p, status } : p)));
      const verb = status === 'Paid' ? 'Payment received' : status === 'Refunded' ? 'Payment refunded' : `Payment marked ${status.toLowerCase()}`;
      pushActivity('payment', `${verb} — ${payment.memberName}`, `${payment.planName} · $${payment.amount} · ${payment.id}`);
      notify(`${payment.id} ${status === 'Paid' ? 'marked as paid' : status === 'Refunded' ? 'refunded' : status.toLowerCase()}`, status === 'Refunded' ? 'info' : 'success');
    },
    [payments, pushActivity, notify]
  );

  const addPlan = useCallback(
    (input) => {
      const baseId = input.name.trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || `plan-${plans.length + 1}`;
      let id = baseId;
      let n = 2;
      while (plans.some((p) => p.id === id)) id = `${baseId}-${n++}`;
      const plan = {
        id,
        name: input.name.trim(),
        price: Number(input.price) || 0,
        durationDays: Number(input.durationDays) || 30,
        tagline: input.tagline || '',
        features: (input.features || '').split('\n').map((f) => f.trim()).filter(Boolean),
        active: true,
        color: AVATAR_COLORS[plans.length % AVATAR_COLORS.length],
      };
      setPlans((prev) => [...prev, plan]);
      pushActivity('plan', `New membership plan created: ${plan.name}`, `$${plan.price} / ${plan.durationDays} days`);
      notify(`Plan “${plan.name}” created`, 'success');
      return plan;
    },
    [plans, pushActivity, notify]
  );

  const updatePlan = useCallback(
    (id, patch) => {
      setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, ...patch } : p)));
      notify('Plan details updated', 'success');
    },
    [notify]
  );

  const togglePlanActive = useCallback(
    (id) => {
      const plan = plans.find((p) => p.id === id);
      if (!plan) return;
      setPlans((prev) => prev.map((p) => (p.id === id ? { ...p, active: !p.active } : p)));
      notify(`${plan.name} ${plan.active ? 'archived' : 'published'}`, plan.active ? 'info' : 'success');
    },
    [plans, notify]
  );

  const resetDemo = useCallback(() => {
    const fresh = buildSeedState();
    setPlans(fresh.plans);
    setMembers(fresh.members);
    setPayments(fresh.payments);
    setActivities(seedActivities);
    setMemberQuery('');
    notify('Sample data reset', 'info');
  }, [notify]);

  const value = useMemo(
    () => ({
      plans, members, payments, activities, toasts, memberQuery, memberMap,
      setMemberQuery, notify, dismissToast, addMember, updateMember, deleteMember,
      toggleFreeze, renewMember, registerViaQR, recordPayment, setPaymentStatus,
      addPlan, updatePlan, togglePlanActive, resetDemo,
    }),
    [plans, members, payments, activities, toasts, memberQuery, memberMap, notify, dismissToast, addMember, updateMember, deleteMember, toggleFreeze, renewMember, registerViaQR, recordPayment, setPaymentStatus, addPlan, updatePlan, togglePlanActive, resetDemo]
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}

/** Convenience hook: subscribed expiring count for nav badges. */
export function useAlertCounts() {
  const { members, payments } = useApp();
  return useMemo(
    () => ({
      expiring: members.filter((m) => daysLeft(m) >= 0 && daysLeft(m) <= 30 && !m.frozen).length,
      pendingPayments: payments.filter((p) => p.status === 'Pending' || p.status === 'Failed').length,
    }),
    [members, payments]
  );
}
