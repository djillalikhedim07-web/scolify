import React, { useState } from 'react';
import {
  Bus,
  Check,
  Edit3,
  GraduationCap,
  Package,
  Save,
  Sparkles,
  Utensils,
  X,
} from 'lucide-react';
import type { Language, Student, TuitionPackage } from '../../types';
import { formatDZD, tr } from '../../i18n';

interface TuitionPackagesPanelProps {
  packages: TuitionPackage[];
  students: Student[];
  lang: Language;
  onUpdatePackage: (pkgId: string, updates: Partial<TuitionPackage>) => void;
}

export const TuitionPackagesPanel: React.FC<TuitionPackagesPanelProps> = ({
  packages,
  students,
  lang,
  onUpdatePackage,
}) => {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Partial<TuitionPackage>>({});

  const startEdit = (pkg: TuitionPackage) => {
    setEditingId(pkg.id);
    setDraft({
      nameAr: pkg.nameAr,
      nameFr: pkg.nameFr,
      nameEn: pkg.nameEn,
      descAr: pkg.descAr,
      descFr: pkg.descFr,
      descEn: pkg.descEn,
      monthlyPrice: pkg.monthlyPrice,
      termPrice: pkg.termPrice,
      includesCanteen: pkg.includesCanteen,
      includesTransport: pkg.includesTransport,
      active: pkg.active,
    });
  };

  const handleSave = (pkgId: string) => {
    const monthly = Math.max(0, Number(draft.monthlyPrice) || 0);
    const term = Math.max(0, Number(draft.termPrice) || 0);
    onUpdatePackage(pkgId, {
      ...draft,
      monthlyPrice: monthly,
      termPrice: term,
    });
    setEditingId(null);
    setDraft({});
  };

  const codeAccent = (code: TuitionPackage['code']) => {
    if (code === 'all_inclusive') {
      return {
        ring: 'border-[#0D9488] ring-1 ring-[#0D9488]/25',
        header: 'from-[#0D9488] to-[#1E3A8A]',
        badge: 'bg-amber-400 text-slate-950',
        badgeText: tr(lang, 'الأكثر طلباً', 'Populaire', 'Most Popular'),
      };
    }
    if (code === 'canteen') {
      return {
        ring: 'border-indigo-200 dark:border-indigo-800',
        header: 'from-[#1E3A8A] to-[#4338CA]',
        badge: 'bg-white/20 text-white',
        badgeText: tr(lang, 'متوازنة', 'Équilibré', 'Balanced'),
      };
    }
    return {
      ring: 'border-slate-200 dark:border-slate-700',
      header: 'from-slate-700 to-slate-900',
      badge: 'bg-white/20 text-white',
      badgeText: tr(lang, 'أساسية', 'Essentiel', 'Essential'),
    };
  };

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Header banner */}
      <div className="rounded-3xl card-surface p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
            <Package className="w-5.5 h-5.5" />
          </span>
          <div>
            <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
              {tr(
                lang,
                'إعداد باقات اشتراك التلاميذ',
                'Configuration des forfaits de scolarité',
                'Student Tuition Packages Configurator'
              )}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {tr(
                lang,
                'حدّد الأسعار الشهرية والفصلية بالدينار الجزائري (دج) — تنعكس فوراً في بوابة الأولياء واستمارة التسجيل والدفع الإلكتروني.',
                'Définissez les tarifs mensuels et trimestriels en DA — synchronisés instantanément avec le portail parent et le e-paiement.',
                'Set monthly and term prices in DZD — synced immediately with the Parent Portal, registration form, and CIB/Edahabia e-payment.'
              )}
            </p>
          </div>
        </div>
        <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 text-[#0F766E] dark:text-teal-300 text-xs font-bold shrink-0">
          <Sparkles className="w-3.5 h-3.5" />
          <span>
            {tr(
              lang,
              `${packages.filter((p) => p.active).length} باقات مفعّلة`,
              `${packages.filter((p) => p.active).length} forfaits actifs`,
              `${packages.filter((p) => p.active).length} active packages`
            )}
          </span>
        </div>
      </div>

      {/* Packages Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {packages.map((pkg) => {
          const isEditing = editingId === pkg.id;
          const accent = codeAccent(pkg.code);
          const enrolledCount = students.filter((s) => s.tuitionPackageId === pkg.id).length;

          return (
            <div
              key={pkg.id}
              className={`rounded-3xl card-surface border-2 overflow-hidden flex flex-col justify-between transition-all ${accent.ring} ${
                !pkg.active ? 'opacity-65' : ''
              }`}
            >
              <div>
                {/* Gradient top band */}
                <div className={`bg-gradient-to-br ${accent.header} p-5 text-white space-y-2`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${accent.badge}`}>
                      {accent.badgeText}
                    </span>
                    <span className="text-[11px] font-bold text-white/85 tabular-nums">
                      {tr(
                        lang,
                        `${enrolledCount} تلميذ`,
                        `${enrolledCount} élève(s)`,
                        `${enrolledCount} enrolled`
                      )}
                    </span>
                  </div>
                  <h3 className="text-base sm:text-lg font-extrabold leading-snug">
                    {tr(lang, pkg.nameAr, pkg.nameFr, pkg.nameEn)}
                  </h3>
                  <div className="pt-1 flex items-baseline gap-1.5 tabular-nums">
                    <span className="text-2xl sm:text-3xl font-extrabold">
                      {formatDZD(isEditing ? Number(draft.monthlyPrice) || 0 : pkg.monthlyPrice, lang)}
                    </span>
                    <span className="text-xs text-white/80">
                      / {tr(lang, 'شهر', 'mois', 'month')}
                    </span>
                  </div>
                  <p className="text-[11px] text-white/80 tabular-nums">
                    {tr(lang, 'السعر الفصلي:', 'Tarif trimestriel :', 'Term price:')}{' '}
                    <strong className="text-white">
                      {formatDZD(isEditing ? Number(draft.termPrice) || 0 : pkg.termPrice, lang)}
                    </strong>
                  </p>
                </div>

                {/* Body */}
                <div className="p-5 space-y-4">
                  {isEditing ? (
                    <div className="space-y-3">
                      <div className="grid grid-cols-2 gap-2.5">
                        <label className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-600">
                            {tr(lang, 'السعر الشهري (دج)', 'Mensuel (DA)', 'Monthly (DZD)')}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={draft.monthlyPrice ?? 0}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, monthlyPrice: Number(e.target.value) }))
                            }
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:border-[#0D9488] outline-none"
                          />
                        </label>
                        <label className="space-y-1">
                          <span className="text-[11px] font-bold text-slate-600">
                            {tr(lang, 'السعر الفصلي (دج)', 'Trimestriel (DA)', 'Term (DZD)')}
                          </span>
                          <input
                            type="number"
                            min={0}
                            step={500}
                            value={draft.termPrice ?? 0}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, termPrice: Number(e.target.value) }))
                            }
                            className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50 text-sm font-extrabold text-slate-900 tabular-nums focus:bg-white focus:border-[#0D9488] outline-none"
                          />
                        </label>
                      </div>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-bold text-slate-600">
                          {tr(lang, 'اسم الباقة (عربي)', 'Nom du forfait (AR)', 'Package Name (AR)')}
                        </span>
                        <input
                          dir="rtl"
                          value={draft.nameAr ?? ''}
                          onChange={(e) => setDraft((d) => ({ ...d, nameAr: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#0D9488] outline-none"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-bold text-slate-600">
                          {tr(lang, 'اسم الباقة (فرنسي)', 'Nom du forfait (FR)', 'Package Name (FR)')}
                        </span>
                        <input
                          dir="ltr"
                          value={draft.nameFr ?? ''}
                          onChange={(e) => setDraft((d) => ({ ...d, nameFr: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#0D9488] outline-none"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-bold text-slate-600">
                          {tr(lang, 'اسم الباقة (إنجليزي)', 'Nom du forfait (EN)', 'Package Name (EN)')}
                        </span>
                        <input
                          dir="ltr"
                          value={draft.nameEn ?? ''}
                          onChange={(e) => setDraft((d) => ({ ...d, nameEn: e.target.value }))}
                          className="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-semibold text-slate-900 focus:bg-white focus:border-[#0D9488] outline-none"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-bold text-slate-600">
                          {tr(lang, 'الوصف (عربي)', 'Description (AR)', 'Description (AR)')}
                        </span>
                        <textarea
                          dir="rtl"
                          rows={2}
                          value={draft.descAr ?? ''}
                          onChange={(e) => setDraft((d) => ({ ...d, descAr: e.target.value }))}
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:border-[#0D9488] outline-none"
                        />
                      </label>

                      <label className="block space-y-1">
                        <span className="text-[11px] font-bold text-slate-600">
                          {tr(lang, 'الوصف (فرنسي)', 'Description (FR)', 'Description (FR)')}
                        </span>
                        <textarea
                          dir="ltr"
                          rows={2}
                          value={draft.descFr ?? ''}
                          onChange={(e) => setDraft((d) => ({ ...d, descFr: e.target.value }))}
                          className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:border-[#0D9488] outline-none"
                        />
                      </label>

                      <div className="flex flex-wrap gap-3 pt-1 text-xs font-bold text-slate-700">
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.includesCanteen)}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, includesCanteen: e.target.checked }))
                            }
                            className="rounded accent-[#0D9488]"
                          />
                          <span>{tr(lang, 'الإطعام', 'Cantine', 'Canteen')}</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.includesTransport)}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, includesTransport: e.target.checked }))
                            }
                            className="rounded accent-[#0D9488]"
                          />
                          <span>{tr(lang, 'النقل المدرسي', 'Transport', 'Transport')}</span>
                        </label>
                        <label className="inline-flex items-center gap-1.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={Boolean(draft.active)}
                            onChange={(e) =>
                              setDraft((d) => ({ ...d, active: e.target.checked }))
                            }
                            className="rounded accent-[#0D9488]"
                          />
                          <span>{tr(lang, 'ظاهرة للأولياء', 'Visible', 'Active')}</span>
                        </label>
                      </div>
                    </div>
                  ) : (
                    <>
                      <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                        {tr(lang, pkg.descAr, pkg.descFr, pkg.descEn)}
                      </p>

                      <div className="space-y-2 pt-1">
                        <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                          <span className="w-6 h-6 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
                            <GraduationCap className="w-3.5 h-3.5" />
                          </span>
                          <span>
                            {tr(
                              lang,
                              'التمدرس والمتابعة البيداغوجية اليومية',
                              'Scolarité & suivi pédagogique quotidien',
                              'Daily schooling & pedagogical tracking'
                            )}
                          </span>
                          <Check className="w-3.5 h-3.5 text-emerald-600 ms-auto" />
                        </div>

                        <div
                          className={`flex items-center gap-2 text-xs font-bold ${
                            pkg.includesCanteen ? 'text-slate-800' : 'text-slate-400 line-through'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                              pkg.includesCanteen
                                ? 'bg-amber-100 text-amber-700'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            <Utensils className="w-3.5 h-3.5" />
                          </span>
                          <span>
                            {tr(
                              lang,
                              'المطعم والوجبات الغذائية المتوازنة',
                              'Cantine & repas équilibrés',
                              'Canteen & balanced daily meals'
                            )}
                          </span>
                          {pkg.includesCanteen && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 ms-auto" />
                          )}
                        </div>

                        <div
                          className={`flex items-center gap-2 text-xs font-bold ${
                            pkg.includesTransport ? 'text-slate-800' : 'text-slate-400 line-through'
                          }`}
                        >
                          <span
                            className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                              pkg.includesTransport
                                ? 'bg-blue-100 text-[#1E3A8A]'
                                : 'bg-slate-100 text-slate-400'
                            }`}
                          >
                            <Bus className="w-3.5 h-3.5" />
                          </span>
                          <span>
                            {tr(
                              lang,
                              'النقل المدرسي ذهاباً وإياباً',
                              'Transport scolaire aller-retour',
                              'Round-trip school bus transport'
                            )}
                          </span>
                          {pkg.includesTransport && (
                            <Check className="w-3.5 h-3.5 text-emerald-600 ms-auto" />
                          )}
                        </div>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Footer buttons */}
              <div className="px-5 pb-5 pt-2 flex items-center gap-2">
                {isEditing ? (
                  <>
                    <button
                      type="button"
                      onClick={() => handleSave(pkg.id)}
                      className="flex-1 h-10 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-1.5"
                    >
                      <Save className="w-3.5 h-3.5" />
                      <span>{tr(lang, 'حفظ التعديلات', 'Enregistrer', 'Save Changes')}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setEditingId(null)}
                      className="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-slate-600 text-xs font-bold hover:bg-slate-50 inline-flex items-center justify-center"
                      aria-label={tr(lang, 'إلغاء', 'Annuler', 'Cancel')}
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => startEdit(pkg)}
                    className="w-full h-10 rounded-xl border border-slate-200 bg-slate-50 hover:border-[#0D9488] hover:bg-[#0D9488]/5 hover:text-[#0F766E] text-slate-800 text-xs font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                    <span>
                      {tr(
                        lang,
                        'تعديل السعر والوصف',
                        'Modifier tarif & description',
                        'Edit Price & Description'
                      )}
                    </span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
