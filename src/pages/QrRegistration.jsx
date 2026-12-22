import { useEffect, useMemo, useState } from 'react';
import QRCode from 'qrcode';
import {
  QrCode, Download, Copy, Link2, UserPlus, CheckCircle2, Users, TrendingUp, X, ScanLine,
} from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';
import { useUi } from '../store/UiContext.jsx';
import { currency, formatShortDate, memberStatus, statusLabel } from '../utils/metrics.js';
import { daysUntil } from '../data/sampleData.js';
import { Card, StatCard, Badge, Avatar, StatusBadge, EmptyState } from '../components/ui.jsx';

const SAMPLE_PEOPLE = [
  { name: 'Jordan Blake', email: 'jordan.blake@example.com', phone: '555-0142', age: '29', gender: 'Male' },
  { name: 'Sofia Marin', email: 'sofia.marin@example.com', phone: '555-0177', age: '26', gender: 'Female' },
  { name: 'Ethan Cole', email: 'ethan.cole@example.com', phone: '555-0193', age: '34', gender: 'Male' },
  { name: 'Nia Rivers', email: 'nia.rivers@example.com', phone: '555-0128', age: '31', gender: 'Female' },
];

const EMPTY_FORM = { name: '', email: '', phone: '', age: '', gender: 'Female' };

export default function QrRegistration() {
  const { plans, members, registerViaQR, notify } = useApp();
  const { openView } = useUi();
  const published = plans.filter((p) => p.active);

  const [planId, setPlanId] = useState(published[0]?.id || plans[0]?.id || '');
  const [qrDataUrl, setQrDataUrl] = useState('');
  const [form, setForm] = useState(EMPTY_FORM);
  const [errors, setErrors] = useState({});
  const [lastReg, setLastReg] = useState(null);

  const plan = plans.find((p) => p.id === planId) || plans[0];
  const planMap = useMemo(() => Object.fromEntries(plans.map((p) => [p.id, p])), [plans]);

  // The poster code simply opens the self-signup page with the plan preselected.
  const joinUrl = `${window.location.origin}/join?plan=${planId}`;

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(joinUrl, { width: 440, margin: 2, color: { dark: '#050812', light: '#ffffff' } }, (err, url) => {
      if (!cancelled && !err) setQrDataUrl(url);
    });
    return () => {
      cancelled = true;
    };
  }, [joinUrl]);

  const qrMembers = useMemo(
    () => members.filter((m) => m.source === 'QR Self-Signup').sort((a, b) => (a.joinDate < b.joinDate ? 1 : -1)),
    [members]
  );
  const recentSignups = qrMembers.filter((m) => daysUntil(m.joinDate) >= -30).length;
  const share = members.length ? Math.round((qrMembers.length / members.length) * 100) : 0;
  const topQrPlan = useMemo(() => {
    const counts = {};
    qrMembers.forEach((m) => {
      counts[m.planId] = (counts[m.planId] || 0) + 1;
    });
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1])[0];
    return top ? { name: planMap[top[0]]?.name || '—', count: top[1] } : { name: '—', count: 0 };
  }, [qrMembers, planMap]);

  const setField = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  const fillSample = () => {
    const pick = SAMPLE_PEOPLE[Math.floor(Math.random() * SAMPLE_PEOPLE.length)];
    setForm(pick);
    setErrors({});
  };

  const downloadQr = () => {
    if (!qrDataUrl) return;
    const a = document.createElement('a');
    a.href = qrDataUrl;
    a.download = `fittrack-qr-${planId}.png`;
    a.click();
    notify('QR poster downloaded as PNG', 'success');
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(joinUrl);
      notify('Signup link copied to clipboard', 'success');
    } catch {
      notify('Clipboard blocked by the browser — select the link to copy it manually', 'error');
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const errs = {};
    if (form.name.trim().length < 2) errs.name = 'Enter your full name';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email.trim())) errs.email = 'Enter a valid email address';
    if (form.phone.replace(/\D/g, '').length < 7) errs.phone = 'Enter a valid phone number';
    if (form.age !== '' && (Number(form.age) < 12 || Number(form.age) > 99)) errs.age = 'Age must be between 12 and 99';
    if (!plan) errs.plan = 'No membership plan available';
    setErrors(errs);
    if (Object.keys(errs).length) return;

    const member = registerViaQR({
      name: form.name,
      email: form.email,
      phone: form.phone,
      age: form.age,
      gender: form.gender,
      planId: plan.id,
    });
    if (!member) return;
    setLastReg(member);
    setForm(EMPTY_FORM);
    notify(`QR self-signup complete — ${member.name}`, 'success');
  };

  return (
    <div className="page">
      <div className="stat-grid stat-grid-4">
        <StatCard label="QR signups" value={qrMembers.length} icon={QrCode} tone="violet" footnote={`${share}% of your roster joined by QR`} />
        <StatCard label="Joined in last 30 days" value={recentSignups} icon={TrendingUp} tone="green" footnote="Self-service conversions" />
        <StatCard label="Most popular QR plan" value={topQrPlan.name} icon={Users} tone="cyan" footnote={`${topQrPlan.count} signups via QR`} />
        <StatCard label="Scan completion" value="68%" icon={ScanLine} tone="amber" footnote="Sample funnel — scans that become members" />
      </div>

      <div className="qr-layout">
        <Card
          title="Scan to Join"
          subtitle="Display this code at the entrance, on flyers or on receipts — it opens the self-signup page with the plan preselected."
          action={<Badge tone="cyan" dot>Live preview</Badge>}
        >
          <div className="qr-ticket">
            <div className="qr-frame">
              {qrDataUrl ? (
                <img src={qrDataUrl} alt={`QR code to join FITTRACK on the ${plan?.name || 'selected'} plan`} width="220" height="220" />
              ) : (
                <span className="muted">Generating QR code…</span>
              )}
            </div>

            <div className="qr-ticket-text">
              <strong>{plan?.name || 'Membership'}</strong>
              <span>
                {currency(plan?.price || 0)} · {plan?.durationDays || 30} days · first payment simulated on signup
              </span>
            </div>

            <div className="qr-actions">
              <button type="button" className="btn btn-outline btn-sm" onClick={downloadQr} disabled={!qrDataUrl}>
                <Download size={15} /> Download PNG
              </button>
              <button type="button" className="btn btn-primary btn-sm" onClick={copyLink}>
                <Copy size={15} /> Copy signup link
              </button>
            </div>

            <div className="qr-url" title={joinUrl}>
              <Link2 size={14} />
              <span>{joinUrl}</span>
            </div>

            <label className="field qr-plan-field">
              <span>Plan linked to this QR code</span>
              <select value={planId} onChange={(e) => setPlanId(e.target.value)}>
                {plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} · {currency(p.price)}
                    {p.active ? '' : ' (archived)'}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </Card>

        <Card
          title="Simulate a Self-Signup"
          subtitle="This is what a new member submits after scanning. Registering creates the member, assigns the plan and records a simulated first payment."
        >
          {lastReg && (
            <div className="success-banner" role="status">
              <CheckCircle2 size={18} />
              <div>
                <strong>{lastReg.name} is in — {lastReg.id}</strong>
                <span>
                  {planMap[lastReg.planId]?.name || 'Plan'} · expires {formatShortDate(lastReg.expiryDate)} · first payment recorded
                </span>
              </div>
              <button type="button" className="icon-btn" onClick={() => setLastReg(null)} aria-label="Dismiss confirmation">
                <X size={15} />
              </button>
            </div>
          )}

          <form className="form" onSubmit={submit} noValidate>
            <div className="form-grid">
              <label className={`field field-span-2 ${errors.name ? 'has-error' : ''}`}>
                <span>Full name</span>
                <input value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="e.g. Jordan Blake" aria-invalid={!!errors.name} />
                {errors.name && <em className="field-error">{errors.name}</em>}
              </label>

              <label className={`field field-span-2 ${errors.email ? 'has-error' : ''}`}>
                <span>Email</span>
                <input type="email" value={form.email} onChange={(e) => setField('email', e.target.value)} placeholder="name@example.com" aria-invalid={!!errors.email} />
                {errors.email && <em className="field-error">{errors.email}</em>}
              </label>

              <label className={`field ${errors.phone ? 'has-error' : ''}`}>
                <span>Phone</span>
                <input value={form.phone} onChange={(e) => setField('phone', e.target.value)} placeholder="555-0142" aria-invalid={!!errors.phone} />
                {errors.phone && <em className="field-error">{errors.phone}</em>}
              </label>

              <label className={`field ${errors.age ? 'has-error' : ''}`}>
                <span>Age</span>
                <input type="number" min="12" max="99" value={form.age} onChange={(e) => setField('age', e.target.value)} placeholder="29" aria-invalid={!!errors.age} />
                {errors.age && <em className="field-error">{errors.age}</em>}
              </label>

              <label className="field">
                <span>Gender</span>
                <select value={form.gender} onChange={(e) => setField('gender', e.target.value)}>
                  <option>Female</option>
                  <option>Male</option>
                  <option>Other</option>
                </select>
              </label>

              <label className="field">
                <span>Selected plan</span>
                <input value={plan ? `${plan.name} · ${currency(plan.price)}` : '—'} readOnly aria-readonly="true" />
              </label>
            </div>

            <div className="form-actions">
              <button type="button" className="btn btn-ghost" onClick={fillSample}>
                Use sample details
              </button>
              <button type="submit" className="btn btn-primary">
                <UserPlus size={16} /> Register via QR
              </button>
            </div>
          </form>
        </Card>
      </div>

      <Card
        title="QR Signups"
        subtitle="Members who joined through the QR flow — no front-desk involvement"
        action={<Badge tone="violet">{qrMembers.length} signups</Badge>}
        padded={false}
      >
        {qrMembers.length === 0 ? (
          <EmptyState title="No QR signups yet" message="Use the simulator above to register your first QR member." />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Member</th>
                  <th className="col-plan">Plan</th>
                  <th>Joined</th>
                  <th>Expires</th>
                  <th>Status</th>
                  <th className="th-actions">Actions</th>
                </tr>
              </thead>
              <tbody>
                {qrMembers.slice(0, 12).map((m) => {
                  const st = memberStatus(m);
                  const p = planMap[m.planId];
                  return (
                    <tr key={m.id}>
                      <td>
                        <button className="member-cell" onClick={() => openView(m.id)} title={`View ${m.name}`}>
                          <Avatar name={m.name} color={m.avatarColor} />
                          <span>
                            <strong>{m.name}</strong>
                            <em>
                              {m.id} · {m.email || m.phone}
                            </em>
                          </span>
                        </button>
                      </td>
                      <td className="col-plan">
                        <span className="plan-tag">
                          <span className="plan-dot" style={{ background: p?.color || '#94a3b8' }} />
                          {p?.name || '—'}
                        </span>
                      </td>
                      <td>{formatShortDate(m.joinDate)}</td>
                      <td>{formatShortDate(m.expiryDate)}</td>
                      <td>
                        <StatusBadge status={st} label={statusLabel(st)} />
                      </td>
                      <td>
                        <div className="row-actions">
                          <button className="btn btn-xs btn-ghost" onClick={() => openView(m.id)}>
                            View profile
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </div>
  );
}
