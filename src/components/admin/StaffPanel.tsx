import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  Banknote,
  Briefcase,
  Calendar,
  CheckCircle2,
  Clock,
  FileSpreadsheet,
  History,
  IdCard,
  Layers,
  Lock,
  Pencil,
  Phone,
  Printer,
  Trash2,
  UserCheck,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import type {
  ClassGroup,
  ContractType,
  Language,
  MonthlyFinancialSnapshot,
  MonthlyStaffPayrollSnapshot,
  School,
  StaffAttendanceStatus,
  StaffMember,
  StaffRoleKey,
  StaffTransferRecord,
} from '../../types';
import { formatDZD, formatShortDate, TRANSLATIONS } from '../../i18n';
import { TODAY_ISO } from '../../data/initialData';
import { Avatar } from '../Avatar';
import { DocumentsDropdown, type OfficialDocType } from './DocumentsDropdown';
import { ExcelToolsBar } from './ExcelToolsBar';
import {
  StaffTransferModal,
  type RoleOptionMeta,
  type StaffTransferPayload,
} from './StaffTransferModal';
import { exportRowsToExcel } from '../../utils/excel';
import { getStaffOfficialId } from '../../utils/officialIds';
import { CURRENT_OPEN_MONTH, FINANCE_MONTH_OPTIONS } from '../../data/financialArchiveData';

interface StaffPanelProps {
  staff: StaffMember[];
  classes: ClassGroup[];
  activeSchool?: School;
  schools?: School[];
  staffTransfers?: StaffTransferRecord[];
  lang: Language;
  onToggleSalaryStatus: (staffId: string) => void;
  onAddStaff: (member: Omit<StaffMember, 'id' | 'schoolId' | 'lastPaidDate'>) => void;
  onUpdateStaff?: (
    staffId: string,
    updates: Partial<Omit<StaffMember, 'id' | 'schoolId' | 'employeeIdCode'>>
  ) => void;
  onDeleteStaff?: (staffId: string, reassignToStaffId?: string) => void;
  onExecuteStaffTransfer?: (payload: StaffTransferPayload) => StaffTransferRecord;
  onOpenStaffDecision?: (record: StaffTransferRecord, staffMember: StaffMember | null) => void;
  onAssignStaffGroups: (staffId: string, groupIds: string[]) => void;
  onUpdateHrStatus: (
    staffId: string,
    status: StaffAttendanceStatus,
    substituteStaffId?: string
  ) => void;
  viewMode?: 'all' | 'directory' | 'assignments' | 'leaves' | 'payroll';
  financialSnapshots?: MonthlyFinancialSnapshot[];
  onOpenDocument?: (
    member: StaffMember,
    docType: OfficialDocType,
    payrollSnapshot?: MonthlyStaffPayrollSnapshot,
    monthKey?: string
  ) => void;
  onImportStaff?: (rows: Record<string, string>[]) => void;
  onNavigateToHr?: () => void;
}

const ROLE_OPTIONS: RoleOptionMeta[] = [
  { key: 'educator', ar: 'مربية أطفال', fr: 'Éducatrice', isTeaching: true, tone: 'teal' },
  { key: 'teacher', ar: 'أستاذ(ة)', fr: 'Enseignant(e)', isTeaching: true, tone: 'navy' },
  {
    key: 'pedagogical_director',
    ar: 'مدير بيداغوجي',
    fr: 'Directeur pédagogique',
    isTeaching: true,
    tone: 'navy',
  },
  { key: 'admin_staff', ar: 'إداري(ة)', fr: 'Agent administratif', isTeaching: false, tone: 'navy' },
  { key: 'accountant', ar: 'محاسب', fr: 'Comptable', isTeaching: false, tone: 'amber' },
  { key: 'driver', ar: 'سائق حافلة', fr: 'Chauffeur de bus', isTeaching: false, tone: 'slate' },
  { key: 'cleaner', ar: 'عامل(ة) نظافة', fr: 'Agent d’entretien', isTeaching: false, tone: 'teal' },
  { key: 'guard', ar: 'حارس أمن', fr: 'Gardien / Sécurité', isTeaching: false, tone: 'slate' },
];

const CONTRACT_LABELS: Record<ContractType, { ar: string; fr: string; cls: string }> = {
  permanent: { ar: 'عقد دائم (CDI)', fr: 'CDI (Permanent)', cls: 'bg-[#0D9488]/12 text-[#0F766E]' },
  fixed: { ar: 'عقد محدد (CDD)', fr: 'CDD (Déterminé)', cls: 'bg-[#1E3A8A]/10 text-[#1E3A8A]' },
  intern: { ar: 'متربص(ة)', fr: 'Stagiaire', cls: 'bg-[#F59E0B]/15 text-[#B45309]' },
};

const HR_STATUS_META: Record<
  StaffAttendanceStatus,
  { ar: string; fr: string; cls: string }
> = {
  active: { ar: 'نشط', fr: 'Actif', cls: 'bg-emerald-500/12 text-emerald-700' },
  leave: { ar: 'في عطلة', fr: 'En congé', cls: 'bg-amber-500/15 text-amber-800' },
  absent: { ar: 'غائب', fr: 'Absent', cls: 'bg-red-500/12 text-red-700' },
};

export const StaffPanel: React.FC<StaffPanelProps> = ({
  staff,
  classes,
  activeSchool,
  schools = [],
  staffTransfers = [],
  lang,
  onToggleSalaryStatus,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onExecuteStaffTransfer,
  onOpenStaffDecision,
  onAssignStaffGroups,
  onUpdateHrStatus,
  viewMode = 'all',
  financialSnapshots = [],
  onOpenDocument,
  onImportStaff,
  onNavigateToHr,
}) => {
  const isPayrollReadOnly = viewMode === 'payroll';
  const [selectedPayrollMonth, setSelectedPayrollMonth] = useState<string>(CURRENT_OPEN_MONTH);
  const t = TRANSLATIONS[lang].admin.staff;
  const activeClasses = useMemo(() => classes.filter((c) => !c.archived), [classes]);

  const [roleFilter, setRoleFilter] = useState<'all' | 'teaching' | 'support'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [assignModalStaff, setAssignModalStaff] = useState<StaffMember | null>(null);
  const [assignDraftIds, setAssignDraftIds] = useState<string[]>([]);
  const [leaveModalStaff, setLeaveModalStaff] = useState<StaffMember | null>(null);
  const [leaveDraftStatus, setLeaveDraftStatus] = useState<StaffAttendanceStatus>('leave');
  const [leaveSubId, setLeaveSubId] = useState<string>('');

  // Edit Staff Profile Modal states
  const [editModalStaff, setEditModalStaff] = useState<StaffMember | null>(null);
  const [editTab, setEditTab] = useState<'profile' | 'history'>('profile');
  const [editNameAr, setEditNameAr] = useState('');
  const [editNameFr, setEditNameFr] = useState('');
  const [editRoleKey, setEditRoleKey] = useState<StaffRoleKey>('educator');
  const [editPhone, setEditPhone] = useState('');
  const [editNationalId, setEditNationalId] = useState('');
  const [editHireDate, setEditHireDate] = useState(TODAY_ISO);
  const [editContractType, setEditContractType] = useState<ContractType>('permanent');
  const [editSalary, setEditSalary] = useState('48000');
  const [editGroupIds, setEditGroupIds] = useState<string[]>([]);

  // Safe Delete Confirmation states
  const [deleteTarget, setDeleteTarget] = useState<StaffMember | null>(null);
  const [deleteMode, setDeleteMode] = useState<'reassign' | 'unassign'>('reassign');
  const [deleteReassignId, setDeleteReassignId] = useState('');

  // Staff Transfer Modal & Archive states
  const [transferTarget, setTransferTarget] = useState<StaffMember | null>(null);
  const [transferLogOpen, setTransferLogOpen] = useState(false);

  // Absence Deduction Modal states
  const [deductionTarget, setDeductionTarget] = useState<StaffMember | null>(null);
  const [dedDays, setDedDays] = useState('0');
  const [dedDailyRate, setDedDailyRate] = useState('2000');
  const [dedMode, setDedMode] = useState<'auto' | 'manual'>('auto');
  const [dedManualAmount, setDedManualAmount] = useState('0');
  const [dedReason, setDedReason] = useState('');

  // Add Staff form states
  const [nameAr, setNameAr] = useState('');
  const [nameFr, setNameFr] = useState('');
  const [roleKey, setRoleKey] = useState<StaffRoleKey>('educator');
  const [phone, setPhone] = useState('+213 55');
  const [nationalId, setNationalId] = useState('');
  const [hireDate, setHireDate] = useState(TODAY_ISO);
  const [contractType, setContractType] = useState<ContractType>('permanent');
  const [salary, setSalary] = useState('48000');
  const [selectedGroupIds, setSelectedGroupIds] = useState<string[]>(
    activeClasses[0] ? [activeClasses[0].id] : []
  );

  const activePayrollSnapshot = useMemo(() => {
    if (!isPayrollReadOnly) return null;
    return financialSnapshots.find((s) => s.monthKey === selectedPayrollMonth) ?? null;
  }, [isPayrollReadOnly, financialSnapshots, selectedPayrollMonth]);

  const payrollMonthOptions = useMemo(() => {
    const keys = new Set<string>([
      ...FINANCE_MONTH_OPTIONS.map((m) => m.key),
      ...financialSnapshots.map((s) => s.monthKey),
      CURRENT_OPEN_MONTH,
    ]);
    return Array.from(keys)
      .sort()
      .map((key) => {
        const snap = financialSnapshots.find((s) => s.monthKey === key);
        const meta = FINANCE_MONTH_OPTIONS.find((m) => m.key === key);
        return {
          key,
          labelAr: snap ? `${snap.labelAr} — مؤرشَف` : meta?.labelAr ?? key,
          labelFr: snap ? `${snap.labelFr} — Archivé` : meta?.labelFr ?? key,
          locked: Boolean(snap),
        };
      });
  }, [financialSnapshots]);

  const getEffectivePayroll = (member: StaffMember) => {
    const snapRow = activePayrollSnapshot?.staffPayroll.find((r) => r.staffId === member.id);
    if (snapRow) {
      return {
        baseSalary: snapRow.baseSalary,
        deductionDays: snapRow.deductionDays,
        deductionAmount: snapRow.deductionAmount,
        netSalary: snapRow.netSalary,
        salaryStatus: snapRow.salaryStatus,
        snapRow,
      };
    }
    const dedAmt = member.absenceDeduction?.amount ?? 0;
    return {
      baseSalary: member.monthlySalary,
      deductionDays: member.absenceDeduction?.days ?? 0,
      deductionAmount: dedAmt,
      netSalary: Math.max(0, member.monthlySalary - dedAmt),
      salaryStatus: member.salaryStatus,
      snapRow: undefined,
    };
  };

  const summary = useMemo(() => {
    if (activePayrollSnapshot) {
      const totalPayroll = activePayrollSnapshot.totalNetPayroll;
      const totalDeductions = activePayrollSnapshot.staffPayroll.reduce(
        (acc, r) => acc + r.deductionAmount,
        0
      );
      const paidCount = activePayrollSnapshot.staffPayroll.filter(
        (r) => r.salaryStatus === 'paid'
      ).length;
      return { totalPayroll, totalDeductions, paidCount, leaveOrAbsent: 0 };
    }
    const totalPayroll = staff.reduce(
      (acc, s) => acc + Math.max(0, s.monthlySalary - (s.absenceDeduction?.amount ?? 0)),
      0
    );
    const totalDeductions = staff.reduce(
      (acc, s) => acc + (s.absenceDeduction?.amount ?? 0),
      0
    );
    const paidCount = staff.filter((s) => s.salaryStatus === 'paid').length;
    const leaveOrAbsent = staff.filter(
      (s) => s.hrStatus === 'leave' || s.hrStatus === 'absent'
    ).length;
    return { totalPayroll, totalDeductions, paidCount, leaveOrAbsent };
  }, [activePayrollSnapshot, staff]);

  const getMemberGroupIds = (m: StaffMember): string[] => {
    if (m.assignedGroupIds && m.assignedGroupIds.length > 0) return m.assignedGroupIds;
    if (m.assignedGroupId && m.assignedGroupId !== 'all') return [m.assignedGroupId];
    return [];
  };

  const filteredStaff = useMemo(() => {
    if (roleFilter === 'all') return staff;
    return staff.filter((m) => {
      const opt = ROLE_OPTIONS.find((r) => r.key === m.roleKey);
      const isTeaching = opt ? opt.isTeaching : m.assignedGroupId !== 'all';
      return roleFilter === 'teaching' ? isTeaching : !isTeaching;
    });
  }, [staff, roleFilter]);

  const toggleGroupInArray = (arr: string[], id: string) =>
    arr.includes(id) ? arr.filter((x) => x !== id) : [...arr, id];

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameFr.trim()) return;
    const roleMeta = ROLE_OPTIONS.find((r) => r.key === roleKey) ?? ROLE_OPTIONS[0];
    const groups = roleMeta.isTeaching ? selectedGroupIds : [];
    const hireYear = Number(hireDate.slice(0, 4)) || 2026;
    const exp = Math.max(1, 2026 - hireYear + 1);

    onAddStaff({
      fullNameAr: nameAr.trim() || nameFr.trim(),
      fullNameFr: nameFr.trim() || nameAr.trim(),
      roleAr: roleMeta.ar,
      roleFr: roleMeta.fr,
      roleKey: roleMeta.key,
      assignedGroupId: groups[0] ?? 'all',
      assignedGroupIds: groups,
      phone: phone.trim() || '+213 550 00 00 00',
      email: 'equipe@scolify.dz',
      nationalId: nationalId.trim() || undefined,
      hireDate: hireDate || TODAY_ISO,
      contractType,
      hrStatus: 'active',
      monthlySalary: Math.max(15000, Number(salary) || 45000),
      salaryStatus: 'pending',
      experienceYears: exp,
      tone: roleMeta.tone,
    });

    setNameAr('');
    setNameFr('');
    setRoleKey('educator');
    setPhone('+213 55');
    setNationalId('');
    setHireDate(TODAY_ISO);
    setContractType('permanent');
    setSalary('48000');
    setSelectedGroupIds(activeClasses[0] ? [activeClasses[0].id] : []);
    setModalOpen(false);
  };

  const openAssignModal = (member: StaffMember) => {
    setAssignModalStaff(member);
    setAssignDraftIds(getMemberGroupIds(member));
  };

  const openLeaveModal = (member: StaffMember) => {
    setLeaveModalStaff(member);
    setLeaveDraftStatus(
      member.hrStatus && member.hrStatus !== 'active' ? member.hrStatus : 'leave'
    );
    setLeaveSubId(member.substituteStaffId ?? '');
  };

  const openEditModal = (member: StaffMember, initialTab: 'profile' | 'history' = 'profile') => {
    setEditModalStaff(member);
    setEditTab(initialTab);
    setEditNameAr(member.fullNameAr);
    setEditNameFr(member.fullNameFr);
    const matchedRole =
      member.roleKey ??
      ROLE_OPTIONS.find((r) => member.roleAr.includes(r.ar) || member.roleFr.includes(r.fr))?.key ??
      'educator';
    setEditRoleKey(matchedRole);
    setEditPhone(member.phone);
    setEditNationalId(member.nationalId ?? '');
    setEditHireDate(member.hireDate ?? TODAY_ISO);
    setEditContractType(member.contractType ?? 'permanent');
    setEditSalary(String(member.monthlySalary));
    setEditGroupIds(getMemberGroupIds(member));
  };

  const handleEditSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editModalStaff || !onUpdateStaff) return;
    if (!editNameAr.trim() && !editNameFr.trim()) return;
    const roleMeta = ROLE_OPTIONS.find((r) => r.key === editRoleKey) ?? ROLE_OPTIONS[0];
    const groups = roleMeta.isTeaching ? editGroupIds : [];
    const hireYear = Number(editHireDate.slice(0, 4)) || 2026;
    const exp = Math.max(1, 2026 - hireYear + 1);

    onUpdateStaff(editModalStaff.id, {
      fullNameAr: editNameAr.trim() || editNameFr.trim(),
      fullNameFr: editNameFr.trim() || editNameAr.trim(),
      roleAr: roleMeta.ar,
      roleFr: roleMeta.fr,
      roleKey: roleMeta.key,
      phone: editPhone.trim() || editModalStaff.phone,
      nationalId: editNationalId.trim() || undefined,
      hireDate: editHireDate || TODAY_ISO,
      contractType: editContractType,
      monthlySalary: Math.max(10000, Number(editSalary) || editModalStaff.monthlySalary),
      assignedGroupIds: groups,
      assignedGroupId: groups[0] ?? 'all',
      experienceYears: exp,
      tone: roleMeta.tone,
    });
    setEditModalStaff(null);
  };

  const openDeleteModal = (member: StaffMember) => {
    const others = staff.filter((s) => s.id !== member.id);
    setDeleteTarget(member);
    setDeleteMode(others.length > 0 ? 'reassign' : 'unassign');
    setDeleteReassignId(others[0]?.id ?? '');
  };

  const openDeductionModal = (member: StaffMember) => {
    const defaultRate = Math.round(member.monthlySalary / 22);
    const existing = member.absenceDeduction;
    setDeductionTarget(member);
    setDedDays(String(existing?.days ?? (member.hrStatus === 'absent' ? 1 : 0)));
    setDedDailyRate(String(existing?.dailyRate ?? defaultRate));
    setDedMode('auto');
    setDedManualAmount(String(existing?.amount ?? 0));
    setDedReason(
      lang === 'ar'
        ? existing?.reasonAr ?? 'خصم أيام غياب غير مبرر'
        : existing?.reasonFr ?? "Retenue pour absences non justifiées"
    );
  };

  const handleSaveDeduction = (e: React.FormEvent) => {
    e.preventDefault();
    if (!deductionTarget || !onUpdateStaff) return;
    const days = Math.max(0, Number(dedDays) || 0);
    const rate = Math.max(0, Number(dedDailyRate) || 0);
    const amount =
      dedMode === 'auto'
        ? Math.min(deductionTarget.monthlySalary, Math.round(days * rate))
        : Math.min(deductionTarget.monthlySalary, Math.max(0, Number(dedManualAmount) || 0));

    onUpdateStaff(deductionTarget.id, {
      absenceDeduction:
        amount > 0 || days > 0
          ? {
              days,
              dailyRate: rate,
              amount,
              reasonAr: dedReason.trim() || 'خصم غياب غير مبرر',
              reasonFr: dedReason.trim() || 'Retenue absence non justifiée',
              updatedAt: TODAY_ISO,
            }
          : undefined,
    });
    setDeductionTarget(null);
  };

  const schoolTransfers = useMemo(() => {
    if (!activeSchool) return staffTransfers;
    return staffTransfers
      .filter(
        (tr) => tr.fromSchoolId === activeSchool.id || tr.toSchoolId === activeSchool.id
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [staffTransfers, activeSchool]);

  const handleExportStaffTransfers = (records: StaffTransferRecord[], fileTag = 'all') => {
    const headers =
      lang === 'ar'
        ? [
            'رقم المقرر',
            'الرقم المهني',
            'اسم الموظف',
            'نوع التحويل',
            'من مؤسسة',
            'الرتبة / الفوج السابق',
            'إلى مؤسسة',
            'الرتبة / الفوج الجديد',
            'التاريخ',
            'السبب',
          ]
        : [
            'N° Décision',
            'Matricule',
            'Employé',
            'Type',
            'Origine',
            'Poste / Groupes origine',
            'Destination',
            'Nouveau poste / groupes',
            'Date',
            'Motif',
          ];
    const rows = records.map((tr) =>
      lang === 'ar'
        ? {
            'رقم المقرر': tr.decisionNumber,
            'الرقم المهني': tr.employeeIdCode,
            'اسم الموظف': tr.staffNameAr,
            'نوع التحويل': tr.type === 'inter' ? 'بين مؤسسات' : 'داخلي',
            'من مؤسسة': tr.fromSchoolNameAr,
            'الرتبة / الفوج السابق': `${tr.fromRoleAr}${tr.fromGroupNamesAr ? ` (${tr.fromGroupNamesAr})` : ''}`,
            'إلى مؤسسة': tr.toSchoolNameAr,
            'الرتبة / الفوج الجديد': `${tr.toRoleAr ?? tr.fromRoleAr}${tr.toGroupNamesAr ? ` (${tr.toGroupNamesAr})` : ''}`,
            'التاريخ': tr.date,
            'السبب': tr.reasonAr,
          }
        : {
            'N° Décision': tr.decisionNumber,
            Matricule: tr.employeeIdCode,
            Employé: tr.staffNameFr,
            Type: tr.type === 'inter' ? 'Inter-écoles' : 'Interne',
            Origine: tr.fromSchoolNameFr,
            'Poste / Groupes origine': `${tr.fromRoleFr}${tr.fromGroupNamesFr ? ` (${tr.fromGroupNamesFr})` : ''}`,
            Destination: tr.toSchoolNameFr,
            'Nouveau poste / groupes': `${tr.toRoleFr ?? tr.fromRoleFr}${tr.toGroupNamesFr ? ` (${tr.toGroupNamesFr})` : ''}`,
            Date: tr.date,
            Motif: tr.reasonFr,
          }
    );
    exportRowsToExcel(
      `scolify-staff-transfers-${fileTag}`,
      lang === 'ar' ? 'تحويلات الموظفين' : 'Transferts Personnel',
      rows,
      headers,
      lang === 'ar'
    );
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D9488] outline-none transition-colors';

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Strict Permission Isolation Banner & Archived Month Selector (Finance -> Payroll) */}
      {isPayrollReadOnly && (
        <div className="rounded-2xl bg-[#1E3A8A]/[0.06] border border-[#1E3A8A]/20 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-xl bg-[#1E3A8A] text-white flex items-center justify-center shrink-0 mt-0.5">
              <Lock className="w-4 h-4" />
            </span>
            <div className="space-y-0.5">
              <p className="text-xs sm:text-sm font-extrabold text-[#1E3A8A]">
                {lang === 'ar'
                  ? 'وضع القراءة فقط — الصلاحية محصورة في وحدة الموارد البشرية'
                  : 'Lecture seule — Modification réservée au module RH'}
              </p>
              <p className="text-[11px] sm:text-xs text-slate-600 leading-relaxed">
                {lang === 'ar'
                  ? 'لحماية نزاهة السجلات المالية، يتم تعديل الرواتب والخصومات والبيانات الشخصية حصرياً داخل قسم "الموظفون والموارد البشرية".'
                  : 'Pour garantir l’intégrité comptable, toute modification des salaires, profils ou retenues s’effectue exclusivement dans « Personnel & RH ».'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <select
              value={selectedPayrollMonth}
              onChange={(e) => setSelectedPayrollMonth(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900"
            >
              {payrollMonthOptions.map((m) => (
                <option key={m.key} value={m.key}>
                  {lang === 'ar' ? m.labelAr : m.labelFr}
                </option>
              ))}
            </select>
            {onNavigateToHr && (
              <button
                type="button"
                onClick={onNavigateToHr}
                className="h-9 px-3.5 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554] transition-colors whitespace-nowrap"
              >
                {lang === 'ar' ? 'الذهاب إلى الموارد البشرية' : 'Aller aux RH'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* Payroll & HR KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">{t.totalPayroll}</p>
            <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-1">
              {formatDZD(summary.totalPayroll, lang)}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">{t.paidCount}</p>
            <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-1">
              {summary.paidCount} / {staff.length}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'في عطلة / غياب' : 'En congé / Absents'}
            </p>
            <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-1">
              {summary.leaveOrAbsent}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Staff HR Table Card */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 space-y-4">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {viewMode === 'assignments'
                  ? lang === 'ar'
                    ? 'إسناد الأفواج والأقسام للمربيات'
                    : 'Affectation des groupes aux éducatrices'
                  : viewMode === 'leaves'
                  ? lang === 'ar'
                    ? 'إدارة العطل والغيابات والمربيات البديلات'
                    : 'Gestion des congés & suppléances'
                  : viewMode === 'payroll'
                  ? lang === 'ar'
                    ? 'رواتب الموظفين ومتابعة الصرف (دج)'
                    : 'Paie du personnel (DZD)'
                  : lang === 'ar'
                  ? 'إدارة الموظفين والموارد البشرية'
                  : 'Gestion du personnel & RH'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {viewMode === 'assignments'
                  ? lang === 'ar'
                    ? 'اضغط على "إسناد فوج" بجانب أي مربية أو أستاذ لتحديث توزيع الأقسام ومزامنتها فوراً.'
                    : 'Cliquez sur « Assigner » pour répartir les groupes et synchroniser les espaces.'
                  : viewMode === 'leaves'
                  ? lang === 'ar'
                    ? 'اضغط على شارة الحالة (نشط / في عطلة / غائب) لتسجيل عطلة وتعيين موظف بديل.'
                    : 'Cliquez sur le badge de statut pour planifier un congé et nommer un remplaçant.'
                  : viewMode === 'payroll'
                  ? lang === 'ar'
                    ? 'تحكم في صرف الرواتب الشهرية بالدينار الجزائري مع تتبع المدفوع والمعلق.'
                    : 'Suivez et validez le versement mensuel des salaires en DZD.'
                  : lang === 'ar'
                  ? 'العقود، إسناد الأفواج المتعددة، تسيير العطل والمربيات البديلات، ومتابعة الرواتب.'
                  : 'Contrats, affectations de groupes, congés/remplacements et paie mensuelle.'}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70">
                {(
                  [
                    { id: 'all', ar: 'الكل', fr: 'Tous' },
                    { id: 'teaching', ar: 'تربوي', fr: 'Éducatif' },
                    { id: 'support', ar: 'إداري وخدمات', fr: 'Admin/Services' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setRoleFilter(f.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap ${
                      roleFilter === f.id
                        ? 'bg-[#1E3A8A] text-white shadow-xs'
                        : 'text-slate-600'
                    }`}
                  >
                    {lang === 'ar' ? f.ar : f.fr}
                  </button>
                ))}
              </div>
              {!isPayrollReadOnly && onExecuteStaffTransfer && (
                <button
                  type="button"
                  onClick={() => setTransferLogOpen(true)}
                  className="inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-[#1E3A8A] text-xs font-bold hover:border-[#1E3A8A] hover:bg-[#1E3A8A]/5 transition-colors whitespace-nowrap"
                >
                  <History className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'سجل التحويلات' : 'Transferts'}</span>
                  <span className="px-1.5 py-0.5 rounded-md bg-[#1E3A8A]/10 text-[#1E3A8A] text-[10px] font-extrabold tabular-nums">
                    {schoolTransfers.length}
                  </span>
                </button>
              )}
              {!isPayrollReadOnly && (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#0D9488] text-white text-xs sm:text-sm font-bold hover:bg-[#0F766E] transition-colors whitespace-nowrap shadow-xs"
                >
                  <UserPlus className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'إضافة موظف جديد' : 'Nouveau membre'}</span>
                </button>
              )}
            </div>
          </div>

          {!isPayrollReadOnly && (
          <ExcelToolsBar
            lang={lang}
            titleAr="دليل الموظفين"
            titleFr="Annuaire du personnel"
            expectedColumnsAr={['الرقم المهني', 'الاسم الكامل', 'الوظيفة / الرتبة', 'تاريخ التوظيف', 'الهاتف', 'رقم CIN', 'الراتب الشهري (دج)']}
            expectedColumnsFr={['Matricule', 'Nom complet', 'Poste / Fonction', 'Date embauche', 'Téléphone', 'N° CIN', 'Salaire base (DZD)']}
            onDownloadTemplate={() => {
              const headers =
                lang === 'ar'
                  ? ['الرقم المهني', 'الاسم الكامل', 'الوظيفة / الرتبة', 'تاريخ التوظيف', 'الهاتف', 'رقم CIN', 'الراتب الشهري (دج)']
                  : ['Matricule', 'Nom complet', 'Poste / Fonction', 'Date embauche', 'Téléphone', 'N° CIN', 'Salaire base (DZD)'];
              const sample =
                lang === 'ar'
                  ? [
                      {
                        'الرقم المهني': 'EMP-2026-099',
                        'الاسم الكامل': 'سميرة بوزيدي',
                        'الوظيفة / الرتبة': 'مربية أطفال',
                        'تاريخ التوظيف': '2026-09-01',
                        'الهاتف': '+213 551 22 33 44',
                        'رقم CIN': '199516048210',
                        'الراتب الشهري (دج)': 48000,
                      },
                    ]
                  : [
                      {
                        Matricule: 'EMP-2026-099',
                        'Nom complet': 'Samira Bouzidi',
                        'Poste / Fonction': 'Éducatrice',
                        'Date embauche': '2026-09-01',
                        Téléphone: '+213 551 22 33 44',
                        'N° CIN': '199516048210',
                        'Salaire base (DZD)': 48000,
                      },
                    ];
              exportRowsToExcel('scolify-staff-template', lang === 'ar' ? 'نموذج الموظفين' : 'Modele Personnel', sample, headers, lang === 'ar');
            }}
            onExport={() => {
              const headers =
                lang === 'ar'
                  ? ['الرقم المهني', 'الاسم الكامل', 'الوظيفة / الرتبة', 'تاريخ التوظيف', 'الهاتف', 'رقم CIN', 'الراتب الشهري (دج)']
                  : ['Matricule', 'Nom complet', 'Poste / Fonction', 'Date embauche', 'Téléphone', 'N° CIN', 'Salaire base (DZD)'];
              const rows = filteredStaff.map((m) =>
                lang === 'ar'
                  ? {
                      'الرقم المهني': getStaffOfficialId(m),
                      'الاسم الكامل': m.fullNameAr,
                      'الوظيفة / الرتبة': m.roleAr,
                      'تاريخ التوظيف': m.hireDate ?? '2024-09-01',
                      'الهاتف': m.phone,
                      'رقم CIN': m.nationalId ?? '',
                      'الراتب الشهري (دج)': m.monthlySalary,
                    }
                  : {
                      Matricule: getStaffOfficialId(m),
                      'Nom complet': m.fullNameFr,
                      'Poste / Fonction': m.roleFr,
                      'Date embauche': m.hireDate ?? '2024-09-01',
                      Téléphone: m.phone,
                      'N° CIN': m.nationalId ?? '',
                      'Salaire base (DZD)': m.monthlySalary,
                    }
              );
              exportRowsToExcel('scolify-staff-export', lang === 'ar' ? 'الموظفون' : 'Personnel', rows, headers, lang === 'ar');
            }}
            onConfirmImport={(rows) => {
              onImportStaff?.(rows);
            }}
          />
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden xl:block overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 text-xs font-semibold">
                <th className="py-3.5 px-5 text-start">{t.columns.member}</th>
                <th className="py-3.5 px-3 text-start">
                  {lang === 'ar' ? 'العقد والتوظيف' : 'Contrat & embauche'}
                </th>
                <th className="py-3.5 px-3 text-start">{t.columns.group}</th>
                <th className="py-3.5 px-3 text-start">
                  {lang === 'ar' ? 'الحالة والبديل' : 'Statut / Rempl.'}
                </th>
                <th className="py-3.5 px-3 text-end">{t.columns.salary}</th>
                <th className="py-3.5 px-3 text-center">{t.columns.status}</th>
                {(onOpenDocument || onUpdateStaff || onExecuteStaffTransfer || onDeleteStaff) && (
                  <th className="py-3.5 px-5 text-end">
                    {lang === 'ar' ? 'الإجراءات والوثائق' : 'Actions & Documents'}
                  </th>
                )}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredStaff.map((member) => {
                const name = lang === 'ar' ? member.fullNameAr : member.fullNameFr;
                const role = lang === 'ar' ? member.roleAr : member.roleFr;
                const gIds = getMemberGroupIds(member);
                const contract = CONTRACT_LABELS[member.contractType ?? 'permanent'];
                const hrStatus = member.hrStatus ?? 'active';
                const statusMeta = HR_STATUS_META[hrStatus];
                const substitute = member.substituteStaffId
                  ? staff.find((s) => s.id === member.substituteStaffId)
                  : undefined;
                const pay = getEffectivePayroll(member);
                const isPaid = pay.salaryStatus === 'paid';

                return (
                  <tr key={member.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-4 px-5">
                      <div className="flex items-center gap-3">
                        <Avatar name={name} size="md" tone={member.tone} />
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="font-bold text-slate-900 truncate">{name}</p>
                            <span
                              dir="ltr"
                              className="px-1.5 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[10px] font-bold shrink-0"
                            >
                              {getStaffOfficialId(member)}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 flex items-center gap-1.5 flex-wrap">
                            <span>{role}</span>
                            <span dir="ltr" className="tabular-nums text-slate-400">
                              · {member.phone}
                            </span>
                          </p>
                          {member.nationalId && (
                            <p dir="ltr" className="text-[10px] font-mono text-slate-400 text-start">
                              CIN: {member.nationalId}
                            </p>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      <span
                        className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold ${contract.cls}`}
                      >
                        <Briefcase className="w-3 h-3 shrink-0" />
                        <span>{lang === 'ar' ? contract.ar : contract.fr}</span>
                      </span>
                      {member.hireDate && (
                        <p className="text-[11px] text-slate-500 mt-1 inline-flex items-center gap-1 tabular-nums block">
                          <Calendar className="w-3 h-3 text-slate-400" />
                          <span>{formatShortDate(member.hireDate, lang)}</span>
                        </p>
                      )}
                    </td>

                    <td className="py-4 px-3">
                      <div className="flex flex-wrap items-center gap-1">
                        {gIds.length === 0 ? (
                          <span className="text-xs text-slate-500">
                            {t.allGroupsLabel}
                          </span>
                        ) : (
                          gIds.map((gid) => {
                            const cls = classes.find((c) => c.id === gid);
                            return (
                              <span
                                key={gid}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-[#0D9488]/10 text-[#0F766E] text-[11px] font-bold"
                              >
                                <Users className="w-3 h-3" />
                                <span>
                                  {cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : gid}
                                </span>
                              </span>
                            );
                          })
                        )}
                        {!isPayrollReadOnly && (
                          <button
                            type="button"
                            onClick={() => openAssignModal(member)}
                            className="h-6 px-2 rounded-md border border-slate-200 bg-white text-[10px] font-bold text-[#1E3A8A] hover:border-[#1E3A8A] transition-colors"
                          >
                            {lang === 'ar' ? 'إسناد فوج' : 'Assigner'}
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-3">
                      {isPayrollReadOnly ? (
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${statusMeta.cls}`}
                        >
                          <span>{lang === 'ar' ? statusMeta.ar : statusMeta.fr}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openLeaveModal(member)}
                          className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold transition-all hover:ring-2 hover:ring-slate-200 ${statusMeta.cls}`}
                        >
                          <span>{lang === 'ar' ? statusMeta.ar : statusMeta.fr}</span>
                        </button>
                      )}
                      {(hrStatus === 'leave' || hrStatus === 'absent') && substitute && (
                        <p className="text-[10px] font-semibold text-amber-800 mt-1 inline-flex items-center gap-1">
                          <UserCheck className="w-3 h-3 shrink-0" />
                          <span>
                            {lang === 'ar' ? 'البديلة:' : 'Rempl.:'}{' '}
                            {lang === 'ar' ? substitute.fullNameAr : substitute.fullNameFr}
                          </span>
                        </p>
                      )}
                    </td>

                    <td className="py-4 px-3 text-end whitespace-nowrap">
                      <div className="space-y-0.5">
                        <p className="font-extrabold text-slate-900 tabular-nums">
                          {formatDZD(pay.netSalary, lang)}
                        </p>
                        {pay.deductionAmount > 0 && (
                          <p className="text-[10px] font-bold text-red-600 tabular-nums">
                            {lang === 'ar'
                              ? `−${formatDZD(pay.deductionAmount, lang)} (${pay.deductionDays} يوم)`
                              : `−${formatDZD(pay.deductionAmount, lang)} (${pay.deductionDays} j)`}
                          </p>
                        )}
                        {activePayrollSnapshot && (
                          <p className="text-[10px] font-bold text-[#1E3A8A]">
                            {lang === 'ar'
                              ? `الأساسي: ${formatDZD(pay.baseSalary, lang)}`
                              : `Base: ${formatDZD(pay.baseSalary, lang)}`}
                          </p>
                        )}
                        {!isPayrollReadOnly && onUpdateStaff && (
                          <button
                            type="button"
                            onClick={() => openDeductionModal(member)}
                            className="text-[10px] font-bold text-[#0D9488] hover:underline"
                          >
                            {pay.deductionAmount > 0
                              ? lang === 'ar'
                                ? 'تعديل الخصم'
                                : 'Modifier retenue'
                              : lang === 'ar'
                              ? 'خصم غياب'
                              : 'Retenue absence'}
                          </button>
                        )}
                      </div>
                    </td>

                    <td className="py-4 px-3 text-center">
                      {isPayrollReadOnly ? (
                        <span
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${
                            isPaid
                              ? 'bg-[#0D9488]/12 text-[#0F766E]'
                              : 'bg-[#F59E0B]/15 text-[#B45309]'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{isPaid ? t.salaryPaid : t.salaryPending}</span>
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onToggleSalaryStatus(member.id)}
                          title={isPaid ? t.toggleToPending : t.toggleToPaid}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition-all ${
                            isPaid
                              ? 'bg-[#0D9488]/12 text-[#0F766E] hover:bg-[#0D9488]/22'
                              : 'bg-[#F59E0B]/15 text-[#B45309] hover:bg-[#F59E0B]/25'
                          }`}
                        >
                          {isPaid ? (
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          ) : (
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>{isPaid ? t.salaryPaid : t.salaryPending}</span>
                        </button>
                      )}
                    </td>

                    {(onOpenDocument || (!isPayrollReadOnly && (onUpdateStaff || onExecuteStaffTransfer || onDeleteStaff))) && (
                      <td className="py-4 px-5 text-end">
                        <div className="inline-flex items-center justify-end gap-1.5 flex-wrap">
                          {!isPayrollReadOnly && onUpdateStaff && (
                            <button
                              type="button"
                              onClick={() => openEditModal(member)}
                              title={lang === 'ar' ? 'تعديل بيانات الموظف والملف' : 'Modifier le profil'}
                              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-[#1E3A8A] hover:border-[#1E3A8A] hover:bg-[#1E3A8A]/5 transition-colors whitespace-nowrap"
                            >
                              <Pencil className="w-3.5 h-3.5 shrink-0" />
                              <span>{lang === 'ar' ? 'تعديل' : 'Modifier'}</span>
                            </button>
                          )}
                          {!isPayrollReadOnly && onExecuteStaffTransfer && (
                            <button
                              type="button"
                              onClick={() => setTransferTarget(member)}
                              title={lang === 'ar' ? 'تحويل الموظف (داخلي أو لمؤسسة أخرى)' : 'Transférer'}
                              className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#0D9488]/30 bg-[#F0FDFA] text-[11px] font-bold text-[#0F766E] hover:bg-[#0D9488] hover:text-white transition-colors whitespace-nowrap"
                            >
                              <ArrowLeftRight className="w-3.5 h-3.5 shrink-0" />
                              <span>{lang === 'ar' ? 'تحويل' : 'Transférer'}</span>
                            </button>
                          )}
                          {onOpenDocument &&
                            (isPayrollReadOnly ? (
                              <button
                                type="button"
                                onClick={() =>
                                  onOpenDocument(
                                    member,
                                    'payslip',
                                    pay.snapRow,
                                    selectedPayrollMonth
                                  )
                                }
                                className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0D9488] text-white text-[11px] font-bold hover:bg-[#0F766E] transition-colors whitespace-nowrap"
                              >
                                <Printer className="w-3.5 h-3.5 shrink-0" />
                                <span>
                                  {lang === 'ar' ? 'كشف الراتب (PDF)' : 'Fiche de paie'}
                                </span>
                              </button>
                            ) : (
                              <DocumentsDropdown
                                kind="staff"
                                lang={lang}
                                compact
                                onSelect={(docType) => onOpenDocument(member, docType)}
                              />
                            ))}
                          {!isPayrollReadOnly && onDeleteStaff && (
                            <button
                              type="button"
                              onClick={() => openDeleteModal(member)}
                              title={lang === 'ar' ? 'حذف الموظف' : 'Supprimer'}
                              aria-label={lang === 'ar' ? 'حذف الموظف' : 'Supprimer'}
                              className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-red-200/80 bg-red-50/70 text-red-600 hover:bg-red-600 hover:text-white transition-colors shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Mobile / Tablet Cards */}
        <div className="xl:hidden divide-y divide-slate-100">
          {filteredStaff.map((member) => {
            const name = lang === 'ar' ? member.fullNameAr : member.fullNameFr;
            const role = lang === 'ar' ? member.roleAr : member.roleFr;
            const gIds = getMemberGroupIds(member);
            const contract = CONTRACT_LABELS[member.contractType ?? 'permanent'];
            const hrStatus = member.hrStatus ?? 'active';
            const statusMeta = HR_STATUS_META[hrStatus];
            const substitute = member.substituteStaffId
              ? staff.find((s) => s.id === member.substituteStaffId)
              : undefined;
            const pay = getEffectivePayroll(member);
            const isPaid = pay.salaryStatus === 'paid';

            return (
              <div key={member.id} className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={name} size="md" tone={member.tone} />
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <p className="font-bold text-slate-900 truncate">{name}</p>
                        <span
                          dir="ltr"
                          className="px-1.5 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[10px] font-bold shrink-0"
                        >
                          {getStaffOfficialId(member)}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 truncate">{role}</p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-1">
                        <span className={`px-1.5 py-0.5 rounded text-[10px] font-bold ${contract.cls}`}>
                          {lang === 'ar' ? contract.ar : contract.fr}
                        </span>
                        {isPayrollReadOnly ? (
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusMeta.cls}`}>
                            {lang === 'ar' ? statusMeta.ar : statusMeta.fr}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => openLeaveModal(member)}
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${statusMeta.cls}`}
                          >
                            {lang === 'ar' ? statusMeta.ar : statusMeta.fr}
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                  {isPayrollReadOnly ? (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                        isPaid
                          ? 'bg-[#0D9488]/12 text-[#0F766E]'
                          : 'bg-[#F59E0B]/15 text-[#B45309]'
                      }`}
                    >
                      {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      <span>{isPaid ? t.salaryPaid : t.salaryPending}</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onToggleSalaryStatus(member.id)}
                      className={`inline-flex items-center gap-1 px-2.5 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                        isPaid
                          ? 'bg-[#0D9488]/12 text-[#0F766E]'
                          : 'bg-[#F59E0B]/15 text-[#B45309]'
                      }`}
                    >
                      {isPaid ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Clock className="w-3.5 h-3.5" />}
                      <span>{isPaid ? t.salaryPaid : t.salaryPending}</span>
                    </button>
                  )}
                </div>

                {(hrStatus === 'leave' || hrStatus === 'absent') && substitute && (
                  <p className="text-[11px] font-semibold text-amber-800 bg-amber-50 border border-amber-200/70 rounded-lg px-2.5 py-1.5">
                    {lang === 'ar' ? 'المربية البديلة:' : 'Remplaçante :'}{' '}
                    {lang === 'ar' ? substitute.fullNameAr : substitute.fullNameFr}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    {gIds.map((gid) => {
                      const cls = classes.find((c) => c.id === gid);
                      return (
                        <span
                          key={gid}
                          className="px-2 py-0.5 rounded-md bg-[#0D9488]/10 text-[#0F766E] text-[10px] font-bold"
                        >
                          {cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : gid}
                        </span>
                      );
                    })}
                    {!isPayrollReadOnly && (
                      <button
                        type="button"
                        onClick={() => openAssignModal(member)}
                        className="px-2 py-0.5 rounded-md border border-slate-200 text-[10px] font-bold text-[#1E3A8A]"
                      >
                        {lang === 'ar' ? 'إسناد فوج' : 'Assigner'}
                      </button>
                    )}
                  </div>
                  <div className="text-end space-y-0.5">
                    <p className="text-sm font-extrabold text-[#1E3A8A] tabular-nums">
                      {formatDZD(pay.netSalary, lang)}
                    </p>
                    {pay.deductionAmount > 0 && (
                      <p className="text-[10px] font-bold text-red-600 tabular-nums">
                        −{formatDZD(pay.deductionAmount, lang)}
                      </p>
                    )}
                    {!isPayrollReadOnly && onUpdateStaff && (
                      <button
                        type="button"
                        onClick={() => openDeductionModal(member)}
                        className="text-[10px] font-bold text-[#0D9488] hover:underline"
                      >
                        {lang === 'ar' ? 'خصم غياب' : 'Retenue'}
                      </button>
                    )}
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span dir="ltr" className="inline-flex items-center gap-1 tabular-nums">
                    <Phone className="w-3 h-3" />
                    {member.phone}
                  </span>
                  {member.nationalId && (
                    <span dir="ltr" className="inline-flex items-center gap-1 font-mono">
                      <IdCard className="w-3 h-3" />
                      {member.nationalId}
                    </span>
                  )}
                  {member.hireDate && (
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3 h-3" />
                      {formatShortDate(member.hireDate, lang)}
                    </span>
                  )}
                </div>

                {(onOpenDocument || (!isPayrollReadOnly && (onUpdateStaff || onExecuteStaffTransfer || onDeleteStaff))) && (
                  <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-end gap-1.5">
                    {!isPayrollReadOnly && onUpdateStaff && (
                      <button
                        type="button"
                        onClick={() => openEditModal(member)}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-[#1E3A8A]"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تعديل' : 'Modifier'}</span>
                      </button>
                    )}
                    {!isPayrollReadOnly && onExecuteStaffTransfer && (
                      <button
                        type="button"
                        onClick={() => setTransferTarget(member)}
                        className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-[#0D9488]/30 bg-[#F0FDFA] text-[11px] font-bold text-[#0F766E]"
                      >
                        <ArrowLeftRight className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'تحويل' : 'Transférer'}</span>
                      </button>
                    )}
                    {onOpenDocument &&
                      (isPayrollReadOnly ? (
                        <button
                          type="button"
                          onClick={() =>
                            onOpenDocument(member, 'payslip', pay.snapRow, selectedPayrollMonth)
                          }
                          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-[#0D9488] text-white text-[11px] font-bold"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'كشف الراتب (PDF)' : 'Fiche de paie'}</span>
                        </button>
                      ) : (
                        <DocumentsDropdown
                          kind="staff"
                          lang={lang}
                          compact
                          onSelect={(docType) => onOpenDocument(member, docType)}
                        />
                      ))}
                    {!isPayrollReadOnly && onDeleteStaff && (
                      <button
                        type="button"
                        onClick={() => openDeleteModal(member)}
                        aria-label={lang === 'ar' ? 'حذف الموظف' : 'Supprimer'}
                        className="inline-flex items-center justify-center w-8 h-8 rounded-lg border border-red-200 bg-red-50 text-red-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Add New Staff Modal (Full HR fields + Multi-group assignment) */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-extrabold text-slate-900">
                {lang === 'ar' ? 'إضافة موظف جديد (HR)' : 'Ajouter un membre du personnel'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الاسم الكامل (عربي) *' : 'Nom complet (AR) *'}
                  </span>
                  <input
                    required
                    dir="rtl"
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الاسم الكامل (فرنسي)' : 'Nom complet (FR)'}
                  </span>
                  <input
                    dir="ltr"
                    value={nameFr}
                    onChange={(e) => setNameFr(e.target.value)}
                    className={inputClass}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الوظيفة / الرتبة *' : 'Poste / Fonction *'}
                  </span>
                  <select
                    value={roleKey}
                    onChange={(e) => setRoleKey(e.target.value as StaffRoleKey)}
                    className={inputClass}
                  >
                    {ROLE_OPTIONS.map((r) => (
                      <option key={r.key} value={r.key}>
                        {lang === 'ar' ? r.ar : r.fr}
                      </option>
                    ))}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'رقم الهاتف *' : 'Téléphone *'}
                  </span>
                  <input
                    required
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'رقم بطاقة التعريف الوطنية (CIN)' : 'N° Carte Nationale (CIN)'}
                  </span>
                  <input
                    dir="ltr"
                    value={nationalId}
                    onChange={(e) => setNationalId(e.target.value)}
                    placeholder="199516048210"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'تاريخ أول يوم للتوظيف' : "Date d'embauche"}
                  </span>
                  <input
                    type="date"
                    value={hireDate}
                    onChange={(e) => setHireDate(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'نوع العقد' : 'Type de contrat'}
                  </span>
                  <select
                    value={contractType}
                    onChange={(e) => setContractType(e.target.value as ContractType)}
                    className={inputClass}
                  >
                    <option value="permanent">
                      {lang === 'ar' ? CONTRACT_LABELS.permanent.ar : CONTRACT_LABELS.permanent.fr}
                    </option>
                    <option value="fixed">
                      {lang === 'ar' ? CONTRACT_LABELS.fixed.ar : CONTRACT_LABELS.fixed.fr}
                    </option>
                    <option value="intern">
                      {lang === 'ar' ? CONTRACT_LABELS.intern.ar : CONTRACT_LABELS.intern.fr}
                    </option>
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الراتب الشهري (دج)' : 'Salaire mensuel (DZD)'}
                  </span>
                  <input
                    type="number"
                    step={1000}
                    dir="ltr"
                    value={salary}
                    onChange={(e) => setSalary(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>

              {/* Multi-group assignment for educators/teachers */}
              {ROLE_OPTIONS.find((r) => r.key === roleKey)?.isTeaching && (
                <div className="space-y-2 pt-2 border-t border-slate-100">
                  <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>
                      {lang === 'ar'
                        ? 'إسناد الأفواج (يمكن اختيار فوج أو أكثر)'
                        : 'Groupes assignés (sélection multiple)'}
                    </span>
                  </span>
                  <div className="flex flex-wrap gap-2">
                    {activeClasses.map((cls) => {
                      const checked = selectedGroupIds.includes(cls.id);
                      return (
                        <button
                          key={cls.id}
                          type="button"
                          onClick={() =>
                            setSelectedGroupIds((prev) => toggleGroupInArray(prev, cls.id))
                          }
                          className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                            checked
                              ? 'bg-[#0D9488] text-white border-[#0D9488]'
                              : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0D9488]/40'
                          }`}
                        >
                          {lang === 'ar' ? cls.nameAr : cls.nameFr}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {TRANSLATIONS[lang].cancel}
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors"
                >
                  {TRANSLATIONS[lang].save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Quick Class Assignment Modal */}
      {assignModalStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setAssignModalStaff(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {lang === 'ar' ? 'إسناد الأفواج' : 'Affecter aux groupes'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar' ? assignModalStaff.fullNameAr : assignModalStaff.fullNameFr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalStaff(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-2">
              {activeClasses.map((cls) => {
                const active = assignDraftIds.includes(cls.id);
                return (
                  <button
                    key={cls.id}
                    type="button"
                    onClick={() =>
                      setAssignDraftIds((prev) => toggleGroupInArray(prev, cls.id))
                    }
                    className={`w-full p-3 rounded-xl border flex items-center justify-between text-start text-sm font-bold transition-all ${
                      active
                        ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0F766E]'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <span>{lang === 'ar' ? cls.nameAr : cls.nameFr}</span>
                    {active && <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />}
                  </button>
                );
              })}
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setAssignModalStaff(null)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {TRANSLATIONS[lang].cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onAssignStaffGroups(assignModalStaff.id, assignDraftIds);
                  setAssignModalStaff(null);
                }}
                className="h-10 px-5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E]"
              >
                {lang === 'ar' ? 'حفظ ومزامنة' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leave / Absence & Substitute Coverage Modal */}
      {leaveModalStaff && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setLeaveModalStaff(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {lang === 'ar'
                    ? 'تسيير العطلة والمربية البديلة'
                    : 'Statut RH & remplacement'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar' ? leaveModalStaff.fullNameAr : leaveModalStaff.fullNameFr}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setLeaveModalStaff(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2">
              {(['active', 'leave', 'absent'] as StaffAttendanceStatus[]).map((st) => {
                const meta = HR_STATUS_META[st];
                const selected = leaveDraftStatus === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setLeaveDraftStatus(st)}
                    className={`h-11 rounded-xl border text-xs font-extrabold transition-all ${
                      selected
                        ? 'border-[#1E3A8A] bg-[#1E3A8A] text-white'
                        : 'border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {lang === 'ar' ? meta.ar : meta.fr}
                  </button>
                );
              })}
            </div>

            {(leaveDraftStatus === 'leave' || leaveDraftStatus === 'absent') && (
              <label className="block space-y-1.5 pt-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar'
                    ? 'تعيين مربية بديلة لتغطية الفوج'
                    : 'Désigner un(e) remplaçant(e)'}
                </span>
                <select
                  value={leaveSubId}
                  onChange={(e) => setLeaveSubId(e.target.value)}
                  className={inputClass}
                >
                  <option value="">
                    {lang === 'ar' ? '— بدون بديل حالياً —' : '— Aucun remplaçant —'}
                  </option>
                  {staff
                    .filter((s) => s.id !== leaveModalStaff.id)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {lang === 'ar' ? `${s.fullNameAr} (${s.roleAr})` : `${s.fullNameFr} (${s.roleFr})`}
                      </option>
                    ))}
                </select>
              </label>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setLeaveModalStaff(null)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {TRANSLATIONS[lang].cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  onUpdateHrStatus(
                    leaveModalStaff.id,
                    leaveDraftStatus,
                    leaveDraftStatus === 'active' ? undefined : leaveSubId || undefined
                  );
                  setLeaveModalStaff(null);
                }}
                className="h-10 px-5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E]"
              >
                {lang === 'ar' ? 'تحديث الحالة' : 'Mettre à jour'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Edit Staff Profile Modal (read-only Employee ID + Transfer History Timeline) */}
      {editModalStaff && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
          onClick={() => setEditModalStaff(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-2xl max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-slate-100 space-y-3">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar
                    name={lang === 'ar' ? editModalStaff.fullNameAr : editModalStaff.fullNameFr}
                    size="md"
                    tone={editModalStaff.tone}
                  />
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                        {lang === 'ar' ? 'تعديل بيانات الموظف' : 'Modifier le profil employé'}
                      </h3>
                      <span
                        dir="ltr"
                        className="px-2 py-0.5 rounded bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-[11px] font-bold"
                      >
                        {getStaffOfficialId(editModalStaff)}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate">
                      {lang === 'ar' ? editModalStaff.fullNameAr : editModalStaff.fullNameFr}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditModalStaff(null)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Profile / History sub-tabs */}
              <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70 w-fit">
                <button
                  type="button"
                  onClick={() => setEditTab('profile')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    editTab === 'profile'
                      ? 'bg-white text-[#1E3A8A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  {lang === 'ar' ? 'البيانات الشخصية والمهنية' : 'Informations & contrat'}
                </button>
                <button
                  type="button"
                  onClick={() => setEditTab('history')}
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition-all inline-flex items-center gap-1.5 ${
                    editTab === 'history'
                      ? 'bg-white text-[#1E3A8A] shadow-xs'
                      : 'text-slate-600'
                  }`}
                >
                  <History className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar' ? 'سجل التحويلات' : 'Historique transferts'} (
                    {staffTransfers.filter((tr) => tr.staffId === editModalStaff.id).length})
                  </span>
                </button>
              </div>
            </div>

            {editTab === 'profile' ? (
              <form onSubmit={handleEditSubmit} className="p-6 space-y-4">
                {/* Read-only Employee ID banner */}
                <div className="rounded-xl bg-slate-50 border border-slate-200 px-4 py-2.5 flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-600">
                    {lang === 'ar'
                      ? 'الرقم المهني الرسمي (للقراءة فقط)'
                      : 'Matricule officiel (lecture seule)'}
                  </span>
                  <span
                    dir="ltr"
                    className="px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] font-mono text-xs font-extrabold"
                  >
                    {getStaffOfficialId(editModalStaff)}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'الاسم الكامل (عربي) *' : 'Nom complet (AR) *'}
                    </span>
                    <input
                      required
                      dir="rtl"
                      value={editNameAr}
                      onChange={(e) => setEditNameAr(e.target.value)}
                      className={inputClass}
                    />
                  </label>
                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'الاسم الكامل (فرنسي)' : 'Nom complet (FR)'}
                    </span>
                    <input
                      dir="ltr"
                      value={editNameFr}
                      onChange={(e) => setEditNameFr(e.target.value)}
                      className={inputClass}
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'الوظيفة / الرتبة *' : 'Poste / Fonction *'}
                    </span>
                    <select
                      value={editRoleKey}
                      onChange={(e) => setEditRoleKey(e.target.value as StaffRoleKey)}
                      className={inputClass}
                    >
                      {ROLE_OPTIONS.map((r) => (
                        <option key={r.key} value={r.key}>
                          {lang === 'ar' ? r.ar : r.fr}
                        </option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'رقم الهاتف *' : 'Téléphone *'}
                    </span>
                    <input
                      required
                      dir="ltr"
                      value={editPhone}
                      onChange={(e) => setEditPhone(e.target.value)}
                      className={`${inputClass} tabular-nums`}
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'رقم بطاقة التعريف الوطنية (CIN)' : 'N° Carte Nationale (CIN)'}
                    </span>
                    <input
                      dir="ltr"
                      value={editNationalId}
                      onChange={(e) => setEditNationalId(e.target.value)}
                      className={`${inputClass} font-mono tabular-nums`}
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'تاريخ التوظيف' : "Date d'embauche"}
                    </span>
                    <input
                      type="date"
                      value={editHireDate}
                      onChange={(e) => setEditHireDate(e.target.value)}
                      className={`${inputClass} tabular-nums`}
                    />
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'نوع العقد' : 'Type de contrat'}
                    </span>
                    <select
                      value={editContractType}
                      onChange={(e) => setEditContractType(e.target.value as ContractType)}
                      className={inputClass}
                    >
                      <option value="permanent">
                        {lang === 'ar' ? CONTRACT_LABELS.permanent.ar : CONTRACT_LABELS.permanent.fr}
                      </option>
                      <option value="fixed">
                        {lang === 'ar' ? CONTRACT_LABELS.fixed.ar : CONTRACT_LABELS.fixed.fr}
                      </option>
                      <option value="intern">
                        {lang === 'ar' ? CONTRACT_LABELS.intern.ar : CONTRACT_LABELS.intern.fr}
                      </option>
                    </select>
                  </label>

                  <label className="space-y-1">
                    <span className="text-xs font-semibold text-slate-700">
                      {lang === 'ar' ? 'الراتب الشهري (دج)' : 'Salaire mensuel (DZD)'}
                    </span>
                    <input
                      type="number"
                      step={500}
                      min={10000}
                      dir="ltr"
                      value={editSalary}
                      onChange={(e) => setEditSalary(e.target.value)}
                      className={`${inputClass} tabular-nums`}
                    />
                  </label>
                </div>

                {ROLE_OPTIONS.find((r) => r.key === editRoleKey)?.isTeaching && (
                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <span className="text-xs font-bold text-slate-700 inline-flex items-center gap-1.5">
                      <Layers className="w-3.5 h-3.5 text-[#0D9488]" />
                      <span>
                        {lang === 'ar' ? 'الأفواج المسندة للموظف' : 'Groupes assignés'}
                      </span>
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {activeClasses.map((cls) => {
                        const checked = editGroupIds.includes(cls.id);
                        return (
                          <button
                            key={cls.id}
                            type="button"
                            onClick={() =>
                              setEditGroupIds((prev) => toggleGroupInArray(prev, cls.id))
                            }
                            className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${
                              checked
                                ? 'bg-[#0D9488] text-white border-[#0D9488]'
                                : 'bg-slate-50 text-slate-700 border-slate-200 hover:border-[#0D9488]/40'
                            }`}
                          >
                            {lang === 'ar' ? cls.nameAr : cls.nameFr}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setEditModalStaff(null)}
                    className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    {TRANSLATIONS[lang].cancel}
                  </button>
                  <button
                    type="submit"
                    className="h-11 px-6 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold hover:bg-[#1E3A8A]/90 transition-colors"
                  >
                    {lang === 'ar' ? 'حفظ التعديلات' : 'Enregistrer les modifications'}
                  </button>
                </div>
              </form>
            ) : (
              <div className="p-6 space-y-4">
                {(() => {
                  const memberHistory = staffTransfers
                    .filter((tr) => tr.staffId === editModalStaff.id)
                    .sort((a, b) => b.date.localeCompare(a.date));
                  return (
                    <>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-600">
                          {lang === 'ar'
                            ? 'المسار الزمني الكامل لتحويلات وتعيينات الموظف'
                            : 'Chronologie complète des mutations et transferts'}
                        </p>
                        {memberHistory.length > 0 && (
                          <button
                            type="button"
                            onClick={() =>
                              handleExportStaffTransfers(
                                memberHistory,
                                getStaffOfficialId(editModalStaff)
                              )
                            }
                            className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-[11px] font-bold hover:bg-emerald-600 hover:text-white transition-colors"
                          >
                            <FileSpreadsheet className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'تصدير Excel' : 'Exporter Excel'}</span>
                          </button>
                        )}
                      </div>

                      {memberHistory.length === 0 ? (
                        <div className="py-10 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-200 space-y-2">
                          <History className="w-7 h-7 text-slate-300 mx-auto" />
                          <p className="text-xs font-semibold text-slate-500">
                            {lang === 'ar'
                              ? 'لا توجد عمليات تحويل مسجلة لهذا الموظف بعد.'
                              : 'Aucun transfert enregistré pour cet employé.'}
                          </p>
                        </div>
                      ) : (
                        <div className="relative ps-5 space-y-3 before:content-[''] before:absolute before:top-2 before:bottom-2 before:start-[7px] before:w-0.5 before:bg-slate-200">
                          {memberHistory.map((rec) => (
                            <div
                              key={rec.id}
                              className="relative rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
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
                                  <span className="text-[11px] font-bold text-slate-500 tabular-nums">
                                    {formatShortDate(rec.date, lang)}
                                  </span>
                                  <span dir="ltr" className="text-[10px] font-mono text-slate-400">
                                    {rec.decisionNumber}
                                  </span>
                                </div>
                                <p className="text-xs font-extrabold text-slate-900">
                                  {lang === 'ar'
                                    ? `${rec.type === 'inter' ? rec.fromSchoolNameAr : `${rec.fromRoleAr}${rec.fromGroupNamesAr ? ` (${rec.fromGroupNamesAr})` : ''}`} ← ${rec.type === 'inter' ? rec.toSchoolNameAr : `${rec.toRoleAr ?? rec.fromRoleAr}${rec.toGroupNamesAr ? ` (${rec.toGroupNamesAr})` : ''}`}`
                                    : `${rec.type === 'inter' ? rec.fromSchoolNameFr : `${rec.fromRoleFr}${rec.fromGroupNamesFr ? ` (${rec.fromGroupNamesFr})` : ''}`} → ${rec.type === 'inter' ? rec.toSchoolNameFr : `${rec.toRoleFr ?? rec.fromRoleFr}${rec.toGroupNamesFr ? ` (${rec.toGroupNamesFr})` : ''}`}`}
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {lang === 'ar' ? rec.reasonAr : rec.reasonFr}
                                </p>
                              </div>
                              {onOpenStaffDecision && (
                                <button
                                  type="button"
                                  onClick={() => onOpenStaffDecision(rec, editModalStaff)}
                                  className="inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-lg border border-slate-200 bg-slate-50 hover:bg-[#1E3A8A] hover:text-white text-[11px] font-bold text-slate-700 transition-colors shrink-0"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'طباعة المقرر' : 'Décision A4'}</span>
                                </button>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </>
                  );
                })()}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Safe Delete & Offboarding Confirmation Modal */}
      {deleteTarget &&
        (() => {
          const assignedIds = getMemberGroupIds(deleteTarget);
          const assignedActiveGroups = activeClasses.filter((c) => assignedIds.includes(c.id));
          const otherMembers = staff.filter((s) => s.id !== deleteTarget.id);
          const hasActiveGroups = assignedActiveGroups.length > 0;

          return (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
              onClick={() => setDeleteTarget(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                className="w-full max-w-md rounded-2xl bg-white shadow-2xl p-6 space-y-4 animate-slide-up"
                onClick={(e) => e.stopPropagation()}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                      <Trash2 className="w-5 h-5" />
                    </span>
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900">
                        {lang === 'ar' ? 'تأكيد حذف الموظف بأمان' : 'Supprimer le membre'}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lang === 'ar' ? deleteTarget.fullNameAr : deleteTarget.fullNameFr} ·{' '}
                        <span dir="ltr" className="font-mono text-[#1E3A8A] font-bold">
                          {getStaffOfficialId(deleteTarget)}
                        </span>
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>

                {hasActiveGroups ? (
                  <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 space-y-3">
                    <div className="flex items-start gap-2 text-amber-900">
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
                      <p className="text-xs font-bold leading-relaxed">
                        {lang === 'ar'
                          ? `تنبيه: هذا الموظف مُسند حالياً إلى ${assignedActiveGroups.length} فوج نشط (${assignedActiveGroups.map((g) => g.nameAr).join('، ')}). يرجى اختيار إعادة إسناد الأفواج لموظف بديل أو فك إسنادها قبل إتمام الحذف:`
                          : `Attention : cet employé est assigné à ${assignedActiveGroups.length} groupe(s) actif(s) (${assignedActiveGroups.map((g) => g.nameFr).join(', ')}). Veuillez réaffecter ou libérer ces groupes avant suppression :`}
                      </p>
                    </div>

                    <div className="space-y-2">
                      {otherMembers.length > 0 && (
                        <label className="flex items-start gap-2 p-2.5 rounded-lg bg-white border border-amber-200/80 cursor-pointer">
                          <input
                            type="radio"
                            name="delete-mode"
                            checked={deleteMode === 'reassign'}
                            onChange={() => setDeleteMode('reassign')}
                            className="mt-1 accent-[#0D9488]"
                          />
                          <div className="flex-1 space-y-1.5">
                            <span className="text-xs font-bold text-slate-800 block">
                              {lang === 'ar'
                                ? 'إعادة إسناد الأفواج لموظف آخر تلقائياً'
                                : 'Réaffecter les groupes à un collègue'}
                            </span>
                            {deleteMode === 'reassign' && (
                              <select
                                value={deleteReassignId}
                                onChange={(e) => setDeleteReassignId(e.target.value)}
                                className="w-full h-9 px-2.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-800 bg-slate-50"
                              >
                                {otherMembers.map((m) => (
                                  <option key={m.id} value={m.id}>
                                    {lang === 'ar'
                                      ? `${m.fullNameAr} (${m.roleAr})`
                                      : `${m.fullNameFr} (${m.roleFr})`}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </label>
                      )}

                      <label className="flex items-center gap-2 p-2.5 rounded-lg bg-white border border-amber-200/80 cursor-pointer">
                        <input
                          type="radio"
                          name="delete-mode"
                          checked={deleteMode === 'unassign'}
                          onChange={() => setDeleteMode('unassign')}
                          className="accent-red-600"
                        />
                        <span className="text-xs font-bold text-slate-800">
                          {lang === 'ar'
                            ? 'فك إسناد الأفواج وإتمام الحذف'
                            : 'Libérer les groupes et supprimer'}
                        </span>
                      </label>
                    </div>
                  </div>
                ) : (
                  <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                    {lang === 'ar'
                      ? 'هل أنت متأكد من حذف هذا الموظف من قائمة الموظفين والرواتب؟ لا يمكن التراجع عن هذا الإجراء.'
                      : 'Voulez-vous vraiment supprimer ce membre de l’annuaire et de la paie ? Cette action est irréversible.'}
                  </p>
                )}

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(null)}
                    className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
                  >
                    {TRANSLATIONS[lang].cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      const reassignId =
                        hasActiveGroups && deleteMode === 'reassign' && deleteReassignId
                          ? deleteReassignId
                          : undefined;
                      onDeleteStaff?.(deleteTarget.id, reassignId);
                      setDeleteTarget(null);
                    }}
                    className="h-10 px-5 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>
                      {hasActiveGroups && deleteMode === 'reassign'
                        ? lang === 'ar'
                          ? 'إعادة الإسناد وحذف الموظف'
                          : 'Réaffecter & supprimer'
                        : lang === 'ar'
                        ? 'تأكيد الحذف النهائي'
                        : 'Confirmer la suppression'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          );
        })()}

      {/* Staff Transfer Modal */}
      {activeSchool && onExecuteStaffTransfer && onOpenStaffDecision && (
        <StaffTransferModal
          open={!!transferTarget}
          onClose={() => setTransferTarget(null)}
          staffMember={transferTarget}
          activeSchool={activeSchool}
          schools={schools}
          classes={classes}
          roleOptions={ROLE_OPTIONS}
          history={
            transferTarget
              ? staffTransfers.filter((tr) => tr.staffId === transferTarget.id)
              : []
          }
          lang={lang}
          onExecuteTransfer={onExecuteStaffTransfer}
          onPrintDecision={onOpenStaffDecision}
        />
      )}

      {/* Full Staff Transfer Archive & Excel Export Modal */}
      {transferLogOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setTransferLogOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-2xl bg-white shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white flex flex-wrap items-center justify-between gap-3 px-6 py-4 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
                  <History className="w-4 h-4" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-slate-900">
                    {lang === 'ar'
                      ? 'أرشيف وسجل تحويلات الموظفين'
                      : 'Archive des transferts du personnel'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? `${schoolTransfers.length} سجل تحويل مسجل`
                      : `${schoolTransfers.length} transfert(s) archivé(s)`}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={schoolTransfers.length === 0}
                  onClick={() => handleExportStaffTransfers(schoolTransfers, activeSchool?.code ?? 'school')}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-40"
                >
                  <FileSpreadsheet className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'تصدير إلى Excel' : 'Exporter Excel'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setTransferLogOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-6">
              {schoolTransfers.length === 0 ? (
                <div className="py-12 text-center space-y-2">
                  <History className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-sm font-semibold text-slate-500">
                    {lang === 'ar'
                      ? 'لا توجد عمليات تحويل موظفين مسجلة بعد.'
                      : 'Aucun transfert de personnel enregistré.'}
                  </p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 text-slate-500 border-b border-slate-200">
                      <tr>
                        <th className="py-3 px-3 text-start font-bold">
                          {lang === 'ar' ? 'الموظف' : 'Employé'}
                        </th>
                        <th className="py-3 px-3 text-start font-bold">
                          {lang === 'ar' ? 'النوع' : 'Type'}
                        </th>
                        <th className="py-3 px-3 text-start font-bold">
                          {lang === 'ar' ? 'المسار (من ← إلى)' : 'Trajet'}
                        </th>
                        <th className="py-3 px-3 text-start font-bold">
                          {lang === 'ar' ? 'التاريخ والسبب' : 'Date & Motif'}
                        </th>
                        <th className="py-3 px-3 text-end font-bold">
                          {lang === 'ar' ? 'المقرر' : 'Décision'}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {schoolTransfers.map((rec) => {
                        const memberObj = staff.find((s) => s.id === rec.staffId) ?? null;
                        return (
                          <tr key={rec.id} className="hover:bg-slate-50/70">
                            <td className="py-3 px-3">
                              <p className="font-bold text-slate-900">
                                {lang === 'ar' ? rec.staffNameAr : rec.staffNameFr}
                              </p>
                              <p dir="ltr" className="font-mono text-[10px] text-[#1E3A8A] text-start">
                                {rec.employeeIdCode}
                              </p>
                            </td>
                            <td className="py-3 px-3">
                              <span
                                className={`px-2 py-0.5 rounded text-[10px] font-bold whitespace-nowrap ${
                                  rec.type === 'inter'
                                    ? 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                                    : 'bg-[#0D9488]/12 text-[#0F766E]'
                                }`}
                              >
                                {rec.type === 'inter'
                                  ? lang === 'ar'
                                    ? 'بين مؤسسات'
                                    : 'Inter-écoles'
                                  : lang === 'ar'
                                  ? 'داخلي'
                                  : 'Interne'}
                              </span>
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-semibold text-slate-800">
                                {lang === 'ar'
                                  ? `${rec.type === 'inter' ? rec.fromSchoolNameAr : `${rec.fromRoleAr}${rec.fromGroupNamesAr ? ` (${rec.fromGroupNamesAr})` : ''}`}`
                                  : `${rec.type === 'inter' ? rec.fromSchoolNameFr : `${rec.fromRoleFr}${rec.fromGroupNamesFr ? ` (${rec.fromGroupNamesFr})` : ''}`}`}
                              </p>
                              <p className="text-[#0F766E] font-bold">
                                {lang === 'ar'
                                  ? `← ${rec.type === 'inter' ? rec.toSchoolNameAr : `${rec.toRoleAr ?? rec.fromRoleAr}${rec.toGroupNamesAr ? ` (${rec.toGroupNamesAr})` : ''}`}`
                                  : `→ ${rec.type === 'inter' ? rec.toSchoolNameFr : `${rec.toRoleFr ?? rec.fromRoleFr}${rec.toGroupNamesFr ? ` (${rec.toGroupNamesFr})` : ''}`}`}
                              </p>
                            </td>
                            <td className="py-3 px-3">
                              <p className="font-bold text-slate-700 tabular-nums">
                                {formatShortDate(rec.date, lang)}
                              </p>
                              <p className="text-slate-500">
                                {lang === 'ar' ? rec.reasonAr : rec.reasonFr}
                              </p>
                            </td>
                            <td className="py-3 px-3 text-end">
                              {onOpenStaffDecision && (
                                <button
                                  type="button"
                                  onClick={() => onOpenStaffDecision(rec, memberObj)}
                                  className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-[#1E3A8A] hover:text-white text-[11px] font-bold text-slate-700 transition-colors whitespace-nowrap"
                                >
                                  <Printer className="w-3.5 h-3.5" />
                                  <span>{lang === 'ar' ? 'A4' : 'A4'}</span>
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Absence Payroll Deduction Modal */}
      {deductionTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setDeductionTarget(null)}
        >
          <form
            onSubmit={handleSaveDeduction}
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {lang === 'ar'
                    ? 'خصم الغياب من الراتب (دج)'
                    : 'Retenue sur salaire (DZD)'}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar'
                    ? `${deductionTarget.fullNameAr} — القاعدي: ${formatDZD(deductionTarget.monthlySalary, lang)}`
                    : `${deductionTarget.fullNameFr} — Base : ${formatDZD(deductionTarget.monthlySalary, lang)}`}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDeductionTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setDedMode('auto')}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  dedMode === 'auto' ? 'bg-white text-[#1E3A8A] shadow-xs' : 'text-slate-600'
                }`}
              >
                {lang === 'ar' ? 'حساب تلقائي بالأيام' : 'Calcul par jours'}
              </button>
              <button
                type="button"
                onClick={() => setDedMode('manual')}
                className={`py-2 rounded-lg text-xs font-bold transition-all ${
                  dedMode === 'manual' ? 'bg-white text-[#1E3A8A] shadow-xs' : 'text-slate-600'
                }`}
              >
                {lang === 'ar' ? 'مبلغ مخصص (دج)' : 'Montant manuel'}
              </button>
            </div>

            {dedMode === 'auto' ? (
              <div className="grid grid-cols-2 gap-3">
                <label className="space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    {lang === 'ar' ? 'أيام الغياب غير المبرر' : 'Jours absents'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={30}
                    dir="ltr"
                    value={dedDays}
                    onChange={(e) => setDedDays(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    {lang === 'ar' ? 'قيمة اليوم (دج)' : 'Taux / jour (DZD)'}
                  </span>
                  <input
                    type="number"
                    min={0}
                    step={100}
                    dir="ltr"
                    value={dedDailyRate}
                    onChange={(e) => setDedDailyRate(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>
            ) : (
              <label className="block space-y-1">
                <span className="text-xs font-bold text-slate-700">
                  {lang === 'ar' ? 'مبلغ الخصم الإجمالي (دج)' : 'Montant de la retenue (DZD)'}
                </span>
                <input
                  type="number"
                  min={0}
                  max={deductionTarget.monthlySalary}
                  step={100}
                  dir="ltr"
                  value={dedManualAmount}
                  onChange={(e) => setDedManualAmount(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
            )}

            <label className="block space-y-1">
              <span className="text-xs font-bold text-slate-700">
                {lang === 'ar' ? 'السبب / الملاحظة' : 'Motif'}
              </span>
              <input
                value={dedReason}
                onChange={(e) => setDedReason(e.target.value)}
                className={inputClass}
              />
            </label>

            {(() => {
              const previewDed =
                dedMode === 'auto'
                  ? Math.min(
                      deductionTarget.monthlySalary,
                      Math.round((Number(dedDays) || 0) * (Number(dedDailyRate) || 0))
                    )
                  : Math.min(
                      deductionTarget.monthlySalary,
                      Math.max(0, Number(dedManualAmount) || 0)
                    );
              const previewNet = Math.max(0, deductionTarget.monthlySalary - previewDed);
              return (
                <div className="rounded-xl bg-[#F0FDFA] border border-[#0D9488]/30 p-3.5 flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-semibold text-red-600 tabular-nums">
                      {lang === 'ar'
                        ? `الخصم المطبق: −${formatDZD(previewDed, lang)}`
                        : `Retenue : −${formatDZD(previewDed, lang)}`}
                    </p>
                    <p className="text-xs font-extrabold text-[#1E3A8A] mt-0.5">
                      {lang === 'ar' ? 'الصافي للدفع:' : 'Net à payer :'}
                    </p>
                  </div>
                  <p className="text-lg font-extrabold text-[#0F766E] tabular-nums">
                    {formatDZD(previewNet, lang)}
                  </p>
                </div>
              );
            })()}

            <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
              {deductionTarget.absenceDeduction && (
                <button
                  type="button"
                  onClick={() => {
                    onUpdateStaff?.(deductionTarget.id, { absenceDeduction: undefined });
                    setDeductionTarget(null);
                  }}
                  className="text-xs font-bold text-red-600 hover:underline"
                >
                  {lang === 'ar' ? 'إلغاء الخصم' : 'Supprimer'}
                </button>
              )}
              <div className="flex items-center gap-2 ms-auto">
                <button
                  type="button"
                  onClick={() => setDeductionTarget(null)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
                >
                  {TRANSLATIONS[lang].cancel}
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E]"
                >
                  {lang === 'ar' ? 'تطبيق الخصم وتحديث الصافي' : 'Appliquer'}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
