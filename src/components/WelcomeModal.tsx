import React, { useEffect, useState } from 'react';
import { ArrowLeft, ArrowRight, Sparkles } from 'lucide-react';
import type { AuthSession, Language, School } from '../types';
import { BrandMark } from './BrandMark';
import { SchoolBadge } from './SchoolBadge';

interface WelcomeModalProps {
  session: AuthSession | null;
  school?: School;
  lang: Language;
  onDismiss: () => void;
}

const ROLE_LABELS: Record<AuthSession['role'], { ar: string; fr: string; badgeCls: string }> = {
  superadmin: {
    ar: 'مالك المنصة — Super Admin',
    fr: 'Super Administrateur',
    badgeCls: 'bg-indigo-100 text-indigo-800 border-indigo-200',
  },
  admin: {
    ar: 'مدير(ة) المؤسسة',
    fr: "Directeur / Directrice",
    badgeCls: 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20',
  },
  teacher: {
    ar: 'المربية / الأستاذ(ة)',
    fr: 'Éducatrice / Enseignant(e)',
    badgeCls: 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/25',
  },
  parent: {
    ar: 'ولي الأمر',
    fr: 'Parent d’élève',
    badgeCls: 'bg-amber-100 text-amber-900 border-amber-200',
  },
};

export const WelcomeModal: React.FC<WelcomeModalProps> = ({
  session,
  school,
  lang,
  onDismiss,
}) => {
  const [progress, setProgress] = useState(100);

  useEffect(() => {
    if (!session) return;
    setProgress(100);
    const duration = 4500;
    const start = Date.now();
    const interval = window.setInterval(() => {
      const elapsed = Date.now() - start;
      const pct = Math.max(0, 100 - (elapsed / duration) * 100);
      setProgress(pct);
      if (elapsed >= duration) {
        window.clearInterval(interval);
        onDismiss();
      }
    }, 50);
    return () => window.clearInterval(interval);
  }, [session, onDismiss]);

  if (!session) return null;

  const roleMeta = ROLE_LABELS[session.role];
  const displayName = lang === 'ar' ? session.displayNameAr : session.displayNameFr;
  const schoolName = school ? (lang === 'ar' ? school.nameAr : school.nameFr) : 'Scolify Algeria';
  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 backdrop-blur-md p-4 animate-fade-in no-print"
      onClick={onDismiss}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="relative w-full max-w-lg overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-white/60 dark:border-slate-700 shadow-2xl p-7 sm:p-9 text-center space-y-5 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Decorative ambient glow orbs */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-20 -end-20 w-52 h-52 rounded-full bg-[#0D9488]/18 blur-3xl animate-pulse"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-20 -start-20 w-52 h-52 rounded-full bg-[#1E3A8A]/18 blur-3xl animate-pulse"
        />

        {/* Animated logo emblem */}
        <div className="relative z-10 flex justify-center">
          <div className="relative">
            <span className="absolute inset-0 rounded-3xl bg-gradient-to-tr from-[#1E3A8A]/25 to-[#0D9488]/25 blur-xl animate-pulse" />
            <div className="relative w-20 h-20 rounded-3xl bg-white dark:bg-slate-800 border border-slate-200/80 dark:border-slate-700 shadow-lg flex items-center justify-center">
              <span className="dark:hidden flex items-center justify-center">
                <BrandMark variant="icon" theme="light" className="w-14 h-14" />
              </span>
              <span className="hidden dark:flex items-center justify-center">
                <BrandMark variant="icon" theme="dark" className="w-14 h-14" />
              </span>
            </div>
            <span className="absolute -top-1.5 -end-1.5 w-7 h-7 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shadow-md animate-bounce">
              <Sparkles className="w-3.5 h-3.5" />
            </span>
          </div>
        </div>

        {/* Personalized greeting */}
        <div className="relative z-10 space-y-2.5">
          <span
            className={`inline-flex items-center px-3 py-1 rounded-full text-[11px] font-extrabold border ${roleMeta.badgeCls}`}
          >
            {lang === 'ar' ? roleMeta.ar : roleMeta.fr}
          </span>

          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white leading-snug">
            {lang === 'ar' ? (
              <>
                مرحباً بك مجدداً في منظومة{' '}
                <span
                  dir="ltr"
                  className="inline-block bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] dark:from-sky-300 dark:to-teal-300 bg-clip-text text-transparent"
                >
                  Scolify
                </span>
                ،
                <span className="block text-[#0D9488] dark:text-teal-300 mt-1">
                  {displayName}
                </span>
              </>
            ) : (
              <>
                Bienvenue sur{' '}
                <span className="bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] dark:from-sky-300 dark:to-teal-300 bg-clip-text text-transparent">
                  Scolify
                </span>
                ,
                <span className="block text-[#0D9488] dark:text-teal-300 mt-1">
                  {displayName}
                </span>
              </>
            )}
          </h2>

          {school && (
            <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800/80 border border-slate-200/80 dark:border-slate-700 text-xs font-bold text-slate-700 dark:text-slate-200 mt-1">
              <SchoolBadge school={school} size="sm" />
              <span>{schoolName}</span>
            </div>
          )}
        </div>

        {/* Continue button */}
        <div className="relative z-10 pt-2">
          <button
            type="button"
            onClick={onDismiss}
            className="w-full h-12 rounded-2xl bg-gradient-to-l from-[#1E3A8A] to-[#0D9488] text-white text-sm font-extrabold hover:opacity-95 transition-opacity inline-flex items-center justify-center gap-2 shadow-lg shadow-[#0D9488]/25"
          >
            <span>{lang === 'ar' ? 'ابدأ العمل' : 'Continuer'}</span>
            <ArrowIcon className="w-4 h-4" />
          </button>
        </div>

        {/* Auto-dismiss progress bar */}
        <div className="absolute bottom-0 inset-x-0 h-1 bg-slate-100 dark:bg-slate-800">
          <div
            className="h-full bg-gradient-to-r from-[#1E3A8A] via-[#0D9488] to-[#F59E0B] transition-all duration-75 ease-linear"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>
    </div>
  );
};
