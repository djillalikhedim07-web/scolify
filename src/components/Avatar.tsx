import React, { useState } from 'react';

interface AvatarProps {
  name: string;
  src?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  tone?: 'navy' | 'teal' | 'amber' | 'slate';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AvatarProps['size']>, string> = {
  sm: 'w-9 h-9 text-xs',
  md: 'w-11 h-11 text-sm',
  lg: 'w-14 h-14 text-base',
  xl: 'w-16 h-16 text-lg',
};

const TONE_CLASSES: Record<NonNullable<AvatarProps['tone']>, string> = {
  navy: 'bg-[#1E3A8A]/10 text-[#1E3A8A]',
  teal: 'bg-[#0D9488]/12 text-[#0F766E]',
  amber: 'bg-[#F59E0B]/15 text-[#B45309]',
  slate: 'bg-slate-200/80 text-slate-700',
};

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'S';
  if (parts.length === 1) return parts[0].slice(0, 1);
  return `${parts[0].slice(0, 1)}${parts[1].slice(0, 1)}`;
}

export const Avatar: React.FC<AvatarProps> = ({
  name,
  src,
  size = 'md',
  tone = 'teal',
  className = '',
}) => {
  const [failed, setFailed] = useState(false);

  if (src && !failed) {
    return (
      <img
        src={src}
        alt={name}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className={`${SIZE_CLASSES[size]} rounded-full object-cover shrink-0 bg-slate-100 ring-1 ring-slate-200/80 ${className}`}
      />
    );
  }

  return (
    <div
      aria-label={name}
      className={`${SIZE_CLASSES[size]} ${TONE_CLASSES[tone]} rounded-full shrink-0 flex items-center justify-center font-bold select-none ${className}`}
    >
      {getInitials(name)}
    </div>
  );
};
