import React from 'react';
import type { School, UserRole } from '../types';

interface AmbientRoleBackgroundProps {
  role: UserRole;
  schoolId?: string;
  schoolAccent?: School['accentColor'];
}

type SchoolThemeVariant = 'sapphire-teal' | 'emerald-gold' | 'indigo-sky';

function resolveSchoolTheme(
  schoolId?: string,
  schoolAccent?: School['accentColor']
): SchoolThemeVariant {
  if (schoolId === 'sch-baraem') return 'sapphire-teal';
  if (schoolId === 'sch-najah') return 'emerald-gold';
  if (schoolId === 'sch-amel') return 'indigo-sky';
  if (schoolAccent === 'navy') return 'emerald-gold';
  if (schoolAccent === 'amber') return 'indigo-sky';
  return 'sapphire-teal';
}

/**
 * Pure CSS GPU-accelerated animated mesh/aurora background that smoothly
 * crossfades between the 4 Scolify user role themes AND per-school identity
 * palettes inside the School Admin Dashboard.
 */
export const AmbientRoleBackground: React.FC<AmbientRoleBackgroundProps> = ({
  role,
  schoolId,
  schoolAccent,
}) => {
  const schoolTheme = resolveSchoolTheme(schoolId, schoolAccent);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 pointer-events-none overflow-hidden no-print select-none"
    >
      {/* ROLE 1: Super Admin — Executive Indigo & Royal Blue Aurora + Futuristic SaaS Dot Grid */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
          role === 'superadmin' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#EEF2FF] via-[#E8EEFF] to-[#E2E8F0] dark:from-[#0B1120] dark:via-[#111936] dark:to-[#0F172A]" />
        <div className="absolute -inset-12 role-dot-grid animate-grid-drift opacity-55 dark:opacity-35" />
        <div className="absolute -top-28 -start-24 w-[34rem] h-[34rem] rounded-full bg-[#1E3A8A]/22 dark:bg-[#1E3A8A]/42 blur-[90px] animate-orb-a" />
        <div className="absolute top-[18%] -end-28 w-[32rem] h-[32rem] rounded-full bg-[#4338CA]/20 dark:bg-[#4338CA]/38 blur-[95px] animate-orb-b" />
        <div className="absolute -bottom-32 start-[28%] w-[36rem] h-[30rem] rounded-full bg-[#3B82F6]/16 dark:bg-[#2563EB]/24 blur-[100px] animate-orb-c" />
      </div>

      {/* ROLE 2: School Admin — Dynamic Per-School Identity Aurora Themes */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
          role === 'admin' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        {/* School Theme A (Baraem / Teal): Sapphire Navy & Vibrant Teal */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            schoolTheme === 'sapphire-teal' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#F1F5F9] via-[#EFF6FF] to-[#E6F7F5] dark:from-[#0C1524] dark:via-[#0F1C30] dark:to-[#0B1D24]" />
          <div className="absolute -top-40 -start-1/4 w-[130%] h-[34rem] rounded-[48%] bg-gradient-to-r from-[#1E3A8A]/18 via-[#0D9488]/18 to-[#1E3A8A]/12 dark:from-[#1E3A8A]/36 dark:via-[#0D9488]/28 dark:to-[#172554]/30 blur-[85px] animate-wave-a" />
          <div className="absolute -bottom-44 -end-1/4 w-[130%] h-[32rem] rounded-[46%] bg-gradient-to-l from-[#0D9488]/22 via-[#0284C7]/12 to-[#1E3A8A]/14 dark:from-[#0D9488]/30 dark:via-[#0E7490]/22 dark:to-[#1E3A8A]/28 blur-[90px] animate-wave-b" />
          <div className="absolute top-[38%] start-[12%] w-[26rem] h-[26rem] rounded-full bg-[#14B8A6]/14 dark:bg-[#0D9488]/18 blur-[80px] animate-orb-c" />
        </div>

        {/* School Theme B (Najah / Navy): Royal Emerald & Warm Gold */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            schoolTheme === 'emerald-gold' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#ECFDF5] via-[#F0FDF4] to-[#FFFBEB] dark:from-[#061C16] dark:via-[#0B231B] dark:to-[#1A160B]" />
          <div className="absolute -top-36 -start-1/4 w-[130%] h-[34rem] rounded-[48%] bg-gradient-to-r from-[#059669]/20 via-[#10B981]/14 to-[#D97706]/16 dark:from-[#047857]/38 dark:via-[#059669]/26 dark:to-[#B45309]/24 blur-[88px] animate-wave-a" />
          <div className="absolute -bottom-44 -end-1/4 w-[130%] h-[32rem] rounded-[46%] bg-gradient-to-l from-[#F59E0B]/20 via-[#047857]/16 to-[#0D9488]/14 dark:from-[#D97706]/28 dark:via-[#065F46]/32 dark:to-[#0F766E]/22 blur-[92px] animate-wave-b" />
          <div className="absolute top-[34%] end-[14%] w-[26rem] h-[26rem] rounded-full bg-[#FBBF24]/18 dark:bg-[#D97706]/18 blur-[82px] animate-orb-c" />
        </div>

        {/* School Theme C (Amel / Amber): Deep Indigo & Crisp Sky */}
        <div
          className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
            schoolTheme === 'indigo-sky' ? 'opacity-100' : 'opacity-0'
          }`}
        >
          <div className="absolute inset-0 bg-gradient-to-br from-[#EEF2FF] via-[#F0F9FF] to-[#E0F2FE] dark:from-[#0C1026] dark:via-[#0B172B] dark:to-[#0A1F33]" />
          <div className="absolute -top-36 -start-1/4 w-[130%] h-[34rem] rounded-[48%] bg-gradient-to-r from-[#4338CA]/18 via-[#0284C7]/16 to-[#6366F1]/14 dark:from-[#3730A3]/38 dark:via-[#0369A1]/28 dark:to-[#4F46E5]/26 blur-[88px] animate-wave-a" />
          <div className="absolute -bottom-44 -end-1/4 w-[130%] h-[32rem] rounded-[46%] bg-gradient-to-l from-[#0EA5E9]/22 via-[#312E81]/14 to-[#38BDF8]/16 dark:from-[#0284C7]/30 dark:via-[#312E81]/34 dark:to-[#0EA5E9]/22 blur-[90px] animate-wave-b" />
          <div className="absolute top-[36%] start-[20%] w-[26rem] h-[26rem] rounded-full bg-[#38BDF8]/18 dark:bg-[#0284C7]/20 blur-[84px] animate-orb-c" />
        </div>
      </div>

      {/* ROLE 3: Educator / Teacher — Fresh Mint-Teal & Soft Emerald + Floating Educational Shapes */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
          role === 'teacher' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#ECFDF5] via-[#F0FDFA] to-[#E0F2FE] dark:from-[#071A19] dark:via-[#0A2220] dark:to-[#0B1922]" />
        <div className="absolute -top-24 start-[8%] w-[30rem] h-[30rem] rounded-full bg-[#0D9488]/22 dark:bg-[#0D9488]/34 blur-[88px] animate-orb-a" />
        <div className="absolute top-[30%] -end-20 w-[30rem] h-[30rem] rounded-full bg-[#10B981]/20 dark:bg-[#10B981]/28 blur-[92px] animate-orb-b" />
        <div className="absolute -bottom-28 start-[30%] w-[28rem] h-[28rem] rounded-full bg-[#2DD4BF]/18 dark:bg-[#14B8A6]/22 blur-[85px] animate-orb-c" />
        <div className="absolute top-[14%] start-[9%] w-12 h-12 rounded-full border-2 border-[#0D9488]/28 bg-[#10B981]/10 dark:border-teal-300/25 dark:bg-teal-400/10 animate-float-a" />
        <div className="absolute top-[22%] end-[12%] w-10 h-10 rounded-xl border border-[#10B981]/30 bg-white/35 dark:bg-emerald-300/10 dark:border-emerald-300/20 animate-float-b" />
        <div className="absolute bottom-[20%] start-[18%] w-14 h-14 rounded-2xl border border-[#0D9488]/22 bg-[#2DD4BF]/12 dark:bg-teal-300/8 dark:border-teal-300/18 animate-float-c" />
        <div className="absolute bottom-[28%] end-[16%] w-8 h-8 rounded-full bg-[#F59E0B]/22 dark:bg-[#F59E0B]/25 animate-float-a" />
        <div className="absolute top-[52%] start-[4%] w-7 h-7 rounded-lg bg-[#0D9488]/18 dark:bg-teal-400/16 rotate-12 animate-float-b" />
        <svg viewBox="0 0 24 24" className="absolute top-[18%] start-[46%] w-7 h-7 text-[#0D9488]/28 dark:text-teal-300/26 fill-current animate-float-c">
          <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z" />
        </svg>
        <svg viewBox="0 0 24 24" className="absolute bottom-[16%] end-[36%] w-6 h-6 text-[#F59E0B]/30 dark:text-amber-300/24 fill-current animate-float-b">
          <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z" />
        </svg>
        <svg viewBox="0 0 24 24" className="absolute top-[60%] end-[6%] w-5 h-5 text-[#10B981]/32 dark:text-emerald-300/26 fill-current animate-float-a">
          <path d="M12 1l2.4 8.6L23 12l-8.6 2.4L12 23l-2.4-8.6L1 12l8.6-2.4z" />
        </svg>
      </div>

      {/* ROLE 4: Parent View — Warm Pastel Amber, Soft Sky Blue & Peach Glowing Bokeh */}
      <div
        className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
          role === 'parent' ? 'opacity-100' : 'opacity-0'
        }`}
      >
        <div className="absolute inset-0 bg-gradient-to-br from-[#FFFBEB] via-[#FEF3C7]/65 to-[#E0F2FE] dark:from-[#1B1610] dark:via-[#141926] dark:to-[#0D1A2B]" />
        <div className="absolute -top-28 -start-20 w-[34rem] h-[34rem] rounded-full bg-[#F59E0B]/20 dark:bg-[#F59E0B]/22 blur-[95px] animate-orb-a" />
        <div className="absolute top-[22%] -end-24 w-[32rem] h-[32rem] rounded-full bg-[#38BDF8]/22 dark:bg-[#38BDF8]/24 blur-[95px] animate-orb-b" />
        <div className="absolute -bottom-32 start-[22%] w-[34rem] h-[30rem] rounded-full bg-[#FDBA74]/26 dark:bg-[#EA580C]/16 blur-[100px] animate-orb-c" />
        <div className="absolute top-[16%] start-[12%] w-24 h-24 rounded-full bg-[#FEF3C7]/75 dark:bg-amber-300/12 blur-[18px] animate-bokeh-a" />
        <div className="absolute top-[30%] end-[18%] w-20 h-20 rounded-full bg-[#38BDF8]/28 dark:bg-sky-300/14 blur-[16px] animate-bokeh-b" />
        <div className="absolute bottom-[22%] start-[26%] w-28 h-28 rounded-full bg-[#FDBA74]/35 dark:bg-orange-300/12 blur-[22px] animate-bokeh-c" />
        <div className="absolute bottom-[14%] end-[10%] w-20 h-20 rounded-full bg-[#F59E0B]/22 dark:bg-amber-400/14 blur-[16px] animate-bokeh-a" />
        <div className="absolute top-[58%] start-[6%] w-16 h-16 rounded-full bg-[#7DD3FC]/35 dark:bg-sky-400/14 blur-[14px] animate-bokeh-b" />
      </div>
    </div>
  );
};
