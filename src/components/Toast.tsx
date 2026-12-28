import React from 'react';
import { CheckCircle2, Info, X } from 'lucide-react';

export interface ToastMessage {
  id: number;
  text: string;
  tone?: 'success' | 'info' | 'error';
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  if (!toast) return null;

  const isError = toast.tone === 'error';
  const isSuccess = !isError && toast.tone !== 'info';

  return (
    <div
      role={isError ? 'alert' : 'status'}
      aria-live="polite"
      className="fixed bottom-20 md:bottom-6 start-1/2 -translate-x-1/2 rtl:translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-md no-print"
    >
      <div
        className={`animate-toast-pop flex items-center justify-between gap-3 rounded-2xl px-4 py-3.5 text-sm font-semibold text-white shadow-xl border border-white/10 ${
          isError
            ? 'bg-rose-700 shadow-rose-900/30'
            : 'bg-[#1E3A8A] shadow-[#1E3A8A]/25'
        }`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span
            className={`w-7 h-7 rounded-full flex items-center justify-center shrink-0 ${
              isError
                ? 'bg-white text-rose-700'
                : isSuccess
                ? 'bg-[#0D9488] text-white'
                : 'bg-[#F59E0B] text-slate-950'
            }`}
          >
            {isError ? (
              <X className="w-4 h-4" />
            ) : isSuccess ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Info className="w-4 h-4" />
            )}
          </span>
          <span className="truncate">{toast.text}</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-blue-200 hover:text-white transition-colors p-1 -m-1 shrink-0"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};
