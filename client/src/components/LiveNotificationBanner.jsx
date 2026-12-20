import { BellRing, X } from 'lucide-react';
import { useNotifications } from '../context/NotificationContext';

export default function LiveNotificationBanner() {
  const { liveAlert, dismissLiveAlert } = useNotifications();

  if (!liveAlert) return null;

  return (
    <div className="fixed top-20 right-4 left-4 sm:left-auto sm:w-96 z-[80] bg-[#141414] text-[#FAF8F5] border border-[#B8925A] shadow-2xl p-4 space-y-2">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-[#E5C999] text-xs uppercase tracking-[0.16em] font-semibold">
          <BellRing className="w-4 h-4 animate-bounce" />
          <span>{liveAlert.title}</span>
        </div>
        <button
          onClick={dismissLiveAlert}
          className="text-white/60 hover:text-white"
          aria-label="Dismiss notification"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <p className="text-xs sm:text-sm text-white/90 leading-relaxed">{liveAlert.message}</p>
    </div>
  );
}
