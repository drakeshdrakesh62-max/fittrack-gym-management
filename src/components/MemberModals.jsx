import { useEffect, useState } from 'react';
import { CalendarPlus, Pencil, UserPlus, Snowflake, Play } from 'lucide-react';
import { Modal, Avatar, StatusBadge, Toggle, Badge } from './ui.jsx';
import { useApp } from '../store/AppStore.jsx';
import { dateISO, daysUntil } from '../data/sampleData.js';
import { currency, formatDate, daysLeft, memberStatus, statusLabel, currencyExact } from '../utils/metrics.js';

const fieldId = (name) => `member-${name}`;

function MemberForm({ member, mode, onClose }) {
  const { plans, addMember, updateMember, notify } = useApp();
  const availablePlans = plans.filter((p) => p.active || p.id === member?.planId);
  const planOptions = availablePlans.length ? availablePlans : plans;

  const [form, setForm] = useState({
    name: member?.name || '',
    email: member?.email || '',
    phone: member?.phone || '',
    gender: member?.gender || 'Female',
    age: member?.age ?? 28,
    planId: member?.planId || planOptions[0]?.id || '',
    expiryDate: member?.expiryDate || '',
    frozen: !!member?.frozen,
    paid: true,
    method: 'Card',
  });
  const [errors, setErrors] = useState({});
  const plan = plans.find((p) => p.id === form.planId);

  const set = (key) => (e) =>
    setForm((f) => ({ ...f, [key]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));

  const submit = (e) => {
    e.preventDefault();
    const err = {};
    if (!form.name.trim() || form.name.trim().length < 2) err.name = 'Enter the member’s full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) err.email = 'Enter a valid email address';
    const age = Number(form.age);
    if (!age || age < 12 || age > 100) err.age = 'Enter an age between 12 and 100';
    if (!form.planId) err.planId = 'Choose a membership plan';
    if (mode === 'edit' && !form.expiryDate) err.expiryDate = 'An expiry date is required';
    setErrors(err);
    if (Object.keys(err).length) return;

    if (mode === 'add') {
      addMember({ ...form, age });
    } else {
      updateMember(member.id, {
        name: form.name.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        gender: form.gender,
        age,
        planId: form.planId,
        expiryDate: form.expiryDate,
        frozen: form.frozen,
      });
      notify(`${form.name.trim()} updated`, 'success');
    }
    onClose();
  };

  return (
    <form onSubmit={submit} className="form" noValidate>
      <div className="form-grid">
        <div className={`field ${errors.name ? 'has-error' : ''}`}>
          <label htmlFor={fieldId('name')}>Full name</label>
          <input id={fieldId('name')} className="input" value={form.name} onChange={set('name')} placeholder="e.g. Jordan Blake" autoFocus />
          {errors.name && <span className="field-error">{errors.name}</span>}
        </div>
        <div className={`field ${errors.email ? 'has-error' : ''}`}>
          <label htmlFor={fieldId('email')}>Email</label>
          <input id={fieldId('email')} className="input" type="email" value={form.email} onChange={set('email')} placeholder="member@mail.fit" />
          {errors.email && <span className="field-error">{errors.email}</span>}
        </div>
        <div className="field">
          <label htmlFor={fieldId('phone')}>Phone</label>
          <input id={fieldId('phone')} className="input" value={form.phone} onChange={set('phone')} placeholder="+1 (415) 555-0142" />
        </div>
        <div className="field-row">
          <div className={`field ${errors.age ? 'has-error' : ''}`}>
            <label htmlFor={fieldId('age')}>Age</label>
            <input id={fieldId('age')} className="input" type="number" min="12" max="100" value={form.age} onChange={set('age')} />
            {errors.age && <span className="field-error">{errors.age}</span>}
          </div>
          <div className="field">
            <label htmlFor={fieldId('gender')}>Gender</label>
            <select id={fieldId('gender')} className="select" value={form.gender} onChange={set('gender')}>
              <option>Female</option>
              <option>Male</option>
              <option>Other</option>
            </select>
          </div>
        </div>
        <div className={`field ${errors.planId ? 'has-error' : ''}`}>
          <label htmlFor={fieldId('plan')}>Membership plan</label>
          <select id={fieldId('plan')} className="select" value={form.planId} onChange={set('planId')}>
            {planOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name} — {currency(p.price)} / {p.durationDays} days{p.active ? '' : ' (archived)'}
              </option>
            ))}
          </select>
          {errors.planId && <span className="field-error">{errors.planId}</span>}
        </div>

        {mode === 'edit' ? (
          <>
            <div className={`field ${errors.expiryDate ? 'has-error' : ''}`}>
              <label htmlFor={fieldId('expiry')}>Membership expiry</label>
              <input id={fieldId('expiry')} className="input" type="date" value={form.expiryDate} onChange={set('expiryDate')} />
              {errors.expiryDate && <span className="field-error">{errors.expiryDate}</span>}
            </div>
            <div className="field toggle-field">
              <div>
                <label htmlFor={fieldId('frozen')}>Membership frozen</label>
                <span className="field-hint">Freeze pauses active status and check-in access.</span>
              </div>
              <Toggle checked={form.frozen} onChange={() => setForm((f) => ({ ...f, frozen: !f.frozen }))} label="Freeze membership" />
            </div>
          </>
        ) : (
          <>
            <div className="field toggle-field">
              <div>
                <label htmlFor={fieldId('paid')}>Collect payment now (simulated)</label>
                <span className="field-hint">
                  {plan ? `${plan.name} · ${currency(plan.price)}` : 'Select a plan to see pricing'}
                </span>
              </div>
              <Toggle checked={form.paid} onChange={() => setForm((f) => ({ ...f, paid: !f.paid }))} label="Collect payment now" />
            </div>
            {form.paid && (
              <div className="field">
                <label htmlFor={fieldId('method')}>Payment method</label>
                <select id={fieldId('method')} className="select" value={form.method} onChange={set('method')}>
                  <option>Card</option>
                  <option>UPI</option>
                  <option>Cash</option>
                  <option>Bank Transfer</option>
                  <option>Auto-Debit</option>
                </select>
              </div>
            )}
          </>
        )}
      </div>

      <div className="modal-foot">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          {mode === 'add' ? (
            <>
              <UserPlus size={16} /> Add member
            </>
          ) : (
            <>
              <Pencil size={15} /> Save changes
            </>
          )}
        </button>
      </div>
    </form>
  );
}

function RenewForm({ member, onClose }) {
  const { plans, renewMember } = useApp();
  const [planId, setPlanId] = useState(member.planId);
  const plan = plans.find((p) => p.id === planId) || plans.find((p) => p.id === member.planId) || plans[0];
  const left = daysUntil(member.expiryDate);
  const base = Math.max(0, left);
  const newExpiry = plan ? dateISO(base + plan.durationDays) : member.expiryDate;

  const submit = (e) => {
    e.preventDefault();
    renewMember(member.id, planId);
    onClose();
  };

  return (
    <form onSubmit={submit} className="form">
      <div className="renew-summary">
        <div>
          <span>Current expiry</span>
          <strong>{formatDate(member.expiryDate)}</strong>
          <em>{left < 0 ? `${Math.abs(left)} days lapsed` : `${left} days remaining`}</em>
        </div>
        <div className="renew-arrow">→</div>
        <div>
          <span>New expiry</span>
          <strong>{formatDate(newExpiry)}</strong>
          <em>+{plan?.durationDays} days{left > 0 ? ' (time is added to the current expiry)' : ''}</em>
        </div>
      </div>

      <div className="field">
        <label htmlFor="renew-plan">Renewal plan</label>
        <select id="renew-plan" className="select" value={planId} onChange={(e) => setPlanId(e.target.value)}>
          {plans.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {currency(p.price)} / {p.durationDays} days
            </option>
          ))}
        </select>
      </div>

      {plan && (
        <div className="renew-charge">
          <span>Charge on renewal (simulated payment · Card)</span>
          <strong>{currencyExact(plan.price)}</strong>
        </div>
      )}

      <div className="modal-foot">
        <button type="button" className="btn btn-ghost" onClick={onClose}>
          Cancel
        </button>
        <button type="submit" className="btn btn-primary">
          <CalendarPlus size={16} /> Confirm renewal
        </button>
      </div>
    </form>
  );
}

function MemberDetails({ member, onClose, onEdit, onRenew }) {
  const { payments, toggleFreeze } = useApp();
  const status = memberStatus(member);
  const left = daysLeft(member);
  const history = payments.filter((p) => p.memberId === member.id).sort((a, b) => (a.date < b.date ? 1 : -1));

  return (
    <div className="member-detail">
      <div className="detail-head">
        <Avatar name={member.name} color={member.avatarColor} size="lg" />
        <div>
          <strong>{member.name}</strong>
          <span>
            {member.id} · {member.email}
          </span>
        </div>
        <StatusBadge status={status} label={statusLabel(status)} />
      </div>

      <div className="detail-grid">
        <div>
          <span>Phone</span>
          <strong>{member.phone || '—'}</strong>
        </div>
        <div>
          <span>Age / Gender</span>
          <strong>
            {member.age} · {member.gender}
          </strong>
        </div>
        <div>
          <span>Plan</span>
          <strong>{member.planName || '—'}</strong>
        </div>
        <div>
          <span>Joined</span>
          <strong>{formatDate(member.joinDate)}</strong>
        </div>
        <div>
          <span>Expiry</span>
          <strong>{formatDate(member.expiryDate)}</strong>
        </div>
        <div>
          <span>Time left</span>
          <strong>{left < 0 ? `Lapsed ${Math.abs(left)}d` : `${left} days`}</strong>
        </div>
        <div>
          <span>Last visit</span>
          <strong>{formatDate(member.lastVisit)}</strong>
        </div>
        <div>
          <span>Check-ins (month)</span>
          <strong>{member.checkinsThisMonth}</strong>
        </div>
        <div>
          <span>Signup source</span>
          <strong>{member.source}</strong>
        </div>
        <div>
          <span>Lifetime billed</span>
          <strong>{currency(history.filter((p) => p.status === 'Paid').reduce((s, p) => s + p.amount, 0))}</strong>
        </div>
      </div>

      {history.length > 0 && (
        <div className="detail-history">
          <h4>Payment history</h4>
          <ul>
            {history.map((p) => (
              <li key={p.id}>
                <div>
                  <strong>{p.planName}</strong>
                  <span>
                    {formatDate(p.date)} · {p.method} · {p.id}
                  </span>
                </div>
                <div className="history-right">
                  <Badge tone={p.status === 'Paid' ? 'green' : p.status === 'Pending' ? 'amber' : p.status === 'Failed' ? 'red' : 'purple'}>{p.status}</Badge>
                  <strong>{currency(p.amount)}</strong>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="modal-foot">
        <button type="button" className="btn btn-outline" onClick={() => toggleFreeze(member.id)}>
          {member.frozen ? <Play size={15} /> : <Snowflake size={15} />}
          {member.frozen ? 'Unfreeze' : 'Freeze'}
        </button>
        <div className="foot-right">
          <button type="button" className="btn btn-ghost" onClick={onClose}>
            Close
          </button>
          <button type="button" className="btn btn-outline" onClick={() => onEdit(member.id)}>
            <Pencil size={15} /> Edit
          </button>
          <button type="button" className="btn btn-primary" onClick={() => onRenew(member.id)}>
            <CalendarPlus size={15} /> Renew
          </button>
        </div>
      </div>
    </div>
  );
}

export default function MemberModals({ modal, onClose }) {
  const { memberMap, plans } = useApp();
  const member = modal.memberId ? memberMap[modal.memberId] : null;

  // Close stale modal if the member was deleted.
  useEffect(() => {
    if (modal.type && modal.memberId && !memberMap[modal.memberId]) onClose();
  }, [modal, memberMap, onClose]);

  if (!modal.type) return null;

  if (modal.type === 'add') {
    return (
      <Modal open title="Add New Member" subtitle="Register a member and optionally collect the first payment." onClose={onClose} size="lg">
        <MemberForm mode="add" onClose={onClose} />
      </Modal>
    );
  }
  if (!member) return null;

  if (modal.type === 'edit') {
    return (
      <Modal open title={`Edit ${member.name}`} subtitle={`Member ID ${member.id}`} onClose={onClose} size="lg">
        <MemberForm mode="edit" member={member} onClose={onClose} />
      </Modal>
    );
  }

  if (modal.type === 'renew') {
    return (
      <Modal open title="Renew Membership" subtitle={`Extend ${member.name}'s membership and record the payment.`} onClose={onClose}>
        <RenewForm member={member} onClose={onClose} />
      </Modal>
    );
  }

  if (modal.type === 'view') {
    const plan = plans.find((p) => p.id === member.planId);
    return (
      <Modal open title="Member Profile" subtitle="Full membership record" onClose={onClose} size="lg">
        <MemberDetails member={{ ...member, planName: plan?.name }} onClose={onClose} onEdit={(id) => modal.type && openMemberModal(id)} onRenew={(id) => openMemberModal(id, 'renew')} />
      </Modal>
    );
  }

  return null;
}

// Helper used by the details view to switch modal type while keeping the same member.
let switchHandler = null;
export function registerModalSwitch(handler) {
  switchHandler = handler;
}
function openMemberModal(id, type = 'edit') {
  if (switchHandler) switchHandler({ type, memberId: id });
}
