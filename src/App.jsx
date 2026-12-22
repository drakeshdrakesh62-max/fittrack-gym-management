import { useCallback, useMemo, useState } from 'react';
import { AppProvider } from './store/AppStore.jsx';
import { UiProvider } from './store/UiContext.jsx';
import Sidebar from './components/Sidebar.jsx';
import Topbar from './components/Topbar.jsx';
import Toaster from './components/Toaster.jsx';
import MemberModals from './components/MemberModals.jsx';
import Overview from './pages/Overview.jsx';
import TotalMembers from './pages/TotalMembers.jsx';
import ActiveMembers from './pages/ActiveMembers.jsx';
import ExpiringMemberships from './pages/ExpiringMemberships.jsx';
import RevenueOverview from './pages/RevenueOverview.jsx';
import MemberManagement from './pages/MemberManagement.jsx';
import MembershipPlans from './pages/MembershipPlans.jsx';
import PaymentManagement from './pages/PaymentManagement.jsx';
import QrRegistration from './pages/QrRegistration.jsx';
import Reports from './pages/Reports.jsx';

const PAGES = {
  overview: Overview,
  'members-all': TotalMembers,
  'members-active': ActiveMembers,
  'members-expiring': ExpiringMemberships,
  revenue: RevenueOverview,
  'members-manage': MemberManagement,
  plans: MembershipPlans,
  payments: PaymentManagement,
  qr: QrRegistration,
  reports: Reports,
};

function Shell() {
  const [page, setPage] = useState('overview');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [modal, setModal] = useState({ type: null, memberId: null });

  const navigate = useCallback((next) => {
    setPage(next);
    setSidebarOpen(false);
    window.scrollTo(0, 0);
  }, []);

  const openAdd = useCallback(() => setModal({ type: 'add', memberId: null }), []);
  const openEdit = useCallback((id) => setModal({ type: 'edit', memberId: id }), []);
  const openView = useCallback((id) => setModal({ type: 'view', memberId: id }), []);
  const openRenew = useCallback((id) => setModal({ type: 'renew', memberId: id }), []);
  const closeModal = useCallback(() => setModal({ type: null, memberId: null }), []);

  const ui = useMemo(
    () => ({ page, navigate, openAdd, openEdit, openView, openRenew, closeModal }),
    [page, navigate, openAdd, openEdit, openView, openRenew, closeModal]
  );

  const Page = PAGES[page] || Overview;

  return (
    <UiProvider value={ui}>
      <div className="app-shell">
        <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="main">
          <Topbar onMenu={() => setSidebarOpen(true)} />
          <main className="content" key={page}>
            <Page />
          </main>
          <footer className="app-footer">
            FITTRACK · Demo workspace on sample data — no database or payment gateway is connected.
          </footer>
        </div>
      </div>
      <MemberModals modal={modal} onClose={closeModal} onSwitch={setModal} />
      <Toaster />
    </UiProvider>
  );
}

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
