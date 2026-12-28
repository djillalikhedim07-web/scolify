import React, { useMemo, useState } from 'react';
import {
  Bus,
  Check,
  CheckCircle2,
  CreditCard,
  GraduationCap,
  Send,
  Utensils,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  Language,
  PreRegistrationRequest,
  School,
  TuitionPackage,
} from '../types';
import { formatDZD, tr } from '../i18n';
import { BrandMark } from './BrandMark';
import { SchoolBadge } from './SchoolBadge';
import {
  ALGERIAN_EDUCATION_LEVELS,
  getAllowedLevelsForStage,
  getSchoolStageScope,
} from '../data/educationLevels';
import { EPaymentGatewayModal, type EPaymentResult } from './EPaymentGatewayModal';

interface PublicRegistrationModalProps {
  open: boolean;
  onClose: () => void;
  school: School;
  classes: ClassGroup[];
  tuitionPackages?: TuitionPackage[];
  lang: Language;
  defaultParentName?: string;
  defaultParentPhone?: string;
  onSubmit: (
    req: Omit<PreRegistrationRequest, 'id' | 'schoolId' | 'submittedAt' | 'status'>
  ) => void;
}

export const PublicRegistrationModal: React.FC<PublicRegistrationModalProps> = ({
  open,
  onClose,
  school,
  classes,
  tuitionPackages = [],
  lang,
  defaultParentName = '',
  defaultParentPhone = '+213 55',
  onSubmit,
}) => {
  const activePackages = useMemo(
    () => tuitionPackages.filter((p) => p.schoolId === school.id && p.active),
    [tuitionPackages, school.id]
  );

  const allowedLevels = useMemo(
    () => getAllowedLevelsForStage(getSchoolStageScope(school)),
    [school]
  );

  const [childNameAr, setChildNameAr] = useState('');
  const [childNameFr, setChildNameFr] = useState('');
  const [ageYears, setAgeYears] = useState(String(allowedLevels.defaultLevel.defaultAge));
  const [preferredGroupId, setPreferredGroupId] = useState(classes[0]?.id ?? '');
  const [parentNameAr, setParentNameAr] = useState(defaultParentName);
  const [parentPhone, setParentPhone] = useState(defaultParentPhone);
  const [allergiesAr, setAllergiesAr] = useState('');
  const [noteAr, setNoteAr] = useState('');
  const [educationLevelAr, setEducationLevelAr] = useState(allowedLevels.defaultLevel.ar);
  const [selectedPkgId, setSelectedPkgId] = useState<string>('');
  const [submitted, setSubmitted] = useState(false);
  const [paidResult, setPaidResult] = useState<EPaymentResult | null>(null);
  const [showGateway, setShowGateway] = useState(false);

  const effectiveEducationLevelAr = allowedLevels.all.some(
    (l) => l.ar === educationLevelAr
  )
    ? educationLevelAr
    : allowedLevels.defaultLevel.ar;

  if (!open) return null;

  const selectedPkg =
    activePackages.find((p) => p.id === selectedPkgId) ?? activePackages[0];
  const fallbackFee = classes.find((c) => c.id === preferredGroupId)?.monthlyFee ?? 9500;
  const quotedAmount = selectedPkg?.monthlyPrice ?? fallbackFee;

  const buildPayload = (payment?: EPaymentResult) => ({
    childNameAr: childNameAr.trim(),
    childNameFr: childNameFr.trim() || childNameAr.trim(),
    ageYears: Math.max(1, Math.min(12, Number(ageYears) || 4)),
    preferredGroupId: preferredGroupId || classes[0]?.id || '',
    parentNameAr: parentNameAr.trim(),
    parentNameFr: parentNameAr.trim(),
    parentPhone: parentPhone.trim() || '+213 550 00 00 00',
    allergiesAr: allergiesAr.trim() || undefined,
    noteAr: noteAr.trim() || undefined,
    educationLevelAr: effectiveEducationLevelAr,
    educationLevelFr:
      ALGERIAN_EDUCATION_LEVELS.find((l) => l.ar === effectiveEducationLevelAr)?.fr ??
      effectiveEducationLevelAr,
    tuitionPackageId: selectedPkg?.id,
    quotedMonthlyFee: quotedAmount,
    paidOnline: Boolean(payment),
    paymentRef: payment?.transactionRef,
    paymentMethod: payment?.method,
  });

  const handleSubmitOnly = (e: React.FormEvent) => {
    e.preventDefault();
    if (!childNameAr.trim() || !parentNameAr.trim()) return;
    onSubmit(buildPayload());
    setPaidResult(null);
    setSubmitted(true);
  };

  const handleOpenEPay = () => {
    if (!childNameAr.trim() || !parentNameAr.trim()) return;
    setShowGateway(true);
  };

  const handleEPaySuccess = (result: EPaymentResult) => {
    setPaidResult(result);
    onSubmit(buildPayload(result));
    setSubmitted(true);
  };

  const resetAndClose = () => {
    setSubmitted(false);
    setPaidResult(null);
    setShowGateway(false);
    setChildNameAr('');
    setChildNameFr('');
    setParentNameAr(defaultParentName);
    setParentPhone(defaultParentPhone);
    setAllergiesAr('');
    setNoteAr('');
    onClose();
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]';

  return (
    <>
      <div
        className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-xs p-0 sm:p-4 animate-fade-in no-print"
        onClick={resetAndClose}
      >
        <div
          role="dialog"
          aria-modal="true"
          className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-3xl bg-white shadow-2xl animate-slide-up"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-gradient-to-br from-[#0D9488] to-[#1E3A8A] p-6 text-white relative">
            <button
              type="button"
              onClick={resetAndClose}
              className="absolute top-4 end-4 p-1.5 rounded-lg text-white/80 hover:bg-white/15"
              aria-label={tr(lang, 'إغلاق', 'Fermer', 'Close')}
            >
              <X className="w-5 h-5" />
            </button>
            <BrandMark variant="lockup" theme="dark" className="w-8 h-8 mb-3" />
            <div className="flex items-center gap-2.5">
              <SchoolBadge school={school} size="sm" className="ring-2 ring-white/30" />
              <div>
                <h3 className="text-lg font-extrabold">
                  {tr(
                    lang,
                    'تسجيل طفل جديد واختيار الباقة',
                    'Inscrire un nouvel enfant',
                    'Register New Child & Select Package'
                  )}
                </h3>
                <p className="text-xs text-teal-100">
                  {lang === 'ar' ? school.nameAr : school.nameFr}
                </p>
              </div>
            </div>
          </div>

          {submitted ? (
            <div className="p-8 text-center space-y-4">
              <div className="w-16 h-16 rounded-full bg-[#0D9488]/12 text-[#0D9488] mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <h4 className="text-xl font-extrabold text-slate-900">
                {paidResult
                  ? tr(
                      lang,
                      'تم تسجيل الطفل والدفع الإلكتروني بنجاح!',
                      'Enfant inscrit et paiement confirmé !',
                      'Child Registered & Paid Online!'
                    )
                  : tr(
                      lang,
                      'تم استلام طلب التسجيل بنجاح!',
                      'Demande envoyée avec succès !',
                      'Registration Request Submitted!'
                    )}
              </h4>
              <p className="text-sm text-slate-600">
                {paidResult
                  ? tr(
                      lang,
                      `تم تأكيد دفع مبلغ ${formatDZD(paidResult.amount, lang)} بمرجع ${paidResult.transactionRef} وإضافته مباشرة لإيرادات المؤسسة.`,
                      `Paiement de ${formatDZD(paidResult.amount, lang)} confirmé (Réf : ${paidResult.transactionRef}) et synchronisé avec la comptabilité.`,
                      `Payment of ${formatDZD(paidResult.amount, lang)} confirmed (Ref: ${paidResult.transactionRef}) and synced with school accounting.`
                    )
                  : tr(
                      lang,
                      'سيظهر طلبكم الآن في قائمة التسجيل المسبق لدى الإدارة للتأكيد وتفعيل المقعد.',
                      'Votre demande apparaît désormais dans la file d’attente de la direction.',
                      'Your request is now queued with the School Admin for confirmation.'
                    )}
              </p>
              <button
                type="button"
                onClick={resetAndClose}
                className="h-11 px-6 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold"
              >
                {tr(lang, 'إغلاق', 'Fermer', 'Close')}
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitOnly} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr(lang, 'اسم الطفل (عربي) *', 'Nom de l’enfant (AR) *', 'Child Name (AR) *')}
                  </span>
                  <input
                    required
                    dir="rtl"
                    value={childNameAr}
                    onChange={(e) => setChildNameAr(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr(lang, 'اسم الطفل (فرنسي/إنجليزي)', 'Nom (FR/EN)', 'Child Name (FR/EN)')}
                  </span>
                  <input
                    dir="ltr"
                    value={childNameFr}
                    onChange={(e) => setChildNameFr(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr(lang, 'العمر (سنوات)', 'Âge (ans)', 'Age (years)')}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={12}
                    value={ageYears}
                    onChange={(e) => setAgeYears(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr(lang, 'الفوج المفضل', 'Groupe souhaité', 'Preferred Group')}
                  </span>
                  <select
                    value={preferredGroupId || classes[0]?.id || ''}
                    onChange={(e) => setPreferredGroupId(e.target.value)}
                    className={inputClass}
                  >
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {lang === 'ar' ? c.nameAr : c.nameFr}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr(
                      lang,
                      'المستوى التربوي المطلوب',
                      'Niveau éducatif souhaité',
                      'Education Level'
                    )}
                  </span>
                  <select
                    value={effectiveEducationLevelAr}
                    onChange={(e) => {
                      setEducationLevelAr(e.target.value);
                      const lvl = ALGERIAN_EDUCATION_LEVELS.find(
                        (l) => l.ar === e.target.value
                      );
                      if (lvl) setAgeYears(String(lvl.defaultAge));
                    }}
                    className={inputClass}
                  >
                    {allowedLevels.allowKindergarten && (
                      <optgroup
                        label={tr(
                          lang,
                          'رياض الأطفال والتحضيري',
                          'Crèche & Préscolaire',
                          'Kindergarten & Preschool'
                        )}
                      >
                        {allowedLevels.kindergarten.map((l) => (
                          <option key={l.id} value={l.ar}>
                            {lang === 'ar' ? l.ar : l.fr}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {allowedLevels.allowPrimary && (
                      <optgroup
                        label={tr(lang, 'الطور الابتدائي', 'Cycle Primaire', 'Primary School')}
                      >
                        {allowedLevels.primary.map((l) => (
                          <option key={l.id} value={l.ar}>
                            {lang === 'ar' ? l.ar : l.fr}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr(lang, 'اسم ولي الأمر *', 'Nom du parent *', 'Parent Name *')}
                  </span>
                  <input
                    required
                    value={parentNameAr}
                    onChange={(e) => setParentNameAr(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {tr(lang, 'رقم الهاتف *', 'Téléphone *', 'Phone Number *')}
                  </span>
                  <input
                    required
                    dir="ltr"
                    value={parentPhone}
                    onChange={(e) => setParentPhone(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>

              {/* Admin-Configured Tuition Packages Selection */}
              {activePackages.length > 0 && (
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-extrabold text-slate-900">
                      {tr(
                        lang,
                        'اختر باقة الاشتراك المناسبة:',
                        'Choisissez le forfait de scolarité :',
                        'Choose a Tuition Package:'
                      )}
                    </span>
                    <span className="text-[11px] font-bold text-[#0F766E] tabular-nums">
                      {formatDZD(quotedAmount, lang)} / {tr(lang, 'شهر', 'mois', 'mo')}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 gap-2">
                    {activePackages.map((pkg) => {
                      const active = selectedPkg?.id === pkg.id;
                      return (
                        <button
                          key={pkg.id}
                          type="button"
                          onClick={() => setSelectedPkgId(pkg.id)}
                          className={`p-3 rounded-2xl border-2 text-start transition-all flex items-start justify-between gap-3 ${
                            active
                              ? 'border-[#0D9488] bg-[#0D9488]/[0.06] ring-1 ring-[#0D9488]/25'
                              : 'border-slate-200 hover:border-slate-300 bg-white'
                          }`}
                        >
                          <div className="space-y-1 min-w-0">
                            <p className="text-xs sm:text-sm font-extrabold text-slate-900">
                              {tr(lang, pkg.nameAr, pkg.nameFr, pkg.nameEn)}
                            </p>
                            <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-bold">
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                                <GraduationCap className="w-3 h-3" />
                                {tr(lang, 'تمدرس', 'Scolarité', 'Tuition')}
                              </span>
                              {pkg.includesCanteen && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                                  <Utensils className="w-3 h-3" />
                                  {tr(lang, 'إطعام', 'Cantine', 'Canteen')}
                                </span>
                              )}
                              {pkg.includesTransport && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-blue-100 text-[#1E3A8A]">
                                  <Bus className="w-3 h-3" />
                                  {tr(lang, 'نقل', 'Transport', 'Transport')}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="text-end shrink-0 tabular-nums">
                            <p className="text-sm font-extrabold text-[#1E3A8A]">
                              {formatDZD(pkg.monthlyPrice, lang)}
                            </p>
                            <p className="text-[10px] text-slate-500">
                              {tr(lang, 'شهرياً', '/ mois', '/ month')}
                            </p>
                            {active && (
                              <span className="inline-flex items-center justify-center w-4 h-4 rounded-full bg-[#0D9488] text-white mt-1">
                                <Check className="w-3 h-3" />
                              </span>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {tr(
                    lang,
                    'حساسيات غذائية أو ملاحظات صحية',
                    'Allergies éventuelles',
                    'Allergies or Health Notes'
                  )}
                </span>
                <input
                  value={allergiesAr}
                  onChange={(e) => setAllergiesAr(e.target.value)}
                  placeholder={tr(lang, 'مثال: حساسية الغلوتين (اختياري)', 'Optionnel', 'Optional')}
                  className={inputClass}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {tr(lang, 'ملاحظات إضافية', 'Remarques', 'Notes')}
                </span>
                <textarea
                  rows={2}
                  value={noteAr}
                  onChange={(e) => setNoteAr(e.target.value)}
                  className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]"
                />
              </label>

              {/* Dynamic Amount Summary & Dual Action Buttons */}
              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between">
                <span className="text-xs font-bold text-slate-600">
                  {tr(lang, 'إجمالي الاشتراك الشهري', 'Total mensuel', 'Monthly Total')}
                </span>
                <span className="text-lg font-extrabold text-[#1E3A8A] tabular-nums">
                  {formatDZD(quotedAmount, lang)}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-2.5">
                <button
                  type="button"
                  onClick={handleOpenEPay}
                  disabled={!childNameAr.trim() || !parentNameAr.trim()}
                  className="flex-1 h-11 rounded-xl bg-gradient-to-r from-[#D97706] to-[#1E3A8A] hover:opacity-95 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold inline-flex items-center justify-center gap-2 shadow-sm transition-opacity"
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>
                    {tr(
                      lang,
                      'تسجيل ودفع إلكتروني (الذهبية / CIB)',
                      'Payer en ligne (Edahabia / CIB)',
                      'Pay Online (Edahabia / CIB)'
                    )}
                  </span>
                </button>
                <button
                  type="submit"
                  className="h-11 px-4 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5 shadow-sm"
                >
                  <Send className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {tr(lang, 'إرسال الطلب فقط', 'Pré-inscrire', 'Submit Only')}
                  </span>
                </button>
              </div>
            </form>
          )}
        </div>
      </div>

      <EPaymentGatewayModal
        open={showGateway}
        onClose={() => setShowGateway(false)}
        lang={lang}
        studentName={childNameAr || childNameFr || tr(lang, 'طفل جديد', 'Nouvel élève', 'New Child')}
        schoolName={lang === 'ar' ? school.nameAr : school.nameFr}
        description={
          selectedPkg
            ? tr(lang, selectedPkg.nameAr, selectedPkg.nameFr, selectedPkg.nameEn)
            : tr(lang, 'رسوم التسجيل والشهر الأول', 'Inscription & 1er mois', 'Registration & 1st month')
        }
        amount={quotedAmount}
        onSuccess={handleEPaySuccess}
      />
    </>
  );
};
