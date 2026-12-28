import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  FileCheck2,
  Printer,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  Language,
  MonthlyStaffPayrollSnapshot,
  School,
  StaffDayLogEntry,
  StaffMember,
  Student,
} from '../../types';
import {
  ACADEMIC_MONTHS,
  generateStaffMonthEntries,
  getStaffMonthLogKey,
} from '../../data/attendanceArchiveData';
import { TODAY_ISO } from '../../data/initialData';
import { formatDZD, formatShortDate } from '../../i18n';
import { BrandMark } from '../BrandMark';
import { SchoolBadge } from '../SchoolBadge';
import { getStaffOfficialId, getStudentOfficialId } from '../../utils/officialIds';
import type { OfficialDocType, StaffDocType, StudentDocType } from './DocumentsDropdown';

export interface OfficialDocPayload {
  kind: 'student' | 'staff';
  docType: OfficialDocType;
  student?: Student;
  staffMember?: StaffMember;
  payrollSnapshot?: MonthlyStaffPayrollSnapshot;
  monthKey?: string;
}

interface OfficialDocumentModalProps {
  payload: OfficialDocPayload | null;
  onClose: () => void;
  school: School;
  classes: ClassGroup[];
  staffLogs: Record<string, StaffDayLogEntry[]>;
  lang: Language;
}

type DocLangMode = 'ar' | 'fr' | 'bi';

const DOC_META: Record<
  OfficialDocType,
  {
    code: string;
    titleAr: string;
    titleFr: string;
    needsInitialForm?: boolean;
  }
> = {
  school_certificate: {
    code: 'SCOL',
    titleAr: 'شهادة مدرسية',
    titleFr: 'CERTIFICAT DE SCOLARITÉ',
  },
  convocation: {
    code: 'CONV',
    titleAr: 'استدعاء ولي أمر',
    titleFr: 'CONVOCATION DE PARENT',
    needsInitialForm: true,
  },
  activity_authorization: {
    code: 'AUTH',
    titleAr: 'طلب ترخيص نشاط / خرجة مدرسية',
    titleFr: 'AUTORISATION DE SORTIE / ACTIVITÉ',
    needsInitialForm: true,
  },
  medical_referral: {
    code: 'MED',
    titleAr: 'طلب فحص طبي',
    titleFr: 'DEMANDE DE VISITE MÉDICALE',
  },
  work_certificate: {
    code: 'TRAV',
    titleAr: 'شهادة عمل',
    titleFr: 'ATTESTATION DE TRAVAIL',
  },
  payslip: {
    code: 'PAIE',
    titleAr: 'كشف الراتب الشهري',
    titleFr: 'FICHE DE PAIE MENSUELLE',
  },
  absence_notice: {
    code: 'ABSN',
    titleAr: 'إشعار بالغياب',
    titleFr: 'NOTIFICATION D’ABSENCE',
  },
  administrative_inquiry: {
    code: 'EXPL',
    titleAr: 'استفسار إداري',
    titleFr: 'DEMANDE D’EXPLICATION',
    needsInitialForm: true,
  },
};

const CONVOCATION_PRESETS = [
  { ar: 'متابعة بيداغوجية وتقييم مستوى التلميذ', fr: 'Suivi pédagogique et évaluation' },
  { ar: 'تسوية إدارية وملف التسجيل', fr: 'Régularisation administrative' },
  { ar: 'مناقشة سلوكية ومواظبة التلميذ', fr: 'Assiduité et comportement' },
  { ar: 'متابعة صحية / غذائية خاصة', fr: 'Suivi médical / alimentaire' },
];

const CONTRACT_LABEL_AR: Record<string, string> = {
  permanent: 'عقد غير محدد المدة (CDI)',
  fixed: 'عقد محدد المدة (CDD)',
  intern: 'عقد تربص وتكوين',
};

const CONTRACT_LABEL_FR: Record<string, string> = {
  permanent: 'Contrat à durée indéterminée (CDI)',
  fixed: 'Contrat à durée déterminée (CDD)',
  intern: 'Convention de stage',
};

function estimateBirthDate(ageYears: number): string {
  const year = 2026 - Math.max(2, ageYears);
  return `${year}-05-14`;
}

function addDaysIso(baseIso: string, days: number): string {
  const d = new Date(`${baseIso}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return TODAY_ISO;
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

function buildReferenceNumber(
  docType: OfficialDocType,
  schoolCode: string,
  entityId: string
): string {
  const meta = DOC_META[docType];
  const digits = entityId.replace(/\D/g, '').slice(-3).padStart(3, '0');
  return `${schoolCode}/${meta.code}/2026-${digits}`;
}

export const OfficialDocumentModal: React.FC<OfficialDocumentModalProps> = ({
  payload,
  onClose,
  school,
  classes,
  staffLogs,
  lang,
}) => {
  const [docLang, setDocLang] = useState<DocLangMode>(lang === 'fr' ? 'fr' : 'ar');
  const [step, setStep] = useState<'form' | 'preview'>('preview');
  const [showCustomizeBar, setShowCustomizeBar] = useState(false);
  const [includeStamp, setIncludeStamp] = useState(true);

  // Common editable administrative details
  const [issueDate, setIssueDate] = useState(TODAY_ISO);
  const [academicYear, setAcademicYear] = useState('2025/2026');
  const [studentBirthDate, setStudentBirthDate] = useState('2021-05-14');

  // Convocation
  const [meetingDate, setMeetingDate] = useState(addDaysIso(TODAY_ISO, 2));
  const [meetingTime, setMeetingTime] = useState('10:00');
  const [meetingReasonAr, setMeetingReasonAr] = useState(CONVOCATION_PRESETS[0].ar);
  const [meetingReasonFr, setMeetingReasonFr] = useState(CONVOCATION_PRESETS[0].fr);

  // Activity Authorization
  const [activityTitleAr, setActivityTitleAr] = useState(
    'خرجة تربوية إلى حديقة التجارب والحياة الطبيعية'
  );
  const [activityTitleFr, setActivityTitleFr] = useState(
    'Sortie éducative au Jardin d’Essai'
  );
  const [activityDate, setActivityDate] = useState(addDaysIso(TODAY_ISO, 7));
  const [activityTime, setActivityTime] = useState('08:30 — 15:00');
  const [activityPlaceAr, setActivityPlaceAr] = useState(school.wilayaAr);
  const [activityPlaceFr, setActivityPlaceFr] = useState(school.wilayaFr);

  // Medical Referral
  const [medicalReasonAr, setMedicalReasonAr] = useState(
    'فحص طبي دوري روتيني ومراقبة النمو والصحة المدرسية'
  );
  const [medicalReasonFr, setMedicalReasonFr] = useState(
    'Visite médicale périodique de contrôle et suivi scolaire'
  );

  // Payslip
  const [selectedMonthKey, setSelectedMonthKey] = useState('2026-12');
  const [allowanceDZD, setAllowanceDZD] = useState('5000');
  const [deductionOverride, setDeductionOverride] = useState<string | null>(null);
  const [applyCnas, setApplyCnas] = useState(false);

  // Absence notice
  const [absenceDatesCustom, setAbsenceDatesCustom] = useState('');
  const [justifyHours, setJustifyHours] = useState('48');

  // Administrative inquiry
  const [inquirySubjectAr, setInquirySubjectAr] = useState(
    'عدم الالتزام بتوقيت الدخول اليومي دون إشعار مسبق للإدارة'
  );
  const [inquirySubjectFr, setInquirySubjectFr] = useState(
    'Retards répétés à la prise de poste sans justificatif préalable'
  );
  const [incidentDate, setIncidentDate] = useState(TODAY_ISO);
  const [responseDeadline, setResponseDeadline] = useState(addDaysIso(TODAY_ISO, 3));

  const student = payload?.student;
  const staffMember = payload?.staffMember;
  const docType = payload?.docType;

  // Derive actual absent days from staffLogs for the selected month
  const staffMonthStats = useMemo(() => {
    if (!staffMember) return { absentDates: [] as string[], leaveDates: [] as string[], workingDays: 22 };
    const monthMeta = ACADEMIC_MONTHS.find((m) => m.key === selectedMonthKey);
    const key = getStaffMonthLogKey(staffMember.id, selectedMonthKey);
    const entries = staffLogs[key] ?? generateStaffMonthEntries(staffMember, selectedMonthKey);
    const absentDates = entries.filter((e) => e.status === 'absent').map((e) => e.date);
    const leaveDates = entries.filter((e) => e.status === 'leave').map((e) => e.date);
    return {
      absentDates,
      leaveDates,
      workingDays: monthMeta?.workingDays ?? 22,
    };
  }, [staffMember, staffLogs, selectedMonthKey]);

  // Reset form defaults whenever a new document is opened
  useEffect(() => {
    if (!payload) return;
    const meta = DOC_META[payload.docType];
    setStep(meta.needsInitialForm ? 'form' : 'preview');
    setShowCustomizeBar(false);
    setDocLang(lang === 'fr' ? 'fr' : 'ar');
    setIssueDate(TODAY_ISO);
    setAcademicYear('2025/2026');
    setDeductionOverride(null);
    setAbsenceDatesCustom('');
    if (payload.monthKey) {
      setSelectedMonthKey(payload.monthKey);
    } else {
      setSelectedMonthKey('2026-12');
    }
    if (payload.payrollSnapshot) {
      setAllowanceDZD('0');
    }
    if (payload.student) {
      setStudentBirthDate(payload.student.birthDate || estimateBirthDate(payload.student.ageYears));
      setActivityPlaceAr(payload.student.wilayaAr || school.wilayaAr);
      setActivityPlaceFr(payload.student.wilayaFr || school.wilayaFr);
    }
    if (payload.docType === 'convocation') {
      setMeetingDate(addDaysIso(TODAY_ISO, 2));
      setMeetingTime('10:00');
      setMeetingReasonAr(CONVOCATION_PRESETS[0].ar);
      setMeetingReasonFr(CONVOCATION_PRESETS[0].fr);
    }
    if (payload.docType === 'administrative_inquiry') {
      setIncidentDate(TODAY_ISO);
      setResponseDeadline(addDaysIso(TODAY_ISO, 3));
    }
  }, [payload, lang, school.wilayaAr, school.wilayaFr]);

  if (!payload || !docType) return null;

  const meta = DOC_META[docType];
  const entityId = student?.id ?? staffMember?.id ?? '001';
  const refNo = buildReferenceNumber(docType, school.code, entityId);
  const studentClass = student ? classes.find((c) => c.id === student.classId) : undefined;
  const selectedMonthMeta =
    ACADEMIC_MONTHS.find((m) => m.key === selectedMonthKey) ?? ACADEMIC_MONTHS[3];

  // Payslip math (uses immutable snapshot when printing an archived past month)
  const snap = payload.payrollSnapshot;
  const baseSalary = snap ? snap.baseSalary : staffMember?.monthlySalary ?? 0;
  const allowances = Math.max(0, Number(allowanceDZD) || 0);
  const dailyRate = Math.round(baseSalary / Math.max(1, staffMonthStats.workingDays));
  const savedAbsenceDed = staffMember?.absenceDeduction?.amount;
  const autoDeduction = snap
    ? snap.deductionAmount
    : typeof savedAbsenceDed === 'number' && savedAbsenceDed > 0
    ? savedAbsenceDed
    : staffMonthStats.absentDates.length * dailyRate;
  const absenceDeduction =
    deductionOverride !== null ? Math.max(0, Number(deductionOverride) || 0) : autoDeduction;
  const grossSalary = baseSalary + allowances;
  const cnasDeduction = applyCnas ? Math.round(grossSalary * 0.09) : 0;
  const netPayable = snap && deductionOverride === null && allowances === 0 && !applyCnas
    ? snap.netSalary
    : Math.max(0, grossSalary - absenceDeduction - cnasDeduction);

  const effectiveAbsenceDates = absenceDatesCustom.trim()
    ? absenceDatesCustom.trim()
    : staffMonthStats.absentDates.length > 0
    ? staffMonthStats.absentDates.map((d) => formatShortDate(d, docLang === 'fr' ? 'fr' : 'ar')).join(' ، ')
    : formatShortDate(TODAY_ISO, docLang === 'fr' ? 'fr' : 'ar');

  const showAr = docLang === 'ar' || docLang === 'bi';
  const showFr = docLang === 'fr' || docLang === 'bi';
  const primaryDir = docLang === 'fr' ? 'ltr' : 'rtl';
  const uiInputCls =
    'w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#0D9488] outline-none transition-colors';

  const renderQuickForm = (isInlineCustomize: boolean) => {
    const content = (
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        {/* School Certificate fields */}
        {docType === 'school_certificate' && (
          <>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'السنة الدراسية' : 'Année scolaire'}
              </span>
              <select
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className={uiInputCls}
              >
                <option value="2025/2026">2025/2026</option>
                <option value="2026/2027">2026/2027</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'تاريخ ميلاد التلميذ' : 'Date de naissance'}
              </span>
              <input
                type="date"
                value={studentBirthDate}
                onChange={(e) => setStudentBirthDate(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
          </>
        )}

        {/* Convocation fields */}
        {docType === 'convocation' && (
          <>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'تاريخ الموعد *' : 'Date du rendez-vous *'}
              </span>
              <input
                type="date"
                value={meetingDate}
                onChange={(e) => setMeetingDate(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'توقيت الاستقبال *' : 'Heure *'}
              </span>
              <input
                type="time"
                value={meetingTime}
                onChange={(e) => setMeetingTime(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <div className="sm:col-span-2 space-y-1.5">
              <span className="text-xs font-bold text-slate-700 block">
                {lang === 'ar' ? 'سبب الاستدعاء (اختيار سريع أو كتابة مخصصة)' : 'Motif de la convocation'}
              </span>
              <div className="flex flex-wrap gap-1.5">
                {CONVOCATION_PRESETS.map((p) => (
                  <button
                    key={p.ar}
                    type="button"
                    onClick={() => {
                      setMeetingReasonAr(p.ar);
                      setMeetingReasonFr(p.fr);
                    }}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold border transition-all ${
                      meetingReasonAr === p.ar
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                        : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0D9488]'
                    }`}
                  >
                    {lang === 'ar' ? p.ar : p.fr}
                  </button>
                ))}
              </div>
              <input
                type="text"
                dir="rtl"
                value={meetingReasonAr}
                onChange={(e) => setMeetingReasonAr(e.target.value)}
                placeholder="سبب الاستدعاء بالعربية"
                className={`${uiInputCls} mt-1.5`}
              />
              {showFr && (
                <input
                  type="text"
                  dir="ltr"
                  value={meetingReasonFr}
                  onChange={(e) => setMeetingReasonFr(e.target.value)}
                  placeholder="Motif en français"
                  className={uiInputCls}
                />
              )}
            </div>
          </>
        )}

        {/* Activity Authorization fields */}
        {docType === 'activity_authorization' && (
          <>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'عنوان النشاط أو الخرجة (عربي)' : 'Titre de la sortie / activité (AR)'}
              </span>
              <input
                type="text"
                dir="rtl"
                value={activityTitleAr}
                onChange={(e) => setActivityTitleAr(e.target.value)}
                className={uiInputCls}
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'عنوان النشاط (فرنسي - اختياري)' : 'Titre de l’activité (FR)'}
              </span>
              <input
                type="text"
                dir="ltr"
                value={activityTitleFr}
                onChange={(e) => setActivityTitleFr(e.target.value)}
                className={uiInputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'تاريخ النشاط' : 'Date de la sortie'}
              </span>
              <input
                type="date"
                value={activityDate}
                onChange={(e) => setActivityDate(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'التوقيت (الذهاب — العودة)' : 'Horaires'}
              </span>
              <input
                type="text"
                dir="ltr"
                value={activityTime}
                onChange={(e) => setActivityTime(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'المكان / الوجهة' : 'Lieu / Destination'}
              </span>
              <input
                type="text"
                value={lang === 'ar' ? activityPlaceAr : activityPlaceFr}
                onChange={(e) => {
                  if (lang === 'ar') setActivityPlaceAr(e.target.value);
                  else setActivityPlaceFr(e.target.value);
                }}
                className={uiInputCls}
              />
            </label>
          </>
        )}

        {/* Medical Referral fields */}
        {docType === 'medical_referral' && (
          <>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'تاريخ ميلاد التلميذ' : 'Date de naissance'}
              </span>
              <input
                type="date"
                value={studentBirthDate}
                onChange={(e) => setStudentBirthDate(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'موضوع / سبب الفحص' : 'Motif de la visite'}
              </span>
              <input
                type="text"
                value={lang === 'ar' ? medicalReasonAr : medicalReasonFr}
                onChange={(e) => {
                  if (lang === 'ar') setMedicalReasonAr(e.target.value);
                  else setMedicalReasonFr(e.target.value);
                }}
                className={uiInputCls}
              />
            </label>
          </>
        )}

        {/* Payslip fields */}
        {docType === 'payslip' && (
          <>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'الشهر المعني' : 'Mois de paie'}
              </span>
              <select
                value={selectedMonthKey}
                onChange={(e) => {
                  setSelectedMonthKey(e.target.value);
                  setDeductionOverride(null);
                }}
                className={uiInputCls}
              >
                {ACADEMIC_MONTHS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {lang === 'ar' ? m.labelAr : m.labelFr}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'المنح والتعويضات (دج)' : 'Primes & indemnités (DZD)'}
              </span>
              <input
                type="number"
                step={500}
                dir="ltr"
                value={allowanceDZD}
                onChange={(e) => setAllowanceDZD(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar'
                  ? `خصم الغيابات (${staffMonthStats.absentDates.length} أيام غياب مسجلة)`
                  : `Retenue absences (${staffMonthStats.absentDates.length} j)`}
              </span>
              <input
                type="number"
                step={500}
                dir="ltr"
                value={deductionOverride ?? String(autoDeduction)}
                onChange={(e) => setDeductionOverride(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="flex items-center gap-2.5 pt-5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={applyCnas}
                onChange={(e) => setApplyCnas(e.target.checked)}
                className="w-4 h-4 accent-[#0D9488] rounded"
              />
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'احتساب اشتراك CNAS (9%)' : 'Appliquer cotisation CNAS (9%)'}
              </span>
            </label>
          </>
        )}

        {/* Absence Notice fields */}
        {docType === 'absence_notice' && (
          <>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'الشهر المرجعي' : 'Mois de référence'}
              </span>
              <select
                value={selectedMonthKey}
                onChange={(e) => setSelectedMonthKey(e.target.value)}
                className={uiInputCls}
              >
                {ACADEMIC_MONTHS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {lang === 'ar' ? m.labelAr : m.labelFr}
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'مهلة تقديم التبرير (ساعة)' : 'Délai justificatif (h)'}
              </span>
              <input
                type="number"
                dir="ltr"
                value={justifyHours}
                onChange={(e) => setJustifyHours(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar'
                  ? 'تواريخ الغياب (تُملأ تلقائياً من السجل ويمكن تعديلها)'
                  : 'Dates d’absence (auto-remplies, modifiables)'}
              </span>
              <input
                type="text"
                value={absenceDatesCustom}
                onChange={(e) => setAbsenceDatesCustom(e.target.value)}
                placeholder={effectiveAbsenceDates}
                className={uiInputCls}
              />
            </label>
          </>
        )}

        {/* Administrative Inquiry fields */}
        {docType === 'administrative_inquiry' && (
          <>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'موضوع / سبب الاستفسار الإداري *' : 'Objet / motif de la demande *'}
              </span>
              <textarea
                rows={2}
                dir="rtl"
                value={inquirySubjectAr}
                onChange={(e) => setInquirySubjectAr(e.target.value)}
                className="w-full p-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-[#0D9488] outline-none resize-none"
              />
            </label>
            <label className="space-y-1 sm:col-span-2">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'الموضوع بالفرنسية (اختياري)' : 'Objet en français'}
              </span>
              <input
                type="text"
                dir="ltr"
                value={inquirySubjectFr}
                onChange={(e) => setInquirySubjectFr(e.target.value)}
                className={uiInputCls}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'تاريخ الواقعة' : 'Date des faits'}
              </span>
              <input
                type="date"
                value={incidentDate}
                onChange={(e) => setIncidentDate(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'آخر أجل للرد الكتابي' : 'Date limite de réponse'}
              </span>
              <input
                type="date"
                value={responseDeadline}
                onChange={(e) => setResponseDeadline(e.target.value)}
                className={`${uiInputCls} tabular-nums`}
              />
            </label>
          </>
        )}

        {/* Common issue date */}
        <label className="space-y-1">
          <span className="text-xs font-bold text-slate-700">
            {lang === 'ar' ? 'تاريخ الإصدار' : 'Date d’émission'}
          </span>
          <input
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            className={`${uiInputCls} tabular-nums`}
          />
        </label>

        {isInlineCustomize && (
          <label className="flex items-center gap-2.5 pt-5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={includeStamp}
              onChange={(e) => setIncludeStamp(e.target.checked)}
              className="w-4 h-4 accent-[#1E3A8A] rounded"
            />
            <span className="text-xs font-bold text-slate-700">
              {lang === 'ar' ? 'إظهار ختم الإدارة الرقمي' : 'Afficher le cachet numérique'}
            </span>
          </label>
        )}
      </div>
    );

    return content;
  };

  const renderStudentBody = (st: Student) => {
    const classNameAr = studentClass?.nameAr ?? st.classId;
    const classNameFr = studentClass?.nameFr ?? st.classId;

    if (docType === 'school_certificate') {
      return (
        <div className="space-y-6">
          {showAr && (
            <div dir="rtl" className="space-y-4 text-[15px] leading-9 text-slate-800">
              <p>
                يشهد مدير مؤسسة <strong>{school.nameAr}</strong>، الكائن مقرها بـ{' '}
                <strong>{school.addressAr}</strong>، ولاية <strong>{school.wilayaAr}</strong>، أن
                التلميذ(ة):
              </p>
              <div className="rounded-xl border border-[#1E3A8A]/25 bg-slate-50/90 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-slate-500 block text-xs">الاسم واللقب الكامل</span>
                  <strong className="text-base text-[#1E3A8A]">{st.fullNameAr}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">تاريخ الميلاد</span>
                  <strong className="tabular-nums">{formatShortDate(studentBirthDate, 'ar')}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">المستوى / الفوج التربوي</span>
                  <strong>{classNameAr}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">السنة الدراسية</span>
                  <strong className="tabular-nums">{academicYear}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">اسم ولي الأمر</span>
                  <strong>{st.parentNameAr}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block text-xs">الرقم التعريفي للتلميذ</span>
                  <strong dir="ltr" className="font-mono text-xs inline-block text-[#1E3A8A]">
                    {getStudentOfficialId(st)}
                  </strong>
                </div>
              </div>
              <p>
                مسجل(ة) بصفة منتظمة وحاضر(ة) لمتابعة الدراسة بمؤسستنا خلال السنة الدراسية{' '}
                <strong className="tabular-nums">{academicYear}</strong>.
              </p>
              <p className="text-sm text-slate-600">
                سُلّمت هذه الشهادة للمعني(ة) بالأمر بناءً على طلب ولي أمره لاستعمالها فيما يسمح به
                القانون.
              </p>
            </div>
          )}

          {showFr && (
            <div
              dir="ltr"
              className={`space-y-3 text-sm leading-7 text-slate-700 ${
                showAr ? 'pt-5 border-t border-slate-200' : ''
              }`}
            >
              <p>
                Le Directeur de l’établissement <strong>{school.nameFr}</strong>, sis à{' '}
                <strong>{school.addressFr}</strong>, wilaya de <strong>{school.wilayaFr}</strong>,
                certifie que l’élève :
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <span className="text-slate-500 block">Nom et prénom</span>
                  <strong className="text-sm text-[#1E3A8A]">{st.fullNameFr}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">N° d’identification</span>
                  <strong className="font-mono text-[#1E3A8A]">{getStudentOfficialId(st)}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Date de naissance</span>
                  <strong className="tabular-nums">{formatShortDate(studentBirthDate, 'fr')}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Classe / Groupe</span>
                  <strong>{classNameFr}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Année scolaire</span>
                  <strong className="tabular-nums">{academicYear}</strong>
                </div>
              </div>
              <p>
                est régulièrement inscrit(e) et poursuit sa scolarité au sein de notre
                établissement pour l’année scolaire <strong>{academicYear}</strong>. La présente
                attestation est délivrée pour servir et valoir ce que de droit.
              </p>
            </div>
          )}
        </div>
      );
    }

    if (docType === 'convocation') {
      return (
        <div className="space-y-6">
          {showAr && (
            <div dir="rtl" className="space-y-4 text-[15px] leading-8 text-slate-800">
              <p>
                إلى السيد(ة) ولي أمر التلميذ(ة): <strong>{st.parentNameAr}</strong>
              </p>
              <p>
                ليكن في علمكم أنه يرجى منكم التفضل بالحضور إلى إدارة المؤسسة{' '}
                <strong>({school.nameAr})</strong> بخصوص ابنكم/ابنتكم{' '}
                <strong>{st.fullNameAr}</strong>{' '}
                <span dir="ltr" className="font-mono text-xs text-[#1E3A8A] inline-block">
                  ({getStudentOfficialId(st)})
                </span>{' '}
                المسجل(ة) في <strong>{classNameAr}</strong>، وذلك وفق التفاصيل التالية:
              </p>
              <div className="rounded-xl border-2 border-[#1E3A8A]/20 bg-slate-50 p-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">تاريخ الموعد</span>
                  <strong className="text-[#1E3A8A] tabular-nums">
                    {formatShortDate(meetingDate, 'ar')}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">الساعة</span>
                  <strong className="text-[#0F766E] tabular-nums">{meetingTime}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">المكان</span>
                  <strong>مكتب الإدارة</strong>
                </div>
                <div className="sm:col-span-3 pt-2 border-t border-slate-200">
                  <span className="text-xs text-slate-500 block">موضوع الاستدعاء</span>
                  <strong className="text-slate-900">{meetingReasonAr}</strong>
                </div>
              </div>
              <p className="text-sm text-slate-600">
                إن حضوركم في الموعد المحدد يُعد أمراً بالغ الأهمية لمصلحة التلميذ(ة). وفي حال تعذر
                الحضور يرجى إبلاغ الإدارة مسبقاً على الرقم:{' '}
                <strong dir="ltr" className="tabular-nums">
                  {school.phone}
                </strong>
                .
              </p>
            </div>
          )}

          {showFr && (
            <div
              dir="ltr"
              className={`space-y-3 text-sm leading-7 text-slate-700 ${
                showAr ? 'pt-5 border-t border-slate-200' : ''
              }`}
            >
              <p>
                À l’attention de M./Mme <strong>{st.parentNameFr}</strong>, tuteur de l’élève{' '}
                <strong>{st.fullNameFr}</strong>{' '}
                <span className="font-mono text-xs text-[#1E3A8A]">({getStudentOfficialId(st)})</span>{' '}
                ({classNameFr}).
              </p>
              <p>
                Nous vous prions de bien vouloir vous présenter à la direction de{' '}
                <strong>{school.nameFr}</strong> le{' '}
                <strong className="tabular-nums">{formatShortDate(meetingDate, 'fr')}</strong> à{' '}
                <strong className="tabular-nums">{meetingTime}</strong>.
              </p>
              <p className="rounded-lg bg-slate-50 border border-slate-200 px-3.5 py-2.5 text-xs">
                <strong>Motif :</strong> {meetingReasonFr}
              </p>
            </div>
          )}
        </div>
      );
    }

    if (docType === 'activity_authorization') {
      return (
        <div className="space-y-5">
          {showAr && (
            <div dir="rtl" className="space-y-3.5 text-[14.5px] leading-8 text-slate-800">
              <p>
                تعتزم إدارة <strong>{school.nameAr}</strong> تنظيم نشاط / خرجة تربوية لفائدة
                تلاميذ <strong>{classNameAr}</strong> تحت عنوان:
              </p>
              <div className="rounded-xl border border-[#0D9488]/30 bg-[#F0FDFA] p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div className="sm:col-span-2">
                  <span className="text-xs text-[#0F766E] font-bold block">عنوان النشاط / الخرجة</span>
                  <strong className="text-base text-slate-900">{activityTitleAr}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">التاريخ</span>
                  <strong className="tabular-nums">{formatShortDate(activityDate, 'ar')}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">التوقيت</span>
                  <strong dir="ltr" className="tabular-nums inline-block">
                    {activityTime}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">المكان</span>
                  <strong>{activityPlaceAr}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">التلميذ(ة) المعني(ة)</span>
                  <strong>{st.fullNameAr}</strong>
                  <span dir="ltr" className="block font-mono text-[11px] text-[#1E3A8A] mt-0.5 text-start">
                    {getStudentOfficialId(st)}
                  </span>
                </div>
              </div>
              <p className="text-xs text-slate-600">
                يرجى ملء القسيمة أدناه وإعادتها موقّعة إلى الإدارة قبل موعد الخرجة. لا يُسمح بمشاركة
                أي تلميذ دون ترخيص خطي من ولي الأمر.
              </p>
            </div>
          )}

          {showFr && (
            <div
              dir="ltr"
              className={`space-y-2.5 text-xs leading-6 text-slate-700 ${
                showAr ? 'pt-3 border-t border-slate-200' : ''
              }`}
            >
              <p>
                <strong>{school.nameFr}</strong> organise : <strong>{activityTitleFr}</strong> le{' '}
                <strong className="tabular-nums">{formatShortDate(activityDate, 'fr')}</strong> (
                {activityTime}) — Lieu : <strong>{activityPlaceFr}</strong>. Élève :{' '}
                <strong>{st.fullNameFr}</strong> ({classNameFr}).
              </p>
            </div>
          )}

          {/* Cut-off Parent Consent Box */}
          <div className="border-t-2 border-dashed border-slate-400 pt-4 mt-2">
            <p className="text-center text-xs font-extrabold text-[#1E3A8A] mb-3">
              {showAr ? 'قسيمة موافقة وتصريح ولي الأمر' : 'COUPON D’AUTORISATION PARENTALE'}
              {docLang === 'bi' ? ' / AUTORISATION PARENTALE' : ''}
            </p>
            <div className="rounded-xl border border-slate-300 p-4 space-y-3 bg-white text-xs">
              <p dir={primaryDir} className="leading-7 text-slate-800">
                {docLang === 'fr' ? (
                  <>
                    Je soussigné(e) <strong>{st.parentNameFr}</strong>, parent/tuteur de{' '}
                    <strong>{st.fullNameFr}</strong> ({classNameFr}), téléphone{' '}
                    <strong className="tabular-nums">{st.parentPhone}</strong> :
                  </>
                ) : (
                  <>
                    أنا الممضي(ة) أسفله السيد(ة) <strong>{st.parentNameAr}</strong>، ولي أمر
                    التلميذ(ة) <strong>{st.fullNameAr}</strong> ({classNameAr})، رقم الهاتف:{' '}
                    <strong dir="ltr" className="tabular-nums">
                      {st.parentPhone}
                    </strong>
                    :
                  </>
                )}
              </p>
              <div className="flex flex-wrap gap-6 font-bold text-slate-800 pt-1">
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 rounded border-2 border-slate-500 inline-block" />
                  <span>
                    {docLang === 'fr' ? 'J’autorise la participation' : 'أوافق على مشاركة ابني/ابنتي'}
                  </span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-4 h-4 rounded border-2 border-slate-500 inline-block" />
                  <span>
                    {docLang === 'fr' ? 'Je n’autorise pas' : 'لا أوافق على المشاركة'}
                  </span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-6 pt-4 text-center text-[11px] text-slate-500">
                <div>
                  <p className="font-bold text-slate-700">
                    {docLang === 'fr' ? 'Date' : 'التاريخ'}
                  </p>
                  <p className="mt-5 border-t border-dotted border-slate-400 pt-1">
                    .... / .... / 2026
                  </p>
                </div>
                <div>
                  <p className="font-bold text-slate-700">
                    {docLang === 'fr' ? 'Signature du parent' : 'توقيع ولي الأمر'}
                  </p>
                  <p className="mt-5 border-t border-dotted border-slate-400 pt-1">
                    {docLang === 'fr' ? st.parentNameFr : st.parentNameAr}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      );
    }

    // medical_referral
    return (
      <div className="space-y-5">
        {showAr && (
          <div dir="rtl" className="space-y-4 text-[14.5px] leading-8 text-slate-800">
            <p>
              إلى السيد(ة) طبيب <strong>وحدة الكشف والمتابعة الصحية المدرسية / الطبيب المعالج</strong>
              ، تحية طيبة وبعد:
            </p>
            <p>
              تُحيل إليكم إدارة مؤسسة <strong>{school.nameAr}</strong> التلميذ(ة) المبيّن هويته(ا)
              أدناه قصد إجراء فحص طبي وتقديم التوجيه الصحي المناسب:
            </p>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">الاسم واللقب</span>
                <strong className="text-[#1E3A8A]">{st.fullNameAr}</strong>
                <span dir="ltr" className="block font-mono text-[11px] text-slate-500 mt-0.5 text-start">
                  ID: {getStudentOfficialId(st)}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">تاريخ الميلاد / العمر</span>
                <strong className="tabular-nums">
                  {formatShortDate(studentBirthDate, 'ar')} ({st.ageYears} سنوات)
                </strong>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">الفوج التربوي</span>
                <strong>{classNameAr}</strong>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">هاتف ولي الأمر</span>
                <strong dir="ltr" className="tabular-nums inline-block">
                  {st.parentPhone}
                </strong>
              </div>
              <div className="sm:col-span-2 pt-2 border-t border-slate-200">
                <span className="text-xs text-slate-500 block">سبب الإحالة</span>
                <strong>{medicalReasonAr}</strong>
              </div>
            </div>
            {(st.allergiesAr || st.allergiesFr) && (
              <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 flex items-center gap-2 text-xs font-bold text-red-800">
                <AlertTriangle className="w-4 h-4 shrink-0" />
                <span>
                  تنبيه حساسية مسجلة في الملف الصحي: {st.allergiesAr || st.allergiesFr}
                </span>
              </div>
            )}
          </div>
        )}

        {showFr && (
          <div
            dir="ltr"
            className={`space-y-2.5 text-xs leading-6 text-slate-700 ${
              showAr ? 'pt-3 border-t border-slate-200' : ''
            }`}
          >
            <p>
              <strong>{school.nameFr}</strong> oriente l’élève <strong>{st.fullNameFr}</strong> (
              {classNameFr}, né(e) le {formatShortDate(studentBirthDate, 'fr')}) vers l’Unité de
              Dépistage et de Suivi Médical pour : <strong>{medicalReasonFr}</strong>.
            </p>
            {st.allergiesFr && (
              <p className="text-red-700 font-bold">
                Allergie signalée : {st.allergiesFr}
              </p>
            )}
          </div>
        )}

        {/* Doctor Observation Return Box */}
        <div className="rounded-xl border border-slate-300 p-4 space-y-3 bg-white">
          <p className="text-xs font-extrabold text-[#0F766E]">
            {docLang === 'fr'
              ? 'Avis et observations du médecin (à retourner à la direction)'
              : 'ملاحظات وتوصيات الطبيب الفاحص (تُعاد إلى الإدارة)'}
          </p>
          <div className="space-y-4 pt-1">
            <div className="border-b border-dotted border-slate-400 h-4" />
            <div className="border-b border-dotted border-slate-400 h-4" />
            <div className="border-b border-dotted border-slate-400 h-4" />
          </div>
          <div className="flex justify-end pt-2 text-[11px] font-bold text-slate-500">
            <span>{docLang === 'fr' ? 'Cachet et signature du médecin' : 'ختم وتوقيع الطبيب'}</span>
          </div>
        </div>
      </div>
    );
  };

  const renderStaffBody = (m: StaffMember) => {
    const cin = m.nationalId || '— — — — — —';
    const hireDateStr = m.hireDate ?? '2024-09-01';
    const contractKey = m.contractType ?? 'permanent';

    if (docType === 'work_certificate') {
      return (
        <div className="space-y-6">
          {showAr && (
            <div dir="rtl" className="space-y-4 text-[15px] leading-9 text-slate-800">
              <p>
                يشهد مدير مؤسسة <strong>{school.nameAr}</strong>، الكائن مقرها بـ{' '}
                <strong>{school.addressAr}</strong>، ولاية <strong>{school.wilayaAr}</strong>، أن
                السيد(ة):
              </p>
              <div className="rounded-xl border border-[#1E3A8A]/25 bg-slate-50/90 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-xs text-slate-500 block">الاسم واللقب الكامل</span>
                  <strong className="text-base text-[#1E3A8A]">{m.fullNameAr}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">رقم بطاقة التعريف الوطنية (CIN)</span>
                  <strong dir="ltr" className="font-mono inline-block">
                    {cin}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">الوظيفة / الرتبة</span>
                  <strong>{m.roleAr}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">تاريخ أول يوم للتوظيف</span>
                  <strong className="tabular-nums">{formatShortDate(hireDateStr, 'ar')}</strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">الرقم المهني (Matricule)</span>
                  <strong dir="ltr" className="font-mono inline-block text-[#1E3A8A]">
                    {getStaffOfficialId(m)}
                  </strong>
                </div>
                <div>
                  <span className="text-xs text-slate-500 block">طبيعة علاقة العمل</span>
                  <strong>{CONTRACT_LABEL_AR[contractKey]}</strong>
                </div>
              </div>
              <p>
                يشتغل / تشتغل بمؤسستنا بصفة فعلية ومستمرة إلى غاية تاريخ تحرير هذه الشهادة، وقد
                سُلّمت للمعني(ة) بالأمر بناءً على طلبه(ا) للاستظهار بها عند الاقتضاء وفيما يسمح به
                القانون.
              </p>
            </div>
          )}

          {showFr && (
            <div
              dir="ltr"
              className={`space-y-3 text-sm leading-7 text-slate-700 ${
                showAr ? 'pt-5 border-t border-slate-200' : ''
              }`}
            >
              <p>
                Le Directeur de <strong>{school.nameFr}</strong>, sis à{' '}
                <strong>{school.addressFr}</strong> ({school.wilayaFr}), atteste que M./Mme :
              </p>
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <div>
                  <span className="text-slate-500 block">Nom et prénom</span>
                  <strong className="text-sm text-[#1E3A8A]">{m.fullNameFr}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">N° CIN</span>
                  <strong className="font-mono">{cin}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Fonction / Poste</span>
                  <strong>{m.roleFr}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Date de recrutement</span>
                  <strong className="tabular-nums">{formatShortDate(hireDateStr, 'fr')}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Matricule Employé</span>
                  <strong className="font-mono text-[#1E3A8A]">{getStaffOfficialId(m)}</strong>
                </div>
                <div>
                  <span className="text-slate-500 block">Type de contrat</span>
                  <strong>{CONTRACT_LABEL_FR[contractKey]}</strong>
                </div>
              </div>
              <p>
                est effectivement employé(e) au sein de notre établissement à ce jour. La présente
                attestation est délivrée à l’intéressé(e) pour servir et valoir ce que de droit.
              </p>
            </div>
          )}
        </div>
      );
    }

    if (docType === 'payslip') {
      return (
        <div className="space-y-5" dir={primaryDir}>
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
            <div className="col-span-2">
              <span className="text-slate-500 block">
                {docLang === 'fr' ? 'Employé(e)' : 'الموظف(ة)'}
              </span>
              <strong className="text-sm text-[#1E3A8A] block">
                {docLang === 'fr' ? m.fullNameFr : m.fullNameAr}
              </strong>
              <span dir="ltr" className="font-mono text-[11px] font-bold text-[#0F766E] inline-block mt-0.5">
                {getStaffOfficialId(m)}
              </span>
            </div>
            <div>
              <span className="text-slate-500 block">
                {docLang === 'fr' ? 'Fonction' : 'الوظيفة'}
              </span>
              <strong>{docLang === 'fr' ? m.roleFr : m.roleAr}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">
                {docLang === 'fr' ? 'Période' : 'الشهر المعني'}
              </span>
              <strong className="text-[#0F766E]">
                {docLang === 'fr' ? selectedMonthMeta.labelFr : selectedMonthMeta.labelAr}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">N° CIN</span>
              <strong dir="ltr" className="font-mono inline-block">
                {cin}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">
                {docLang === 'fr' ? 'Date embauche' : 'تاريخ التوظيف'}
              </span>
              <strong className="tabular-nums">
                {formatShortDate(hireDateStr, docLang === 'fr' ? 'fr' : 'ar')}
              </strong>
            </div>
            <div>
              <span className="text-slate-500 block">
                {docLang === 'fr' ? 'Jours ouvrés' : 'أيام العمل'}
              </span>
              <strong className="tabular-nums">{staffMonthStats.workingDays}</strong>
            </div>
            <div>
              <span className="text-slate-500 block">
                {docLang === 'fr' ? 'Statut' : 'حالة الدفع'}
              </span>
              <strong className={(snap?.salaryStatus ?? m.salaryStatus) === 'paid' ? 'text-[#0F766E]' : 'text-[#B45309]'}>
                {(snap?.salaryStatus ?? m.salaryStatus) === 'paid'
                  ? docLang === 'fr'
                    ? 'Payé'
                    : 'تم الصرف'
                  : docLang === 'fr'
                  ? 'En attente'
                  : 'قيد المعالجة'}
              </strong>
            </div>
          </div>

          <div className="rounded-xl border border-slate-300 overflow-hidden">
            <table className="w-full text-xs sm:text-sm">
              <thead>
                <tr className="bg-[#1E3A8A] text-white">
                  <th className="py-2.5 px-4 text-start font-bold">
                    {docLang === 'fr' ? 'Désignation / Rubrique' : 'البند / البيان'}
                  </th>
                  <th className="py-2.5 px-3 text-center font-bold">
                    {docLang === 'fr' ? 'Base' : 'الأساس'}
                  </th>
                  <th className="py-2.5 px-4 text-end font-bold">
                    {docLang === 'fr' ? 'Gains (+)' : 'المستحقات (+)'}
                  </th>
                  <th className="py-2.5 px-4 text-end font-bold">
                    {docLang === 'fr' ? 'Retenues (−)' : 'الاقتطاعات (−)'}
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 bg-white">
                <tr>
                  <td className="py-2.5 px-4 font-bold text-slate-900">
                    {docLang === 'fr' ? 'Salaire de base' : 'الأجر القاعدي الشهري'}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums">
                    {staffMonthStats.workingDays} {docLang === 'fr' ? 'j' : 'يوم'}
                  </td>
                  <td className="py-2.5 px-4 text-end font-bold tabular-nums text-slate-900">
                    {formatDZD(baseSalary, docLang === 'fr' ? 'fr' : 'ar')}
                  </td>
                  <td className="py-2.5 px-4 text-end text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">
                    {docLang === 'fr'
                      ? 'Primes & indemnités (transport / rendement)'
                      : 'المنح والتعويضات (النقل والمردودية)'}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-500">
                    {docLang === 'fr' ? 'Forfait' : 'جزافي'}
                  </td>
                  <td className="py-2.5 px-4 text-end font-semibold tabular-nums text-[#0F766E]">
                    {allowances > 0 ? formatDZD(allowances, docLang === 'fr' ? 'fr' : 'ar') : '—'}
                  </td>
                  <td className="py-2.5 px-4 text-end text-slate-400">—</td>
                </tr>
                <tr className="bg-slate-50/70">
                  <td className="py-2.5 px-4 font-bold text-slate-800">
                    {docLang === 'fr' ? 'Total Brut' : 'الأجر الإجمالي (Brut)'}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-400">—</td>
                  <td className="py-2.5 px-4 text-end font-extrabold tabular-nums text-[#1E3A8A]">
                    {formatDZD(grossSalary, docLang === 'fr' ? 'fr' : 'ar')}
                  </td>
                  <td className="py-2.5 px-4 text-end text-slate-400">—</td>
                </tr>
                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">
                    {docLang === 'fr' ? 'Retenue pour absences' : 'خصم الغيابات غير المبررة'}
                  </td>
                  <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums">
                    {staffMonthStats.absentDates.length} {docLang === 'fr' ? 'j' : 'يوم'}
                  </td>
                  <td className="py-2.5 px-4 text-end text-slate-400">—</td>
                  <td className="py-2.5 px-4 text-end font-semibold tabular-nums text-red-700">
                    {absenceDeduction > 0
                      ? formatDZD(absenceDeduction, docLang === 'fr' ? 'fr' : 'ar')
                      : '0'}
                  </td>
                </tr>
                {applyCnas && (
                  <tr>
                    <td className="py-2.5 px-4 font-semibold text-slate-800">
                      {docLang === 'fr'
                        ? 'Cotisation Sécurité Sociale (CNAS)'
                        : 'اقتطاع الضمان الاجتماعي (CNAS)'}
                    </td>
                    <td className="py-2.5 px-3 text-center text-slate-500 tabular-nums">9%</td>
                    <td className="py-2.5 px-4 text-end text-slate-400">—</td>
                    <td className="py-2.5 px-4 text-end font-semibold tabular-nums text-red-700">
                      {formatDZD(cnasDeduction, docLang === 'fr' ? 'fr' : 'ar')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="rounded-xl bg-[#F0FDFA] border-2 border-[#0D9488] px-5 py-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-[#0F766E]">
                {docLang === 'fr' ? 'NET À PAYER (DZD)' : 'المبلغ الصافي للدفع (Net à Payer)'}
              </p>
              <p className="text-[11px] text-slate-600">
                {docLang === 'fr'
                  ? `Total retenues : ${formatDZD(absenceDeduction + cnasDeduction, 'fr')}`
                  : `إجمالي الاقتطاعات: ${formatDZD(absenceDeduction + cnasDeduction, 'ar')}`}
              </p>
            </div>
            <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums">
              {formatDZD(netPayable, docLang === 'fr' ? 'fr' : 'ar')}
            </p>
          </div>
        </div>
      );
    }

    if (docType === 'absence_notice') {
      return (
        <div className="space-y-6">
          {showAr && (
            <div dir="rtl" className="space-y-4 text-[15px] leading-8 text-slate-800">
              <p>
                إلى السيد(ة): <strong>{m.fullNameAr}</strong>{' '}
                <span dir="ltr" className="font-mono text-xs text-[#1E3A8A] inline-block">
                  ({getStaffOfficialId(m)})
                </span>{' '}
                — الوظيفة: <strong>{m.roleAr}</strong>
              </p>
              <p>
                تُعلمكم إدارة مؤسسة <strong>{school.nameAr}</strong> أنه تم تسجيل غيابكم عن العمل
                دون إشعار أو مبرر إداري مسبق خلال شهر{' '}
                <strong>{selectedMonthMeta.labelAr}</strong> في التاريخ / التواريخ التالية:
              </p>
              <div className="rounded-xl border-2 border-amber-300 bg-amber-50 p-4 space-y-2 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-bold text-amber-900">تاريخ / تواريخ الغياب المسجلة</span>
                  <span className="text-xs font-extrabold text-red-700 tabular-nums">
                    ({staffMonthStats.absentDates.length > 0 ? staffMonthStats.absentDates.length : 1}{' '}
                    يوم)
                  </span>
                </div>
                <p className="font-extrabold text-slate-900 tabular-nums">{effectiveAbsenceDates}</p>
              </div>
              <p>
                وعليه، يُطلب منكم تقديم تبرير قانوني (شهادة طبية أو مبرر رسمي مقبول) إلى مصالح
                الإدارة في أجل أقصاه <strong className="tabular-nums">{justifyHours} ساعة</strong> من
                تاريخ استلام هذا الإشعار، وذلك تفادياً لتطبيق الإجراءات الإدارية والخصم المالي
                المنصوص عليها في النظام الداخلي للمؤسسة.
              </p>
            </div>
          )}

          {showFr && (
            <div
              dir="ltr"
              className={`space-y-3 text-sm leading-7 text-slate-700 ${
                showAr ? 'pt-5 border-t border-slate-200' : ''
              }`}
            >
              <p>
                À M./Mme <strong>{m.fullNameFr}</strong>{' '}
                <span className="font-mono text-xs text-[#1E3A8A]">({getStaffOfficialId(m)})</span>{' '}
                ({m.roleFr}). La direction de{' '}
                <strong>{school.nameFr}</strong> vous informe qu’une absence non justifiée a été
                constatée le(s) : <strong className="tabular-nums">{effectiveAbsenceDates}</strong>.
              </p>
              <p>
                Vous êtes invité(e) à transmettre un justificatif légal sous{' '}
                <strong>{justifyHours} heures</strong> afin d’éviter toute retenue salariale ou
                mesure disciplinaire conformément au règlement intérieur.
              </p>
            </div>
          )}
        </div>
      );
    }

    // administrative_inquiry
    return (
      <div className="space-y-5">
        {showAr && (
          <div dir="rtl" className="space-y-4 text-[14.5px] leading-8 text-slate-800">
              <p>
                إلى السيد(ة): <strong>{m.fullNameAr}</strong>{' '}
                <span dir="ltr" className="font-mono text-xs text-[#1E3A8A] inline-block">
                  ({getStaffOfficialId(m)})
                </span>{' '}
                — الوظيفة: <strong>{m.roleAr}</strong>
                {m.nationalId ? (
                  <>
                    {' '}
                    — CIN:{' '}
                    <span dir="ltr" className="font-mono text-xs">
                      {m.nationalId}
                    </span>
                  </>
                ) : null}
              </p>
            <p>
              في إطار احترام النظام الداخلي وضوابط العمل المعمول بها داخل مؤسسة{' '}
              <strong>{school.nameAr}</strong>، نُحيطكم علماً بتسجيل التجاوز التالي بتاريخ{' '}
              <strong className="tabular-nums">{formatShortDate(incidentDate, 'ar')}</strong>:
            </p>
            <div className="rounded-xl border border-red-200 bg-red-50/70 p-4 text-sm space-y-1">
              <span className="text-xs font-extrabold text-red-800 block">موضوع الاستفسار</span>
              <p className="font-bold text-slate-900">{inquirySubjectAr}</p>
            </div>
            <p>
              وعليه، نطلب منكم موافاتنا بتوضيح كتابي مفصل وموقّع يشرح أسباب هذا التصرف في أجل أقصاه{' '}
              <strong className="tabular-nums">{formatShortDate(responseDeadline, 'ar')}</strong>،
              مع التذكير بأن عدم الرد ضمن المهلة المحددة يُعد إقراراً بالملاحظة المذكورة.
            </p>
          </div>
        )}

        {showFr && (
          <div
            dir="ltr"
            className={`space-y-2.5 text-xs leading-6 text-slate-700 ${
              showAr ? 'pt-3 border-t border-slate-200' : ''
            }`}
          >
            <p>
              À M./Mme <strong>{m.fullNameFr}</strong>{' '}
              <span className="font-mono text-xs text-[#1E3A8A]">({getStaffOfficialId(m)})</span>{' '}
              ({m.roleFr}). Conformément au règlement
              intérieur de <strong>{school.nameFr}</strong>, veuillez fournir une explication
              écrite avant le{' '}
              <strong className="tabular-nums">{formatShortDate(responseDeadline, 'fr')}</strong>{' '}
              concernant : <strong>{inquirySubjectFr}</strong> (faits du{' '}
              {formatShortDate(incidentDate, 'fr')}).
            </p>
          </div>
        )}

        {/* Employee Written Reply Box */}
        <div className="rounded-xl border border-slate-300 p-4 space-y-3 bg-white">
          <p className="text-xs font-extrabold text-[#1E3A8A]">
            {docLang === 'fr'
              ? 'Réponse écrite et signature de l’intéressé(e)'
              : 'رد الموظف(ة) المعني(ة) الكتابي والتوقيع'}
          </p>
          <div className="space-y-4 pt-1">
            <div className="border-b border-dotted border-slate-400 h-4" />
            <div className="border-b border-dotted border-slate-400 h-4" />
            <div className="border-b border-dotted border-slate-400 h-4" />
          </div>
          <div className="flex items-center justify-between pt-2 text-[11px] text-slate-500">
            <span>{docLang === 'fr' ? 'Date : ..../..../2026' : 'التاريخ: .... / .... / 2026'}</span>
            <span className="font-bold">
              {docLang === 'fr' ? 'Signature' : 'توقيع المعني(ة) بالأمر'}
            </span>
          </div>
        </div>
      </div>
    );
  };

  return (
    <div
      className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-5 print-modal-backdrop animate-fade-in"
      onClick={onClose}
    >
      <style>{`
        @media print {
          @page { size: A4 portrait; margin: 10mm; }
        }
      `}</style>

      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-[880px] max-h-[94vh] flex flex-col rounded-3xl bg-slate-100 shadow-2xl border border-slate-200 overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Control Toolbar (hidden on print) */}
        <div className="bg-white px-4 sm:px-6 py-3.5 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0 no-print">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
              <FileCheck2 className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <h2 className="text-sm sm:text-base font-extrabold text-slate-900 truncate">
                {lang === 'ar' ? meta.titleAr : meta.titleFr}
              </h2>
              <p dir="ltr" className="text-[11px] font-mono text-slate-500 truncate text-start">
                {refNo}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Document Language Toggle */}
            <div className="flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200 text-[11px] font-bold">
              {(
                [
                  { id: 'ar', label: 'عربي' },
                  { id: 'fr', label: 'FR' },
                  { id: 'bi', label: lang === 'ar' ? 'ثنائي' : 'Bilingue' },
                ] as { id: DocLangMode; label: string }[]
              ).map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setDocLang(opt.id)}
                  className={`px-2.5 py-1.5 rounded-lg transition-all ${
                    docLang === opt.id
                      ? 'bg-[#1E3A8A] text-white shadow-2xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            {step === 'preview' && (
              <>
                <button
                  type="button"
                  onClick={() => setShowCustomizeBar((v) => !v)}
                  className={`h-9 px-3 rounded-xl border text-xs font-bold inline-flex items-center gap-1.5 transition-colors ${
                    showCustomizeBar
                      ? 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/30'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <SlidersHorizontal className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">
                    {lang === 'ar' ? 'تعديل البيانات' : 'Personnaliser'}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="h-9 px-4 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] inline-flex items-center gap-1.5 shadow-xs transition-colors"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'طباعة / تحميل PDF' : 'Imprimer / PDF'}</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
              aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer'}
            >
              <X className="w-4.5 h-4.5" />
            </button>
          </div>
        </div>

        {/* Scrollable Workspace */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-4">
          {step === 'form' ? (
            <div className="max-w-2xl mx-auto rounded-2xl bg-white border border-slate-200 shadow-sm p-5 sm:p-6 space-y-5">
              <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                <div>
                  <h3 className="text-base font-extrabold text-[#1E3A8A]">
                    {lang === 'ar'
                      ? `إعداد بيانات: ${meta.titleAr}`
                      : `Préparer : ${meta.titleFr}`}
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {student
                      ? lang === 'ar'
                        ? `التلميذ(ة): ${student.fullNameAr} (${getStudentOfficialId(student)})`
                        : `Élève : ${student.fullNameFr} (${getStudentOfficialId(student)})`
                      : staffMember
                      ? lang === 'ar'
                        ? `الموظف(ة): ${staffMember.fullNameAr} (${getStaffOfficialId(staffMember)})`
                        : `Employé(e) : ${staffMember.fullNameFr} (${getStaffOfficialId(staffMember)})`
                      : ''}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  {lang === 'ar' ? 'خطوة 1 من 2' : 'Étape 1 / 2'}
                </span>
              </div>

              {renderQuickForm(false)}

              <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={onClose}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                  type="button"
                  onClick={() => setStep('preview')}
                  className="h-10 px-6 rounded-xl bg-gradient-to-l from-[#1E3A8A] to-[#0D9488] text-white text-xs sm:text-sm font-bold inline-flex items-center gap-2 shadow-sm hover:opacity-95"
                >
                  <Check className="w-4 h-4" />
                  <span>
                    {lang === 'ar'
                      ? 'إنشاء ومعاينة الوثيقة الرسمية (A4)'
                      : 'Générer l’aperçu officiel (A4)'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <>
              {/* Collapsible Customize Strip (hidden on print) */}
              {showCustomizeBar && (
                <div className="max-w-[794px] mx-auto rounded-2xl bg-white border border-[#0D9488]/30 p-4 sm:p-5 shadow-sm no-print">
                  {renderQuickForm(true)}
                </div>
              )}

              {/* Crisp A4 Official Algerian Administrative Sheet */}
              <div className="max-w-[794px] mx-auto bg-white text-slate-900 rounded-xl shadow-lg border-2 border-[#1E3A8A]/20 p-6 sm:p-10 print-area keep-light">
                <div className="border border-slate-200 rounded-lg p-5 sm:p-8 flex flex-col justify-between min-h-[960px]">
                  <div className="space-y-6">
                    {/* Official Algerian Republic Header */}
                    <div className="text-center space-y-1 pb-4 border-b-2 border-[#1E3A8A]">
                      {showAr && (
                        <>
                          <p className="text-sm sm:text-base font-extrabold text-slate-900 tracking-wide">
                            الجمهورية الجزائرية الديمقراطية الشعبية
                          </p>
                          <p className="text-[11px] font-bold text-slate-600">
                            المؤسسات التربوية ورياض الأطفال الخاصة — {school.wilayaAr}
                          </p>
                        </>
                      )}
                      {showFr && (
                        <p className="text-[11px] sm:text-xs font-extrabold text-slate-700 uppercase tracking-wider">
                          République Algérienne Démocratique et Populaire
                        </p>
                      )}
                    </div>

                    {/* School Info + Scolify Brand & Reference */}
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div className="flex items-start gap-3">
                        <SchoolBadge school={school} size="sm" />
                        <div className="text-xs leading-5">
                          <p className="text-sm font-extrabold text-[#1E3A8A]">
                            {docLang === 'fr' ? school.nameFr : school.nameAr}
                          </p>
                          {docLang === 'bi' && (
                            <p className="text-[11px] font-semibold text-slate-600">
                              {school.nameFr}
                            </p>
                          )}
                          <p className="text-slate-600">
                            {docLang === 'fr' ? school.addressFr : school.addressAr}
                          </p>
                          <p dir="ltr" className="text-slate-500 tabular-nums text-start">
                            Tél : {school.phone}
                          </p>
                        </div>
                      </div>

                      <div className="text-end space-y-1.5">
                        <div className="flex justify-end">
                          <BrandMark variant="lockup" theme="light" className="w-7 h-7" />
                        </div>
                        <p dir="ltr" className="text-[11px] font-mono font-bold text-slate-700 tabular-nums">
                          N° {refNo}
                        </p>
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          {docLang === 'fr' ? 'Année' : 'السنة'}: {academicYear}
                        </p>
                      </div>
                    </div>

                    {/* Document Title Banner */}
                    <div className="text-center py-4 px-5 rounded-xl bg-slate-50 border border-[#1E3A8A]/20 relative overflow-hidden">
                      <div className="absolute inset-y-0 start-0 w-1.5 bg-[#1E3A8A]" />
                      <div className="absolute inset-y-0 end-0 w-1.5 bg-[#0D9488]" />
                      {showAr && (
                        <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E3A8A] tracking-tight">
                          {meta.titleAr}
                        </h1>
                      )}
                      {showFr && (
                        <p
                          className={`font-extrabold tracking-widest uppercase ${
                            showAr
                              ? 'text-xs text-[#0F766E] mt-1'
                              : 'text-lg sm:text-xl text-[#1E3A8A]'
                          }`}
                        >
                          {meta.titleFr}
                        </p>
                      )}
                    </div>

                    {/* Dynamic Body */}
                    <div className="pt-1">
                      {payload.kind === 'student' && student && renderStudentBody(student)}
                      {payload.kind === 'staff' && staffMember && renderStaffBody(staffMember)}
                    </div>
                  </div>

                  {/* Official Footer: Issue Date, Wilaya, Stamp & Signature */}
                  <div className="pt-10 mt-8 border-t border-slate-200 space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-6">
                      <div className="text-xs text-slate-700 space-y-1">
                        <p className="font-bold">
                          {docLang === 'fr'
                            ? `Fait à ${school.wilayaFr}, le : `
                            : `حُرر بـ ${school.wilayaAr} في: `}
                          <strong className="tabular-nums text-slate-900">
                            {formatShortDate(issueDate, docLang === 'fr' ? 'fr' : 'ar')}
                          </strong>
                        </p>
                        <p className="text-[11px] text-slate-500">
                          {docLang === 'fr'
                            ? `Réf. administrative : ${refNo}`
                            : `المرجع الإداري: `}
                          {docLang !== 'fr' && (
                            <span dir="ltr" className="font-mono">
                              {refNo}
                            </span>
                          )}
                        </p>
                      </div>

                      {/* Director Stamp & Signature Box */}
                      <div className="w-60 text-center space-y-2">
                        <p className="text-xs font-extrabold text-[#1E3A8A]">
                          {docLang === 'fr' ? 'Cachet et Signature du Directeur' : 'ختم وتوقيع المدير'}
                        </p>
                        <div className="relative h-24 rounded-xl border border-dashed border-slate-300 flex flex-col items-center justify-center p-2">
                          {includeStamp ? (
                            <div className="w-20 h-20 rounded-full border-2 border-[#1E3A8A]/45 flex flex-col items-center justify-center text-[7.5px] font-extrabold text-[#1E3A8A]/75 -rotate-12 select-none leading-tight px-1">
                              <span className="truncate max-w-[68px]">{school.shortNameAr}</span>
                              <span className="w-10 border-t border-[#1E3A8A]/40 my-0.5" />
                              <span>الإدارة</span>
                              <span className="text-[6.5px] font-mono">{school.wilayaAr}</span>
                            </div>
                          ) : (
                            <span className="text-[10px] text-slate-300">—</span>
                          )}
                        </div>
                        <p className="text-xs font-bold text-slate-800">
                          {docLang === 'fr' ? school.directorFr : school.directorAr}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[10px] text-slate-400 pt-2 border-t border-slate-100">
                      <span>
                        {docLang === 'fr'
                          ? 'Document généré officiellement via Scolify SaaS — Algérie'
                          : 'وثيقة إدارية مُصدرة آلياً عبر منصة Scolify الرقمية — الجزائر'}
                      </span>
                      <span dir="ltr" className="font-mono">
                        {refNo}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export type { StudentDocType, StaffDocType };
