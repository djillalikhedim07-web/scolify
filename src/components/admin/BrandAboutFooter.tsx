import React from 'react';
import type { Language } from '../../types';
import { BrandMark } from '../BrandMark';

interface BrandAboutFooterProps {
  lang: Language;
}

export const BrandAboutFooter: React.FC<BrandAboutFooterProps> = ({ lang }) => {
  const badges =
    lang === 'ar'
      ? [
          '🔒 حماية وأمان البيانات',
          '🇩🇿 مصممة للسوق الجزائري',
          '⚡ تسيير سحابي متكامل',
        ]
      : [
          '🔒 Données sécurisées',
          "🇩🇿 Conçu pour l'Algérie",
          '⚡ Gestion cloud intégrée',
        ];

  return (
    <section
      aria-label={lang === 'ar' ? 'عن منصة Scolify' : 'À propos de Scolify'}
      className="mt-8 rounded-3xl p-[1.5px] bg-gradient-to-l from-[#1E3A8A]/35 via-[#0D9488]/30 to-[#F59E0B]/35 shadow-lg shadow-[#1E3A8A]/[0.06] dark:shadow-black/30 no-print"
    >
      <div className="relative overflow-hidden rounded-[calc(1.5rem-1.5px)] bg-white/90 dark:bg-slate-900/90 backdrop-blur-md border-s-4 border-[#F59E0B] px-5 py-6 sm:px-7 sm:py-6">
        {/* Soft ambient brand glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -end-10 w-44 h-44 rounded-full bg-[#0D9488]/8 dark:bg-[#0D9488]/15 blur-2xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-14 -start-10 w-44 h-44 rounded-full bg-[#1E3A8A]/7 dark:bg-[#1E3A8A]/20 blur-2xl"
        />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center gap-5">
          {/* Transparent Scolify Logo Icon */}
          <div className="shrink-0 flex items-center justify-center w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-slate-50/90 dark:bg-slate-900/70 border border-slate-200/70 dark:border-slate-700/70 shadow-xs">
            <span className="dark:hidden flex items-center justify-center">
              <BrandMark variant="icon" theme="light" className="w-11 h-11 sm:w-12 sm:h-12" />
            </span>
            <span className="hidden dark:flex items-center justify-center">
              <BrandMark variant="icon" theme="dark" className="w-11 h-11 sm:w-12 sm:h-12" />
            </span>
          </div>

          {/* Brand Description + Trust Badges */}
          <div className="flex-1 min-w-0 space-y-4">
            {lang === 'ar' ? (
              <p
                dir="rtl"
                className="font-cairo text-[15px] sm:text-[16px] font-semibold leading-[1.8] text-slate-800 dark:text-slate-100"
              >
                <span
                  dir="ltr"
                  className="inline-block font-extrabold bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] dark:from-sky-300 dark:to-teal-300 bg-clip-text text-transparent me-1.5"
                >
                  Scolify
                </span>
                هي المنصة الرقمية المتكاملة لتسيير رياض الأطفال والمدارس الخاصة في الجزائر.
                نسهّل عليك الإدارة اليومية، متابعة التلاميذ، التسيير المالي، والتواصل الفوري
                والآمن مع أولياء الأمور عبر واجهة عصرية وبسيطة.
              </p>
            ) : (
              <p
                dir="ltr"
                className="text-[14px] sm:text-[15px] font-medium leading-[1.75] text-slate-700 dark:text-slate-200"
              >
                <span className="font-extrabold bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] dark:from-sky-300 dark:to-teal-300 bg-clip-text text-transparent me-1">
                  Scolify
                </span>
                est la plateforme numérique intégrée pour la gestion des crèches, jardins
                d&apos;enfants et écoles privées en Algérie. Nous simplifions le pilotage
                quotidien, le suivi des élèves, la gestion financière et la communication
                instantanée et sécurisée avec les parents.
              </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-slate-200/70 dark:border-slate-700/60">
              <div className="flex flex-wrap items-center gap-2 pt-2">
                {badges.map((badge) => (
                  <span
                    key={badge}
                    className="inline-flex items-center px-3 py-1 rounded-full text-xs font-bold bg-slate-100/90 dark:bg-slate-900/70 text-slate-700 dark:text-slate-200 border border-slate-200/80 dark:border-slate-700/80"
                  >
                    {badge}
                  </span>
                ))}
              </div>

              <span
                dir="ltr"
                className="text-xs font-bold text-slate-500 dark:text-slate-400 pt-2 whitespace-nowrap tabular-nums"
              >
                © 2026 Scolify Algeria
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
