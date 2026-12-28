import React from 'react';
import { Share, PlusSquare, X } from 'lucide-react';
import type { Language } from '../types';
import { TRANSLATIONS } from '../i18n';
import { BrandMark } from './BrandMark';

interface PWAInstallModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
}

export const PWAInstallModal: React.FC<PWAInstallModalProps> = ({ open, onClose, lang }) => {
  if (!open) return null;
  const t = TRANSLATIONS[lang];

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <BrandMark className="w-10 h-10 shrink-0" />
            <h3 className="text-base font-bold text-slate-900 leading-snug">{t.installIosTitle}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 transition-colors"
            aria-label={t.close}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="mt-5 space-y-4 text-sm text-slate-700">
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A]">
              <Share className="w-4 h-4" />
            </span>
            <p className="leading-relaxed">{t.installIosStep1}</p>
          </div>
          <div className="flex items-start gap-3">
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#0D9488]/10 text-[#0D9488]">
              <PlusSquare className="w-4 h-4" />
            </span>
            <p className="leading-relaxed">{t.installIosStep2}</p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="mt-6 w-full h-11 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172B69] transition-colors"
        >
          {t.close}
        </button>
      </div>
    </div>
  );
};
