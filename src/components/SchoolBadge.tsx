import React from 'react';
import type { School } from '../types';

interface SchoolBadgeProps {
  school: Pick<School, 'code' | 'accentColor'>;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  sm: 'w-7 h-7 text-[10px] rounded-lg',
  md: 'w-9 h-9 text-xs rounded-xl',
  lg: 'w-11 h-11 text-sm rounded-xl',
};

const COLOR_MAP: Record<School['accentColor'], string> = {
  navy: 'bg-[#1E3A8A] text-white',
  teal: 'bg-[#0D9488] text-white',
  amber: 'bg-[#F59E0B] text-slate-950',
  slate: 'bg-slate-700 text-white',
};

export const SchoolBadge: React.FC<SchoolBadgeProps> = ({
  school,
  size = 'md',
  className = '',
}) => {
  return (
    <span
      dir="ltr"
      aria-hidden="true"
      className={`${SIZE_MAP[size]} ${COLOR_MAP[school.accentColor]} inline-flex items-center justify-center font-extrabold tracking-tight shrink-0 select-none shadow-2xs ${className}`}
    >
      {school.code.slice(0, 2).toUpperCase()}
    </span>
  );
};
