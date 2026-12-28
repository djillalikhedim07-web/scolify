import React, { useState } from 'react';
import {
  Building2,
  ClipboardCheck,
  Download,
  Globe,
  HeartHandshake,
  LogOut,
  Moon,
  ShieldCheck,
  Sun,
} from 'lucide-react';
import type { Language, UserRole } from '../types';
import { TRANSLATIONS, tr } from '../i18n';
import { BrandMark } from './BrandMark';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { PWAInstallModal } from './PWAInstallModal';

interface TopBarProps {
  role: UserRole;
  onRoleChange: (role: UserRole) => void;
  lang: Language;
  onToggleLang: () => void;
  onChangeLang?: (lang: Language) => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onLogout?: () => void;
  userName?: string;
}

export const TopBar: React.FC<TopBarProps> = ({
  role,
  onRoleChange,
  lang,
  onToggleLang,
  onChangeLang,
  darkMode,
  onToggleDarkMode,
  onLogout,
  userName,
}) => {
  const t = TRANSLATIONS[lang];
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const roles: { id: UserRole; label: string; icon: React.ReactNode }[] = [
    { id: 'superadmin', label: t.roles.superadmin, icon: <ShieldCheck className="w-4 h-4 shrink-0" /> },
    { id: 'admin', label: t.roles.admin, icon: <Building2 className="w-4 h-4 shrink-0" /> },
    { id: 'teacher', label: t.roles.teacher, icon: <ClipboardCheck className="w-4 h-4 shrink-0" /> },
    { id: 'parent', label: t.roles.parent, icon: <HeartHandshake className="w-4 h-4 shrink-0" /> },
  ];

  const handleInstallClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  const activeRoleClass: Record<UserRole, string> = {
    superadmin: 'bg-gradient-to-r from-[#1E3A8A] to-[#4338CA] text-white shadow-sm shadow-indigo-900/25',
    admin: 'bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] text-white shadow-sm shadow-teal-900/20',
    teacher: 'bg-gradient-to-r from-[#0D9488] to-[#10B981] text-white shadow-sm shadow-emerald-900/20',
    parent: 'bg-gradient-to-r from-[#F59E0B] to-[#D97706] text-slate-950 shadow-sm shadow-amber-900/20',
  };

  return (
    <>
      <header className="sticky top-0 z-40 h-14 md:h-16 bg-white/85 backdrop-blur-md border-b border-indigo-200/60 dark:border-slate-700/60 shadow-[0_1px_8px_rgba(30,58,138,0.06)] no-print transition-colors">
        <div className="max-w-[1440px] mx-auto h-full px-4 sm:px-6 flex items-center justify-between gap-4 md:gap-6">
          {/* Transparent Scolify logo lockup (compact on mobile, crisp on desktop) */}
          <button
            type="button"
            onClick={() => onRoleChange(role)}
            className="inline-flex items-center bg-transparent p-0 border-0 shrink-0"
            aria-label={t.brand}
          >
            <BrandMark
              variant="lockup"
              theme={darkMode ? 'dark' : 'light'}
              className="w-8 h-8 md:w-9 md:h-9"
            />
          </button>

          {/* Center role switcher (desktop) */}
          <nav
            aria-label={t.roleSwitcherLabel}
            className="hidden md:flex items-center gap-1 p-1 rounded-xl bg-slate-100/85 dark:bg-slate-800/80 border border-[#E2E8F0] dark:border-slate-700/70"
          >
            {roles.map((item) => {
              const active = role === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onRoleChange(item.id)}
                  className={`flex items-center gap-1.5 px-3 lg:px-4 py-1.5 rounded-lg text-xs lg:text-sm font-bold whitespace-nowrap shrink-0 transition-all duration-200 ${
                    active
                      ? activeRoleClass[item.id]
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#1E3A8A] dark:hover:text-white hover:bg-white/80 dark:hover:bg-slate-700/70'
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Right controls */}
          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && (isInstallable || isIOS) && (
              <button
                type="button"
                onClick={handleInstallClick}
                className="flex items-center gap-1.5 h-9 px-3 rounded-lg bg-[#0D9488] text-white text-xs sm:text-sm font-semibold hover:bg-[#0F766E] transition-colors whitespace-nowrap shrink-0 shadow-xs"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">{t.installApp}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onToggleDarkMode}
              title={
                darkMode
                  ? tr(lang, 'التبديل إلى الوضع النهاري', 'Passer en mode clair', 'Switch to Light Mode')
                  : tr(lang, 'التبديل إلى الوضع الليلي', 'Passer en mode sombre', 'Switch to Dark Mode')
              }
              aria-label={
                darkMode
                  ? tr(lang, 'الوضع النهاري', 'Mode clair', 'Light Mode')
                  : tr(lang, 'الوضع الليلي', 'Mode sombre', 'Dark Mode')
              }
              className="inline-flex items-center justify-center w-9 h-9 rounded-lg border border-slate-300/70 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-amber-300 hover:border-[#0D9488] hover:text-[#0D9488] dark:hover:text-amber-200 transition-colors shrink-0 shadow-2xs"
            >
              {darkMode ? (
                <Sun className="w-4 h-4 shrink-0" />
              ) : (
                <Moon className="w-4 h-4 shrink-0" />
              )}
            </button>

            <div
              role="group"
              aria-label={t.switchLangTitle}
              className="inline-flex items-center h-9 p-0.5 rounded-lg border border-slate-300/70 dark:border-slate-700 bg-white dark:bg-slate-800 shadow-2xs shrink-0"
            >
              <Globe className="w-3.5 h-3.5 text-[#0D9488] mx-1.5 hidden sm:block shrink-0" />
              {(['ar', 'fr', 'en'] as Language[]).map((code) => {
                const active = lang === code;
                return (
                  <button
                    key={code}
                    type="button"
                    onClick={() => (onChangeLang ? onChangeLang(code) : onToggleLang())}
                    className={`h-7.5 px-2 rounded-md text-[11px] font-extrabold uppercase transition-colors ${
                      active
                        ? 'bg-[#0D9488] text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-300 hover:text-[#0D9488]'
                    }`}
                  >
                    {code.toUpperCase()}
                  </button>
                );
              })}
            </div>

            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                title={
                  userName
                    ? `${userName} — ${tr(lang, 'تسجيل الخروج', 'Déconnexion', 'Sign Out')}`
                    : tr(lang, 'تسجيل الخروج', 'Déconnexion', 'Sign Out')
                }
                aria-label={tr(lang, 'تسجيل الخروج', 'Déconnexion', 'Sign Out')}
                className="flex items-center gap-1.5 h-9 px-3 rounded-lg border border-red-200/80 dark:border-red-900/60 bg-red-50/80 dark:bg-red-950/40 text-red-700 dark:text-red-300 hover:bg-red-600 hover:text-white hover:border-red-600 text-xs font-bold transition-colors whitespace-nowrap shrink-0 shadow-2xs"
              >
                <LogOut className="w-3.5 h-3.5 shrink-0" />
                <span className="hidden sm:inline">
                  {tr(lang, 'خروج', 'Quitter', 'Logout')}
                </span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Mobile role switcher bar (non-sticky so mobile sticky chrome stays under 15%) */}
      <div className="md:hidden bg-white/85 backdrop-blur-md border-b border-indigo-200/60 dark:border-slate-700/60 px-4 py-2.5 no-print">
        <div
          role="tablist"
          aria-label={t.roleSwitcherLabel}
          className="grid grid-cols-2 sm:grid-cols-4 gap-1 p-1 rounded-xl bg-slate-100 border border-[#E2E8F0]/80"
        >
          {roles.map((item) => {
            const active = role === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={active}
                type="button"
                onClick={() => onRoleChange(item.id)}
                className={`flex items-center justify-center gap-1.5 h-10 px-2.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all duration-200 ${
                  active
                    ? activeRoleClass[item.id]
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900'
                }`}
              >
                {item.icon}
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      <PWAInstallModal open={showIOSGuide} onClose={() => setShowIOSGuide(false)} lang={lang} />
    </>
  );
};
