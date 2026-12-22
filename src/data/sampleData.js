// FITTRACK sample dataset — deterministic, generated relative to today's date.
// No database or payment gateway is connected; all figures are demo data held in app state.

const DAY = 86400000;

function startOfToday() {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

const BASE = startOfToday();

function mulberry32(a) {
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function dateISO(offsetDays) {
  const d = new Date(BASE + offsetDays * DAY);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function parseISO(iso) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

export const TODAY_ISO = dateISO(0);
const TODAY_UTC = parseISO(TODAY_ISO);

export function daysUntil(iso) {
  return Math.round((parseISO(iso) - TODAY_UTC) / DAY);
}

export function addDaysISO(iso, days) {
  return dateISO(daysUntil(iso) + days);
}

// ---------------------------------------------------------------------------
// Membership plans
// ---------------------------------------------------------------------------

export const seedPlans = [
  {
    id: 'starter',
    name: 'Starter Monthly',
    price: 29,
    durationDays: 30,
    tagline: 'Flexible month-to-month access',
    features: ['Gym floor access', 'Locker room', '1 group class / week', 'Mobile check-in'],
    active: true,
    color: '#38bdf8',
  },
  {
    id: 'student',
    name: 'Student Monthly',
    price: 19,
    durationDays: 30,
    tagline: 'Verified students, full floor access',
    features: ['Gym floor access', 'Off-peak group classes', 'Locker room', 'Mobile check-in'],
    active: true,
    color: '#a78bfa',
  },
  {
    id: 'standard',
    name: 'Standard Quarterly',
    price: 79,
    durationDays: 90,
    tagline: 'Best value for consistent training',
    features: ['24/7 gym access', 'Unlimited group classes', 'Sauna & steam', 'InBody scan quarterly'],
    active: true,
    color: '#22d3ee',
  },
  {
    id: 'elite',
    name: 'Elite Annual',
    price: 299,
    durationDays: 365,
    tagline: 'Premium all-in membership',
    features: ['24/7 all-club access', 'Unlimited classes + guest passes', 'Recovery zone & sauna', '2 PT sessions / month', 'Priority booking'],
    active: true,
    color: '#a3e635',
  },
  {
    id: 'coaching',
    name: 'Coaching Pro',
    price: 149,
    durationDays: 30,
    tagline: '1-on-1 coaching and nutrition',
    features: ['Personal trainer 3x / week', 'Custom nutrition plan', 'Weekly progress review', 'All-club access'],
    active: true,
    color: '#fb923c',
  },
];

// ---------------------------------------------------------------------------
// Members
// ---------------------------------------------------------------------------

const NAME_POOL = [
  'Arjun Mehta', 'Sofia Ramirez', 'Liam Carter', 'Priya Nair', 'Marcus Johnson',
  'Chloe Bennett', 'Ethan Brooks', 'Isabella Rossi', 'Noah Williams', 'Amara Okafor',
  'Lucas Silva', 'Maya Patel', 'Daniel Kim', 'Zoe Thompson', 'Omar Haddad',
  'Grace Miller', 'Ravi Sharma', 'Emma Collins', 'Jacob Turner', 'Aisha Khan',
  'Diego Morales', 'Hannah Lee', 'Tyler Reed', 'Nina Petrova', 'Samuel Adeyemi',
  'Olivia Parker', 'Kabir Malhotra', 'Elena Vasquez', 'Ryan Cooper', 'Leila Farouk',
  'Nathan Hughes', 'Ananya Iyer', 'Caleb Foster', 'Jasmine Wong', 'Victor Ivanov',
  'Sienna Moore', 'Adam Fischer', 'Rosa Delgado', 'Cameron Price', 'Fatima Zahra',
  'Henry Walsh', 'Ivy Chen', 'Mason Rivera', 'Naomi Sato', 'Owen Gallagher',
  'Paula Mendes', 'Quinn Harper', 'Rahul Verma', 'Sara Lindqvist', 'Trevor Blake',
  'Ursula Meyer', 'Wesley Grant', 'Yara Haddad', 'Zane Michael',
];

const PLAN_WEIGHTS = [
  'standard', 'starter', 'standard', 'elite', 'starter', 'student',
  'coaching', 'standard', 'starter', 'elite', 'student', 'coaching',
  'standard', 'starter', 'standard', 'elite',
];

const METHODS = ['Card', 'Card', 'UPI', 'Bank Transfer', 'Cash', 'Auto-Debit', 'Auto-Debit'];
const SOURCES = ['Front Desk', 'Online', 'QR Self-Signup', 'QR Self-Signup', 'Referral'];
const AVATAR_COLORS = ['#22d3ee', '#a78bfa', '#a3e635', '#fb923c', '#38bdf8', '#f472b6', '#facc15', '#34d399'];

export function initialsOf(name) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0].toUpperCase())
    .join('');
}

export function buildSeedState() {
  const rand = mulberry32(20260317);
  const plansById = Object.fromEntries(seedPlans.map((p) => [p.id, p]));
  const members = [];
  const payments = [];
  let txn = 48200;

  const count = NAME_POOL.length;
  for (let i = 0; i < count; i++) {
    const name = NAME_POOL[i];
    const planId = PLAN_WEIGHTS[i % PLAN_WEIGHTS.length];
    const plan = plansById[planId];
    const r = rand();

    let expiryOff;
    if (r < 0.15) expiryOff = Math.floor(rand() * 31); // expiring within 30 days
    else if (r < 0.25) expiryOff = -1 - Math.floor(rand() * 55); // lapsed
    else expiryOff = 31 + Math.floor(rand() * 190); // healthy active

    // Guarantee a visible renewal pipeline inside the expiring window.
    if (i % 9 === 3) expiryOff = 1 + Math.floor(rand() * 12);
    if (i % 13 === 5) expiryOff = 14 + Math.floor(rand() * 15);

    let joinOff;
    let cycles = 1 + Math.floor(rand() * 3);
    if (i < 10) {
      // Recent sign-ups to drive "new this month" numbers
      joinOff = -(1 + Math.floor(rand() * 27));
      expiryOff = joinOff + plan.durationDays + (rand() < 0.25 ? Math.floor(rand() * 20) : 0);
      cycles = 1;
    } else {
      joinOff = expiryOff - plan.durationDays * cycles;
      while (joinOff > -10) {
        cycles += 1;
        joinOff = expiryOff - plan.durationDays * cycles;
      }
    }

    const frozen = expiryOff > 35 && rand() < 0.055;
    const member = {
      id: `FT-${1001 + i}`,
      name,
      email: `${name.toLowerCase().replace(/[^a-z]+/g, '.')}@mail.fit`,
      phone: `+1 (415) ${String(200 + Math.floor(rand() * 780))}-${String(1000 + Math.floor(rand() * 8999))}`,
      gender: i % 2 === 0 ? 'Male' : 'Female',
      age: 19 + Math.floor(rand() * 38),
      planId,
      joinDate: dateISO(joinOff),
      expiryDate: dateISO(expiryOff),
      frozen,
      lastVisit: dateISO(-Math.floor(rand() * 9)),
      checkinsThisMonth: Math.floor(rand() * 20),
      source: SOURCES[Math.floor(rand() * SOURCES.length)],
      avatarColor: AVATAR_COLORS[i % AVATAR_COLORS.length],
    };
    members.push(member);

    // Payments attached to the latest one or two billing cycles (never in the future).
    for (let k = 0; k < Math.min(cycles, 2) + (i < 10 ? 1 : 0); k++) {
      const payOff = k === 0 ? joinOff : joinOff - plan.durationDays * k;
      if (payOff > 1) continue;
      let status = 'Paid';
      const sp = rand();
      if (k === 0 && expiryOff < 0 && sp < 0.35) status = 'Failed';
      else if (k === 0 && expiryOff >= 0 && expiryOff <= 30 && sp < 0.3) status = 'Pending';
      else if (sp > 0.985) status = 'Refunded';
      payments.push({
        id: `TXN-${txn++}`,
        memberId: member.id,
        memberName: member.name,
        planId: plan.id,
        planName: plan.name,
        amount: plan.price,
        date: dateISO(payOff),
        method: METHODS[Math.floor(rand() * METHODS.length)],
        status,
        invoice: `INV-${2620 + Math.floor(rand() * 700)}`,
      });
    }
  }

  // A few QR self-signups inside the recent window
  members.slice(0, 6).forEach((m, idx) => {
    if (idx % 2 === 0) m.source = 'QR Self-Signup';
  });

  payments.sort((a, b) => (a.date < b.date ? 1 : -1));

  return { plans: seedPlans.map((p) => ({ ...p })), members, payments };
}

// ---------------------------------------------------------------------------
// Historical series for charts / analytics
// ---------------------------------------------------------------------------

export function lastMonths(n = 12) {
  const now = new Date(BASE);
  const out = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: d.toLocaleString('en-US', { month: 'short' }),
      year: d.getFullYear(),
    });
  }
  return out;
}

const REVENUE_BASELINE = [7200, 7850, 7420, 8310, 8940, 8620, 9450, 9870, 10240, 10980, 11460, 12180];
const EXPENSE_BASELINE = [5100, 5180, 5320, 5260, 5480, 5610, 5580, 5740, 5900, 5980, 6140, 6250];
const TARGET_BASELINE = [7600, 8000, 8000, 8500, 9000, 9000, 9600, 10000, 10400, 11000, 11600, 12200];

export function buildRevenueSeries() {
  return lastMonths(12).map((m, i) => ({
    ...m,
    revenue: REVENUE_BASELINE[i],
    expenses: EXPENSE_BASELINE[i],
    target: TARGET_BASELINE[i],
  }));
}

// Attendance by weekday (visits per day, averaged over the last 8 weeks)
export const weekdayAttendance = [
  { label: 'Mon', value: 196 },
  { label: 'Tue', value: 214 },
  { label: 'Wed', value: 188 },
  { label: 'Thu', value: 205 },
  { label: 'Fri', value: 162 },
  { label: 'Sat', value: 138 },
  { label: 'Sun', value: 96 },
];

// Average check-ins per hour (6am - 10pm)
export const hourlyTraffic = [
  { label: '6a', value: 42 }, { label: '7a', value: 58 }, { label: '8a', value: 51 },
  { label: '9a', value: 33 }, { label: '10a', value: 24 }, { label: '11a', value: 19 },
  { label: '12p', value: 27 }, { label: '1p', value: 22 }, { label: '2p', value: 16 },
  { label: '3p', value: 18 }, { label: '4p', value: 29 }, { label: '5p', value: 47 },
  { label: '6p', value: 63 }, { label: '7p', value: 69 }, { label: '8p', value: 52 },
  { label: '9p', value: 31 },
];

export const classPerformance = [
  { name: 'HIIT Blast', coach: 'Maya Ross', attendance: 92, capacity: 30, fill: 87 },
  { name: 'Strength Lab', coach: 'Derek Cole', attendance: 84, capacity: 24, fill: 91 },
  { name: 'Power Yoga', coach: 'Anika Rao', attendance: 71, capacity: 28, fill: 68 },
  { name: 'Spin Sprint', coach: 'Leo Park', attendance: 66, capacity: 32, fill: 74 },
  { name: 'Boxing Fundamentals', coach: 'Tariq Bell', attendance: 58, capacity: 20, fill: 79 },
  { name: 'Mobility Flow', coach: 'Sara Lind', attendance: 41, capacity: 22, fill: 52 },
];

export const retentionCohorts = [
  { period: 'Month 1', retained: 100 },
  { period: 'Month 2', retained: 84 },
  { period: 'Month 3', retained: 73 },
  { period: 'Month 4', retained: 66 },
  { period: 'Month 5', retained: 61 },
  { period: 'Month 6', retained: 58 },
];

// Seed activity feed (minutes ago)
export const seedActivities = [
  { id: 'a1', type: 'payment', text: 'Payment received from Priya Nair', detail: 'Standard Quarterly · $79', minsAgo: 12 },
  { id: 'a2', type: 'signup', text: 'New QR self-signup: Zane Michael', detail: 'Starter Monthly · $29', minsAgo: 38 },
  { id: 'a3', type: 'renewal', text: 'Renewed Elite Annual for Lucas Silva', detail: '$299 · Auto-Debit', minsAgo: 96 },
  { id: 'a4', type: 'expiring', text: '3 memberships expire within 3 days', detail: 'Renewal outreach queued', minsAgo: 145 },
  { id: 'a5', type: 'payment', text: 'Failed auto-debit for Omar Haddad', detail: '$79 · Card declined', minsAgo: 210 },
  { id: 'a6', type: 'signup', text: 'New member at front desk: Ivy Chen', detail: 'Coaching Pro · $149', minsAgo: 260 },
];
