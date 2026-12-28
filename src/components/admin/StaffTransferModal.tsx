import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  Building2,
  Calendar,
  CheckCircle2,
  History,
  Layers,
  Printer,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  Language,
  School,
  StaffMember,
  StaffRoleKey,
  StaffTransferRecord,
  TransferType,
} from '../../types';
import { formatShortDate, TRANSLATIONS } from '../../i18n';
import { TODAY_ISO } from '../../data/initialData';
import { getStaffOfficialId } from '../../utils/officialIds';
import { Avatar } from '../Avatar';

export interface RoleOptionMeta {
  key: StaffRoleKey;
  ar: string;
  fr: string;
  isTeaching: boolean;
  tone: StaffMember['tone'];
}

export interface StaffTransferPayload {
  staffId: string;
  type: TransferType;
  date: string;
  newRoleKey?: StaffRoleKey;
  newRoleAr?: string;
  newRoleFr?: string;
  newGroupIds?: string[];
  toSchoolId?: string;
  externalSchoolNameAr?: string;
  externalSchoolNameFr?: string;
  isExternal?: boolean;
  reasonAr: string;
  reasonFr: string;
}

interface StaffTransferModalProps {
  open: boolean;
  onClose: () => void;
  staffMember: StaffMember | null;
  activeSchool: School;
  schools: School[];
  classes: ClassGroup[];
  roleOptions: RoleOptionMeta[];
  history: StaffTransferRecord[];
  lang: Language;
  onExecuteTransfer: (payload: StaffTransferPayload) => StaffTransferRecord;
  onPrintDecision: (record: StaffTransferRecord, staffMember: StaffMember | null) => void;
}

const INTRA_REASONS = [
  { ar: 'إعادة هيكلة الأفواج التربوية', fr: 'Réorganisation des groupes' },
  { ar: 'ترقية وظيفية', fr: 'Promotion interne' },
  { ar: 'سد عجز بيداغوجي', fr: 'Renfort pédagogique' },
  { ar: 'توزيع المهام الإدارية', fr: 'Répartition administrative' },
];

const INTER_REASONS = [
  { ar: 'طلب انتقال شخصي', fr: 'Demande personnelle de mutation' },
  { ar: 'تقريب مقر السكن', fr: 'Rapprochement de résidence' },
  { ar: 'ظروف عائلية', fr: 'Raisons familiales' },
  { ar: 'تبادل مهني بين المؤسسات', fr: 'Échange inter-établissements' },
];

export const StaffTransferModal: React.FC<StaffTransferModalProps> = ({
  open,
  onClose,
  staffMember,
  activeSchool,
  schools,
  classes,
  roleOptions,
  history,
  lang,
  onExecuteTransfer,
  onPrintDecision,
}) => {
  const [mode, setMode] = useState<TransferType>('intra');
  const [date, setDate] = useState(TODAY_ISO);
  const [newRoleKey, setNewRoleKey] = useState<StaffRoleKey>('educator');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>([]);
  const [destMode, setDestMode] = useState<'network' | 'external'>('network');
  const [toSchoolId, setToSchoolId] = useState('');
  const [externalAr, setExternalAr] = useState('');
  const [externalFr, setExternalFr] = useState('');
  const [reasonAr, setReasonAr] = useState(INTRA_REASONS[0].ar);
  const [reasonFr, setReasonFr] = useState(INTRA_REASONS[0].fr);
  const [autoPrint, setAutoPrint] = useState(true);

  const otherSchools = useMemo(
    () => schools.filter((s) => s.id !== activeSchool.id),
    [schools, activeSchool.id]
  );

  const activeClasses = useMemo(() => classes.filter((c) => !c.archived), [classes]);

  useEffect(() => {
    if (!staffMember || !open) return;
    setMode('intra');
    setDate(TODAY_ISO);
    setNewRoleKey(staffMember.roleKey ?? 'educator');
    const existingIds =
      staffMember.assignedGroupIds && staffMember.assignedGroupIds.length > 0
        ? staffMember.assignedGroupIds
        : staffMember.assignedGroupId && staffMember.assignedGroupId !== 'all'
        ? [staffMember.assignedGroupId]
        : [];
    setSelectedGroupIds(existingIds);
    setDestMode(otherSchools.length > 0 ? 'network' : 'external');
    setToSchoolId(otherSchools[0]?.id ?? '');
    setExternalAr('');
    setExternalFr('');
    setReasonAr(INTRA_REASONS[0].ar);
    setReasonFr(INTRA_REASONS[0].fr);
    setAutoPrint(true);
  }, [staffMember, open, otherSchools]);

  if (!open || !staffMember) return null;

  const empId = getStaffOfficialId(staffMember);
  const selectedRoleMeta = roleOptions.find((r) => r.key === newRoleKey) ?? roleOptions[0];
  const reasonsList = mode === 'intra' ? INTRA_REASONS : INTER_REASONS;

  const toggleGroup = (id: string) => {
    setSelectedGroupIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleModeChange = (nextMode: TransferType) => {
    setMode(nextMode);
    const list = nextMode === 'intra' ? INTRA_REASONS : INTER_REASONS;
    setReasonAr(list[0].ar);
    setReasonFr(list[0].fr);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (mode === 'inter' && destMode === 'external' && !externalAr.trim() && !externalFr.trim()) {
      return;
    }

    const record = onExecuteTransfer({
      staffId: staffMember.id,
      type: mode,
      date: date || TODAY_ISO,
      newRoleKey: mode === 'intra' ? selectedRoleMeta.key : undefined,
      newRoleAr: mode === 'intra' ? selectedRoleMeta.ar : undefined,
      newRoleFr: mode === 'intra' ? selectedRoleMeta.fr : undefined,
      newGroupIds: mode === 'intra' ? (selectedRoleMeta.isTeaching ? selectedGroupIds : []) : undefined,
      toSchoolId: mode === 'inter' && destMode === 'network' ? toSchoolId : undefined,
      isExternal: mode === 'inter' && destMode === 'external',
      externalSchoolNameAr:
        mode === 'inter' && destMode === 'external' ? externalAr.trim() || externalFr.trim() : undefined,
      externalSchoolNameFr:
        mode === 'inter' && destMode === 'external' ? externalFr.trim() || externalAr.trim() : undefined,
      reasonAr: reasonAr.trim() || (mode === 'intra' ? INTRA_REASONS[0].ar : INTER_REASONS[0].ar),
      reasonFr: reasonFr.trim() || reasonAr.trim() || (mode === 'intra' ? INTRA_REASONS[0].fr : INTER_REASONS[0].fr),
    });

    onClose();
    if (autoPrint || mode === 'inter') {
      onPrintDecision(record, staffMember);
    }
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D9488] outline-none transition-colors';

  const sortedHistory = [...history].sort((a, b) => b.date.localeCompare(a.date));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="sticky top-0 z-10 bg-white flex items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <Avatar
              name={lang === 'ar' ? staffMember.fullNameAr : staffMember.fullNameFr}
              size="md"
              tone={staffMember.tone}
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                  {lang === 'ar' ? 'تحويل الموظف' : 'Transférer le membre'}
                </h3>
                <span
                  dir="ltr"
                  className="px-2 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[11px] font-bold"
                >
                  {empId}
                </span>
              </div>
              <p className="text-xs text-slate-500 truncate">
                {lang === 'ar'
                  ? `${staffMember.fullNameAr} · ${staffMember.roleAr}`
                  : `${staffMember.fullNameFr} · ${staffMember.roleFr}`}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5">
          {/* Mode selector */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => handleModeChange('intra')}
              className={`p-3.5 rounded-2xl border text-start transition-all flex items-start gap-3 ${
                mode === 'intra'
                  ? 'border-[#0D9488] bg-[#F0FDFA] ring-2 ring-[#0D9488]/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === 'intra' ? 'bg-[#0D9488] text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <ArrowLeftRight className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900">
                  {lang === 'ar' ? 'تحويل داخلي' : 'Transfert interne'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {lang === 'ar'
                    ? 'تغيير الرتبة/الوظيفة أو إعادة إسناد الأفواج'
                    : 'Changer le poste ou réaffecter les groupes'}
                </p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => handleModeChange('inter')}
              className={`p-3.5 rounded-2xl border text-start transition-all flex items-start gap-3 ${
                mode === 'inter'
                  ? 'border-[#1E3A8A] bg-[#1E3A8A]/5 ring-2 ring-[#1E3A8A]/20'
                  : 'border-slate-200 hover:bg-slate-50'
              }`}
            >
              <span
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                  mode === 'inter' ? 'bg-[#1E3A8A] text-white' : 'bg-slate-100 text-slate-500'
                }`}
              >
                <Building2 className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900">
                  {lang === 'ar' ? 'تحويل إلى مؤسسة أخرى' : 'Inter-établissements'}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {lang === 'ar'
                    ? 'داخل شبكة Scolify أو مؤسسة خارجية مع مقرر A4'
                    : 'Réseau Scolify ou externe avec décision A4'}
                </p>
              </div>
            </button>
          </div>

          {/* Mode A — Internal Reassignment */}
          {mode === 'intra' && (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/50 p-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    {lang === 'ar' ? 'الوظيفة / الرتبة الجديدة *' : 'Nouveau poste / rang *'}
                  </span>
                  <select
                    value={newRoleKey}
                    onChange={(e) => setNewRoleKey(e.target.value as StaffRoleKey)}
                    className={inputClass}
                  >
                    {roleOptions.map((r) => (
                      <option key={r.key} value={r.key}>
                        {lang === 'ar' ? r.ar : r.fr}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    {lang === 'ar' ? 'تاريخ السريان *' : "Date d'effet *"}
                  </span>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>

              {selectedRoleMeta.isTeaching && (
                <div className="space-y-2">
                  <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>
                      {lang === 'ar'
                        ? 'الأفواج الجديدة المسندة'
                        : 'Nouveaux groupes assignés'}
                    </span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeClasses.map((cls) => {
                      const active = selectedGroupIds.includes(cls.id);
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() => toggleGroup(cls.id)}
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                            active
                              ? 'bg-[#0D9488] text-white border-[#0D9488]'
                              : 'bg-white text-slate-700 border-slate-200 hover:border-[#0D9488]/40'
                          }`}
                        >
                          {lang === 'ar' ? cls.nameAr : cls.nameFr}
                        </button>
                      );
                    })}
                    {activeClasses.length === 0 && (
                      <p className="text-xs text-slate-400">
                        {lang === 'ar' ? 'لا توجد أفواج نشطة حالياً' : 'Aucun groupe actif'}
                      </p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Mode B — Inter-School Transfer */}
          {mode === 'inter' && (
            <div className="space-y-4 rounded-2xl border border-[#1E3A8A]/20 bg-[#1E3A8A]/[0.03] p-4">
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setDestMode('network')}
                  disabled={otherSchools.length === 0}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all disabled:opacity-40 ${
                    destMode === 'network'
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {lang === 'ar' ? 'مؤسسة ضمن شبكة Scolify' : 'Réseau Scolify'}
                </button>
                <button
                  type="button"
                  onClick={() => setDestMode('external')}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                    destMode === 'external'
                      ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                      : 'bg-white text-slate-700 border-slate-200'
                  }`}
                >
                  {lang === 'ar' ? 'مؤسسة خارجية' : 'Établissement externe'}
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {destMode === 'network' ? (
                  <label className="space-y-1">
                    <span className="text-xs font-bold text-slate-700">
                      {lang === 'ar' ? 'المؤسسة المستقبلة *' : 'Établissement de destination *'}
                    </span>
                    <select
                      required
                      value={toSchoolId}
                      onChange={(e) => setToSchoolId(e.target.value)}
                      className={inputClass}
                    >
                      {otherSchools.map((sch) => (
                        <option key={sch.id} value={sch.id}>
                          {lang === 'ar' ? `${sch.nameAr} (${sch.wilayaAr})` : `${sch.nameFr} (${sch.wilayaFr})`}
                        </option>
                      ))}
                    </select>
                  </label>
                ) : (
                  <>
                    <label className="space-y-1">
                      <span className="text-xs font-bold text-slate-700">
                        {lang === 'ar' ? 'اسم المؤسسة المستقبلة (عربي) *' : 'Établissement (AR) *'}
                      </span>
                      <input
                        required
                        dir="rtl"
                        value={externalAr}
                        onChange={(e) => setExternalAr(e.target.value)}
                        placeholder="مثال: مدرسة الأمل الخاصة — وهران"
                        className={inputClass}
                      />
                    </label>
                    <label className="space-y-1">
                      <span className="text-xs font-bold text-slate-700">
                        {lang === 'ar' ? 'اسم المؤسسة (فرنسي)' : 'Établissement (FR)'}
                      </span>
                      <input
                        dir="ltr"
                        value={externalFr}
                        onChange={(e) => setExternalFr(e.target.value)}
                        placeholder="Ex: École El Amal — Oran"
                        className={inputClass}
                      />
                    </label>
                  </>
                )}

                <label className="space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    {lang === 'ar' ? 'تاريخ التحويل *' : 'Date du transfert *'}
                  </span>
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>

              <div className="rounded-xl bg-amber-50 border border-amber-200/80 px-3.5 py-2.5 text-[11px] font-semibold text-amber-900">
                {destMode === 'network'
                  ? lang === 'ar'
                    ? 'سيتم نقل ملف الموظف تلقائياً إلى المؤسسة المختارة مع الاحتفاظ برقمه المهني وسجل التحويل، وتجهيز مقرر تحويل A4 رسمي للطباعة.'
                    : 'Le dossier sera transféré vers l’établissement sélectionné en conservant son matricule et un arrêté A4 sera généré.'
                  : lang === 'ar'
                  ? 'سيتم تسجيل مغادرة الموظف إلى المؤسسة الخارجية وحفظ المقرر في أرشيف التحويلات مع إمكانية طباعة مقرر تحويل رسمي A4.'
                  : 'Le départ externe sera archivé dans l’historique avec possibilité d’imprimer la décision officielle A4.'}
              </div>
            </div>
          )}

          {/* Reason selection */}
          <div className="space-y-2.5">
            <span className="text-xs font-bold text-slate-700 block">
              {lang === 'ar' ? 'سبب التحويل *' : 'Motif du transfert *'}
            </span>
            <div className="flex flex-wrap gap-1.5">
              {reasonsList.map((r) => {
                const selected = reasonAr === r.ar;
                return (
                  <button
                    key={r.ar}
                    type="button"
                    onClick={() => {
                      setReasonAr(r.ar);
                      setReasonFr(r.fr);
                    }}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition-all ${
                      selected
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-slate-50 text-slate-600 border-slate-200 hover:border-[#1E3A8A]/40'
                    }`}
                  >
                    {lang === 'ar' ? r.ar : r.fr}
                  </button>
                );
              })}
            </div>
            <input
              required
              value={lang === 'ar' ? reasonAr : reasonFr}
              onChange={(e) => {
                if (lang === 'ar') {
                  setReasonAr(e.target.value);
                  setReasonFr(e.target.value);
                } else {
                  setReasonFr(e.target.value);
                  setReasonAr(e.target.value);
                }
              }}
              placeholder={
                lang === 'ar' ? 'أو اكتب سبباً مخصصاً...' : 'Ou saisissez un motif personnalisé...'
              }
              className={inputClass}
            />
          </div>

          {/* Print A4 option */}
          <label className="flex items-center gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={mode === 'inter' ? true : autoPrint}
              disabled={mode === 'inter'}
              onChange={(e) => setAutoPrint(e.target.checked)}
              className="w-4 h-4 accent-[#0D9488] rounded"
            />
            <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
              <Printer className="w-3.5 h-3.5 text-[#0D9488]" />
              <span>
                {lang === 'ar'
                  ? 'فتح وطباعة "مقرر تحويل موظف (A4)" مباشرة بعد التأكيد'
                  : 'Ouvrir et imprimer la décision officielle A4 après confirmation'}
              </span>
            </span>
          </label>

          {/* Actions */}
          <div className="flex flex-wrap justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
            >
              {TRANSLATIONS[lang].cancel}
            </button>
            <button
              type="submit"
              className={`h-11 px-6 rounded-xl text-white text-sm font-bold inline-flex items-center gap-2 transition-colors ${
                mode === 'inter'
                  ? 'bg-[#1E3A8A] hover:bg-[#1E3A8A]/90'
                  : 'bg-[#0D9488] hover:bg-[#0F766E]'
              }`}
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {mode === 'inter'
                  ? lang === 'ar'
                    ? 'تأكيد التحويل وإصدار المقرر'
                    : 'Confirmer & éditer la décision'
                  : lang === 'ar'
                  ? 'تأكيد التحويل الداخلي'
                  : 'Confirmer le transfert interne'}
              </span>
            </button>
          </div>

          {/* Chronological Staff Transfer History Timeline */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h4 className="text-xs font-extrabold text-slate-800 inline-flex items-center gap-1.5">
                <History className="w-4 h-4 text-[#0D9488]" />
                <span>
                  {lang === 'ar'
                    ? `السجل الزمني لتحويلات الموظف (${sortedHistory.length})`
                    : `Historique chronologique (${sortedHistory.length})`}
                </span>
              </h4>
            </div>

            {sortedHistory.length === 0 ? (
              <p className="text-xs text-slate-400 py-3 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                {lang === 'ar'
                  ? 'لا توجد تحويلات سابقة مسجلة لهذا الموظف.'
                  : 'Aucun transfert enregistré pour ce membre.'}
              </p>
            ) : (
              <div className="relative ps-5 space-y-3 before:content-[''] before:absolute before:top-2 before:bottom-2 before:start-[7px] before:w-0.5 before:bg-slate-200">
                {sortedHistory.map((rec) => (
                  <div
                    key={rec.id}
                    className="relative rounded-xl border border-slate-200 bg-white p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <span
                      className={`absolute -start-[21px] top-4 w-3 h-3 rounded-full ring-4 ring-white ${
                        rec.type === 'inter' ? 'bg-[#1E3A8A]' : 'bg-[#0D9488]'
                      }`}
                    />
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            rec.type === 'inter'
                              ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                              : 'bg-[#0D9488]/12 text-[#0F766E]'
                          }`}
                        >
                          {rec.type === 'inter'
                            ? lang === 'ar'
                              ? 'تحويل بين مؤسسات'
                              : 'Inter-écoles'
                            : lang === 'ar'
                            ? 'تحويل داخلي'
                            : 'Interne'}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1 tabular-nums">
                          <Calendar className="w-3 h-3" />
                          {formatShortDate(rec.date, lang)}
                        </span>
                        <span dir="ltr" className="text-[10px] font-mono text-slate-400">
                          {rec.decisionNumber}
                        </span>
                      </div>
                      <p className="text-xs font-bold text-slate-800">
                        {lang === 'ar'
                          ? `${rec.type === 'inter' ? rec.fromSchoolNameAr : `${rec.fromRoleAr}${rec.fromGroupNamesAr ? ` (${rec.fromGroupNamesAr})` : ''}`} ← ${rec.type === 'inter' ? rec.toSchoolNameAr : `${rec.toRoleAr ?? rec.fromRoleAr}${rec.toGroupNamesAr ? ` (${rec.toGroupNamesAr})` : ''}`}`
                          : `${rec.type === 'inter' ? rec.fromSchoolNameFr : `${rec.fromRoleFr}${rec.fromGroupNamesFr ? ` (${rec.fromGroupNamesFr})` : ''}`} → ${rec.type === 'inter' ? rec.toSchoolNameFr : `${rec.toRoleFr ?? rec.fromRoleFr}${rec.toGroupNamesFr ? ` (${rec.toGroupNamesFr})` : ''}`}`}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {lang === 'ar' ? rec.reasonAr : rec.reasonFr}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onPrintDecision(rec, staffMember)}
                      className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#1E3A8A] hover:text-white hover:border-[#1E3A8A] text-[11px] font-bold text-slate-700 transition-colors shrink-0"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'مقرر A4' : 'Décision A4'}</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </form>
      </div>
    </div>
  );
};
