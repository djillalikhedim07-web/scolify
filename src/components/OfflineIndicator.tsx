import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import type { Language } from '../types';
import { TRANSLATIONS } from '../i18n';

interface OfflineIndicatorProps {
  lang: Language;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ lang }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-20 md:bottom-5 start-4 z-50 flex items-center gap-2 rounded-lg bg-[#F59E0B] px-3.5 py-2 text-xs font-semibold text-slate-950 shadow-lg no-print">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>{TRANSLATIONS[lang].offlineNotice}</span>
    </div>
  );
};
