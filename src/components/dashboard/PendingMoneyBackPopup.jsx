import { useMemo } from 'react';
import { BellRing, CheckCircle2, MessageCircle, WalletCards } from 'lucide-react';
import { useExpense } from '../../context/ExpenseContext';
import { formatINR, formatFriendlyDate } from '../../utils/formatters';
import { buildWhatsAppReminderUrl } from '../../utils/udhaar';

export function PendingMoneyBackPopup() {
  const { receivables, markReceivablePaid, upiId } = useExpense();

  const pending = useMemo(
    () => receivables.filter((item) => item.status === 'pending'),
    [receivables]
  );

  if (pending.length === 0) return null;

  const totalPending = pending.reduce((sum, item) => sum + (Number(item.amount) || 0), 0);

  return (
    <div
      role="region"
      aria-label="Pending money to take back"
      className="sticky top-14 sm:top-20 z-20 w-full mx-auto max-w-screen-2xl px-3 sm:px-6 lg:px-8 pt-3"
    >
      <div className="rounded-2xl border border-amber-300/90 bg-gradient-to-r from-amber-50 via-orange-50/80 to-amber-50 p-3.5 sm:p-4 shadow-lg shadow-amber-500/10 dark:border-amber-700/70 dark:from-amber-950/90 dark:via-slate-900 dark:to-amber-950/80 backdrop-blur-md">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-amber-200/80 dark:border-amber-800/50">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-amber-500 text-white shadow-sm">
              <BellRing className="h-4 w-4 animate-pulse" />
            </div>
            <div>
              <h3 className="text-xs sm:text-sm font-extrabold text-amber-950 dark:text-amber-100 flex items-center gap-2">
                <span>Money to Take Back</span>
                <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-bold text-amber-800 dark:text-amber-200">
                  {pending.length} pending
                </span>
              </h3>
              <p className="text-[11px] text-amber-800/80 dark:text-amber-300/80">
                Total to collect: <strong className="font-extrabold">{formatINR(totalPending)}</strong>
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-1.5 text-[11px] font-semibold text-amber-700 dark:text-amber-300">
            <WalletCards className="h-3.5 w-3.5" />
            <span>Stays here until you get your money back</span>
          </div>
        </div>

        <div className="mt-2.5 space-y-2 max-h-48 overflow-y-auto pr-0.5">
          {pending.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white/90 px-3 py-2 border border-amber-200/70 dark:bg-slate-900/80 dark:border-amber-800/40"
            >
              <div className="min-w-0 flex-1">
                <p className="text-xs sm:text-sm font-bold text-slate-900 dark:text-white truncate">
                  {item.name}{' '}
                  <span className="font-normal text-slate-500 dark:text-slate-400">owes you</span>{' '}
                  <span className="text-amber-700 dark:text-amber-400">{formatINR(item.amount)}</span>
                </p>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                  {item.description || 'Shared expense'} · {formatFriendlyDate(item.date)}
                </p>
              </div>

              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={buildWhatsAppReminderUrl(item, upiId)}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[11px] font-bold text-emerald-700 hover:bg-emerald-100 dark:border-emerald-900 dark:bg-emerald-950/60 dark:text-emerald-300 transition"
                  title="Send WhatsApp reminder"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span className="hidden sm:inline">Remind</span>
                </a>
                <button
                  type="button"
                  onClick={() => markReceivablePaid(item.id)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3 py-1.5 text-[11px] font-bold text-white shadow-sm active:scale-95 transition"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Got Money Back</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
