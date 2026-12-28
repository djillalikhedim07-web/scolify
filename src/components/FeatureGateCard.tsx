import React from 'react';
import { Crown, Lock } from 'lucide-react';
import type { Language, PlanType } from '../types';
import { SAAS_PLANS } from '../data/plans';
import { formatDZD } from '../i18n';

interface FeatureGateCardProps {
  titleAr: string;
  titleFr: string;
  descAr: string;
  descFr: string;
  requiredPlan: PlanType;
  lang: Language;
  onUpgradeClick: () => void;
}

export const FeatureGateCard: React.FC<FeatureGateCardProps> = ({
  titleAr,
  titleFr,
  descAr,
  descFr,
  requiredPlan,
  lang,
  onUpgradeClick,
}) => {
  const plan = SAAS_PLANS[requiredPlan];

  return (
    <div className="rounded-3xl card-surface p-8 sm:p-12 text-center space-y-5 animate-slide-up">
      <div className="mx-auto w-16 h-16 rounded-2xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
        <Lock className="w-8 h-8" />
      </div>
      <div className="space-y-2 max-w-lg mx-auto">
        <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A] text-xs font-extrabold">
          <Crown className="w-3.5 h-3.5 text-[#F59E0B]" />
          <span>
            {lang === 'ar' ? `متاح ضمن ${plan.nameAr}` : `Inclus dans ${plan.nameFr}`}
            {' · '}
            {formatDZD(plan.priceDZD, lang)}/{lang === 'ar' ? 'شهر' : 'mois'}
          </span>
        </span>
        <h3 className="text-xl sm:text-2xl font-extrabold text-slate-900">
          {lang === 'ar' ? titleAr : titleFr}
        </h3>
        <p className="text-sm text-slate-600 leading-relaxed">
          {lang === 'ar' ? descAr : descFr}
        </p>
      </div>
      <button
        type="button"
        onClick={onUpgradeClick}
        className="inline-flex items-center justify-center gap-2 h-11 px-6 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors shadow-sm"
      >
        <Crown className="w-4 h-4 text-amber-300" />
        <span>
          {lang === 'ar' ? 'عرض الباقات والترقية الآن' : 'Voir les forfaits & mettre à niveau'}
        </span>
      </button>
    </div>
  );
};
