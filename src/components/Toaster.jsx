import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useApp } from '../store/AppStore.jsx';

const ICONS = { success: CheckCircle2, info: Info, error: AlertTriangle };

export default function Toaster() {
  const { toasts, dismissToast } = useApp();
  if (!toasts.length) return null;
  return (
    <div className="toast-stack" role="status" aria-live="polite">
      {toasts.map((t) => {
        const Icon = ICONS[t.tone] || CheckCircle2;
        return (
          <div key={t.id} className={`toast toast-${t.tone}`}>
            <Icon size={17} />
            <span>{t.message}</span>
            <button onClick={() => dismissToast(t.id)} aria-label="Dismiss notification">
              <X size={14} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
