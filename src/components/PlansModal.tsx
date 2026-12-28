import React from 'react';
import { Check, Clock, Crown, Sparkles, X } from 'lucide-react';
import type { Language, PlanType, School } from '../types';
import { PLAN_ORDER, PLAN_RANK, SAAS_PLANS } from '../data/plans';
import { formatDZD } from '../i18n';

interface PlansSectionProps {
  activeSchool: School;
  lang: Language;
  onSelectPlan: (schoolId: string, plan: PlanType) => void;
  onClose?: () => void;
  isModal?: boolean;
}

export const PlansSection: React.FC<PlansSectionProps> = ({
  activeSchool,
  lang,
  onSelectPlan,
  onClose,
  isModal = false,
}) => {
  const currentRank = PLAN_RANK[activeSchool.plan];
  const pendingPlan = activeSchool.pendingPlan;

  const content = (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F766E] bg-[#0D9488]/12 px-3 py-1 rounded-full mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            <span>
              {lang === 'ar' ? 'باقات واشتراكات Scolify (دج)' : 'Forfaits & Abonnements Scolify (DZD)'}
            </span>
          </span>
          <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
            {lang === 'ar'
              ? 'اختر الباقة المناسبة لمؤسستك'
              : 'Choisissez le forfait adapté à votre école'}
          </h2>
          <p className="text-sm text-slate-600 mt-1">
            {lang === 'ar'
              ? `الباقة الحالية لـ ${activeSchool.shortNameAr}: ${SAAS_PLANS[activeSchool.plan].nameAr} — أي طلب جديد يُفعّل بعد موافقة مالك المنصة.`
              : `Forfait actuel de ${activeSchool.shortNameFr} : ${SAAS_PLANS[activeSchool.plan].nameFr} — toute demande est validée par l’administrateur Scolify.`}
          </p>
        </div>
        {isModal && onClose && (
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700 shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        )}
      </div>

      {/* Pending Super Admin Approval Banner */}
      {(activeSchool.status === 'pending_approval' || pendingPlan) && (
        <div className="rounded-2xl bg-amber-50 border-2 border-amber-300/80 p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-800 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </span>
            <div>
              <p className="text-sm font-extrabold text-amber-950">
                {lang === 'ar'
                  ? 'في انتظار موافقة الإدارة (Pending Super Admin Approval)'
                  : 'En attente d’approbation par l’administrateur Scolify'}
              </p>
              <p className="text-xs text-amber-800 mt-0.5">
                {lang === 'ar'
                  ? `الباقة المطلوبة: ${SAAS_PLANS[pendingPlan ?? activeSchool.plan].nameAr} (${formatDZD(SAAS_PLANS[pendingPlan ?? activeSchool.plan].priceDZD, lang)} / شهر) — سيتم التفعيل فور المراجعة.`
                  : `Forfait demandé : ${SAAS_PLANS[pendingPlan ?? activeSchool.plan].nameFr} (${formatDZD(SAAS_PLANS[pendingPlan ?? activeSchool.plan].priceDZD, lang)} / mois).`}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-amber-200/80 text-amber-950 text-[11px] font-extrabold">
            {lang === 'ar' ? 'قيد المراجعة' : 'En révision'}
          </span>
        </div>
      )}

      {/* 3-Tier Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 items-stretch">
        {PLAN_ORDER.map((planId) => {
          const plan = SAAS_PLANS[planId];
          const isCurrent = activeSchool.plan === planId && activeSchool.status === 'active';
          const isPendingThis =
            pendingPlan === planId ||
            (activeSchool.status === 'pending_approval' && !pendingPlan && activeSchool.plan === planId);
          const isUpgrade = PLAN_RANK[planId] > currentRank;

          return (
            <div
              key={planId}
              className={`relative rounded-3xl p-6 flex flex-col justify-between gap-5 transition-all ${
                plan.popular
                  ? 'bg-gradient-to-b from-[#1E3A8A] to-[#172554] text-white shadow-xl shadow-[#1E3A8A]/20 ring-2 ring-[#0D9488]'
                  : 'card-surface'
              }`}
            >
              {plan.popular && (
                <span className="absolute -top-3 start-6 inline-flex items-center gap-1 rounded-full bg-[#F59E0B] text-slate-950 px-3 py-1 text-[11px] font-extrabold shadow-sm">
                  <Crown className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? plan.badgeAr : plan.badgeFr}</span>
                </span>
              )}

              <div className="space-y-4">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3
                      className={`text-lg font-extrabold ${
                        plan.popular ? 'text-white' : 'text-slate-900'
                      }`}
                    >
                      {lang === 'ar' ? plan.nameAr : plan.nameFr}
                    </h3>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        plan.popular ? 'text-blue-100/90' : 'text-slate-500'
                      }`}
                    >
                      {lang === 'ar' ? plan.descAr : plan.descFr}
                    </p>
                  </div>
                  {isPendingThis ? (
                    <span className="px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 bg-[#F59E0B] text-slate-950">
                      {lang === 'ar' ? 'قيد الموافقة' : 'En attente'}
                    </span>
                  ) : isCurrent ? (
                    <span
                      className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold shrink-0 ${
                        plan.popular
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-[#0D9488]/12 text-[#0F766E]'
                      }`}
                    >
                      {lang === 'ar' ? 'الحالية' : 'Actuel'}
                    </span>
                  ) : null}
                </div>

                <div className="pb-4 border-b border-current/10">
                  <div className="flex items-baseline gap-1.5">
                    <span
                      className={`text-3xl font-extrabold tabular-nums ${
                        plan.popular ? 'text-white' : 'text-[#1E3A8A]'
                      }`}
                    >
                      {formatDZD(plan.priceDZD, lang)}
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        plan.popular ? 'text-teal-200' : 'text-slate-500'
                      }`}
                    >
                      / {lang === 'ar' ? 'شهر' : 'mois'}
                    </span>
                  </div>
                  <p
                    className={`text-xs font-bold mt-1.5 ${
                      plan.popular ? 'text-amber-300' : 'text-[#0F766E]'
                    }`}
                  >
                    {lang === 'ar' ? plan.limitLabelAr : plan.limitLabelFr}
                  </p>
                </div>

                <ul className="space-y-2.5">
                  {(lang === 'ar' ? plan.featuresAr : plan.featuresFr).map((feat, i) => (
                    <li key={i} className="flex items-start gap-2.5 text-xs sm:text-sm">
                      <span
                        className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                          plan.popular
                            ? 'bg-[#0D9488] text-white'
                            : 'bg-[#0D9488]/12 text-[#0F766E]'
                        }`}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                      <span className={plan.popular ? 'text-blue-50' : 'text-slate-700'}>
                        {feat}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                disabled={isCurrent || isPendingThis}
                onClick={() => onSelectPlan(activeSchool.id, planId)}
                className={`w-full h-11 rounded-xl text-sm font-bold transition-all ${
                  isPendingThis
                    ? 'bg-amber-400/25 text-amber-900 border border-amber-400/60 cursor-default'
                    : isCurrent
                    ? plan.popular
                      ? 'bg-white/15 text-blue-100 cursor-default'
                      : 'bg-slate-100 text-slate-500 cursor-default'
                    : plan.popular
                    ? 'bg-[#0D9488] text-white hover:bg-[#0F766E] shadow-md'
                    : isUpgrade
                    ? 'bg-[#1E3A8A] text-white hover:bg-[#172554]'
                    : 'border border-slate-300 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {isPendingThis
                  ? lang === 'ar'
                    ? 'في انتظار موافقة الإدارة'
                    : 'En attente d’approbation'
                  : isCurrent
                  ? lang === 'ar'
                    ? 'باقتك الحالية المفعّلة'
                    : 'Votre forfait actuel actif'
                  : isUpgrade
                  ? lang === 'ar'
                    ? 'طلب الترقية لهذه الباقة'
                    : 'Demander ce forfait'
                  : lang === 'ar'
                  ? 'طلب التبديل لهذه الباقة'
                  : 'Demander ce changement'}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );

  if (!isModal) return content;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 animate-fade-in no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-5xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white p-5 sm:p-7 shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {content}
      </div>
    </div>
  );
};
