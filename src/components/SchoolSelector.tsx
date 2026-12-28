import React from 'react';
import { ChevronDown } from 'lucide-react';
import type { Language, School } from '../types';
import { TRANSLATIONS } from '../i18n';
import { SchoolBadge } from './SchoolBadge';

interface SchoolSelectorProps {
  schools: School[];
  activeSchoolId: string;
  onChangeSchool: (schoolId: string) => void;
  lang: Language;
  className?: string;
  variant?: 'default' | 'glass';
}

export const SchoolSelector: React.FC<SchoolSelectorProps> = ({
  schools,
  activeSchoolId,
  onChangeSchool,
  lang,
  className = '',
  variant = 'default',
}) => {
  const activeSchool = schools.find((s) => s.id === activeSchoolId) ?? schools[0];
  if (!activeSchool) return null;

  const isGlass = variant === 'glass';

  return (
    <div
      className={`relative inline-flex items-center gap-2.5 rounded-2xl ps-2 pe-9 py-1.5 transition-colors max-w-full ${
        isGlass
          ? 'keep-light bg-white/95 backdrop-blur-md border border-white/40 shadow-md shadow-slate-950/15 hover:bg-white'
          : 'bg-white border border-slate-300/70 shadow-xs hover:border-[#0D9488]/60'
      } ${className}`}
    >
      <SchoolBadge school={activeSchool} size="sm" />
      <div className="min-w-0 flex-1">
        <p className={`text-[10px] font-bold leading-tight ${isGlass ? 'text-[#0F766E]' : 'text-[#0D9488]'}`}>
          {TRANSLATIONS[lang].currentSchoolLabel}
        </p>
        <select
          aria-label={TRANSLATIONS[lang].currentSchoolLabel}
          value={activeSchool.id}
          onChange={(e) => onChangeSchool(e.target.value)}
          className={`appearance-none bg-transparent text-xs sm:text-sm font-extrabold outline-none cursor-pointer pe-2 max-w-[210px] sm:max-w-[260px] truncate w-full ${
            isGlass ? 'text-slate-900' : 'text-slate-900'
          }`}
        >
          {schools.map((sch) => (
            <option key={sch.id} value={sch.id} className="text-slate-900 bg-white">
              {lang === 'ar' ? sch.nameAr : sch.nameFr}
            </option>
          ))}
        </select>
      </div>
      <ChevronDown className="w-4 h-4 text-slate-400 pointer-events-none absolute end-3 top-1/2 -translate-y-1/2" />
    </div>
  );
};
