import {
  LayoutDashboard, Users, UserCheck, CalendarClock, UserCog, Wallet,
  Layers, CreditCard, QrCode, BarChart3,
} from 'lucide-react';

export const NAV_GROUPS = [
  {
    label: 'Dashboard',
    items: [{ key: 'overview', label: 'Overview Dashboard', icon: LayoutDashboard }],
  },
  {
    label: 'Members',
    items: [
      { key: 'members-all', label: 'Total Members', icon: Users },
      { key: 'members-active', label: 'Active Members', icon: UserCheck },
      { key: 'members-expiring', label: 'Expiring Memberships', icon: CalendarClock, badge: 'expiring' },
      { key: 'members-manage', label: 'Member Management', icon: UserCog },
    ],
  },
  {
    label: 'Revenue',
    items: [
      { key: 'revenue', label: 'Revenue Overview', icon: Wallet },
      { key: 'plans', label: 'Membership Plans', icon: Layers },
      { key: 'payments', label: 'Payment Management', icon: CreditCard, badge: 'pendingPayments' },
    ],
  },
  {
    label: 'Growth',
    items: [
      { key: 'qr', label: 'QR Code Registration', icon: QrCode },
      { key: 'reports', label: 'Reports & Analytics', icon: BarChart3 },
    ],
  },
];

export const PAGE_META = {
  overview: { title: 'Overview Dashboard', sub: 'Live snapshot of memberships, revenue and retention.' },
  'members-all': { title: 'Total Members', sub: 'Every member on record across all plans.' },
  'members-active': { title: 'Active Members', sub: 'Members in good standing with time remaining.' },
  'members-expiring': { title: 'Expiring Memberships', sub: 'Renewal pipeline for the next 30 days.' },
  revenue: { title: 'Revenue Overview', sub: 'Earnings, targets and monthly growth.' },
  'members-manage': { title: 'Member Management', sub: 'Add, edit, freeze, renew or remove memberships.' },
  plans: { title: 'Membership Plans', sub: 'Pricing, features and plan performance.' },
  payments: { title: 'Payment Management', sub: 'Transactions, dues and refunds — simulated billing.' },
  qr: { title: 'QR Code Registration', sub: 'Self-signup QR codes and instant onboarding.' },
  reports: { title: 'Reports & Analytics', sub: 'Attendance, retention and plan performance insights.' },
};
