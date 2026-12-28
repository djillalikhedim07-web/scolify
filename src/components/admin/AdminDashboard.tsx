import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowLeftRight,
  ArrowRight,
  Banknote,
  BarChart3,
  Bell,
  BellRing,
  BookMarked,
  BookOpen,
  Bus,
  CalendarClock,
  CalendarOff,
  Check,
  CheckCircle2,
  ClipboardList,
  Crown,
  FileSpreadsheet,
  GraduationCap,
  Inbox,
  Layers,
  LayoutDashboard,
  Lock,
  Megaphone,
  Menu,
  MessageCircle,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Receipt,
  TrendingUp,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  Utensils,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AbsenceRequest,
  AdminNotification,
  Announcement,
  ArchivedMonthRecord,
  AttendanceStatus,
  BusRoute,
  CanteenDayPlan,
  ClassGroup,
  CurriculumSubject,
  DocumentRequest,
  ExpenseRecord,
  GradeEntry,
  GradeLockConfig,
  GradeSubmissionMeta,
  GradeSubject,
  HomeworkItem,
  Language,
  MonthlyFinancialSnapshot,
  PlanType,
  PreRegistrationRequest,
  PrimaryLevelCode,
  PrimaryStudentEval,
  PublishedClassMeta,
  PublishedStudentReportMeta,
  RevenuePoint,
  School,
  StaffAttendanceStatus,
  StaffDayLogEntry,
  StaffMember,
  StaffTransferRecord,
  Student,
  StudentDayLogEntry,
  StudentDayStatus,
  StudentTransportAssignment,
  SubjectExemption,
  TermKey,
  TransferRecord,
  TransportStatus,
  TuitionPackage,
} from '../../types';
import { formatDZD, formatShortDate, tr, TRANSLATIONS } from '../../i18n';
import { hasFeature, SAAS_PLANS, type FeatureKey } from '../../data/plans';
import { RevenueChart } from './RevenueChart';
import { StudentTable } from './StudentTable';
import { StudentModal } from './StudentModal';
import { AttendanceTracker } from './AttendanceTracker';
import { AttendanceReportsPanel } from './AttendanceReportsPanel';
import { AnnouncementsPanel } from './AnnouncementsPanel';
import { StaffPanel } from './StaffPanel';
import { ClassesPanel } from './ClassesPanel';
import { CurriculumPanel } from './CurriculumPanel';
import { TransfersPanel } from './TransfersPanel';
import { TransferModal } from './TransferModal';
import { TransportPanel } from './TransportPanel';
import { CanteenPanel } from './CanteenPanel';
import { ExpensesPanel } from './ExpensesPanel';
import { PreRegistrationPanel } from './PreRegistrationPanel';
import { AcademicsPanel } from './AcademicsPanel';
import { ReceiptModal } from '../ReceiptModal';
import { TransferCertificateModal } from '../TransferCertificateModal';
import { StaffTransferDecisionModal } from '../StaffTransferDecisionModal';
import type { StaffTransferPayload } from './StaffTransferModal';
import { WhatsAppReminderModal } from '../WhatsAppReminderModal';
import { PublicRegistrationModal } from '../PublicRegistrationModal';
import {
  OfficialDocumentModal,
  type OfficialDocPayload,
} from './OfficialDocumentModal';
import { DocumentRequestsInbox } from './DocumentRequestsInbox';
import { FulfilledDocumentModal } from '../FulfilledDocumentModal';
import { FeatureGateCard } from '../FeatureGateCard';
import { PlansSection } from '../PlansModal';
import { TuitionPackagesPanel } from './TuitionPackagesPanel';
import { PrimaryEvaluationPanel } from './PrimaryEvaluationPanel';
import { BrandAboutFooter } from './BrandAboutFooter';
import { Avatar } from '../Avatar';
import { BrandMark } from '../BrandMark';
import { SchoolBadge } from '../SchoolBadge';
import { getSchoolStageScope, getStageScopeMeta } from '../../data/educationLevels';
import { SchoolSelector } from '../SchoolSelector';

type PrimaryTab =
  | 'overview'
  | 'students'
  | 'pedagogy'
  | 'staff'
  | 'attendance'
  | 'finance'
  | 'transport-canteen';

type StudentsSubTab = 'list' | 'classes' | 'transfers' | 'prereg';
type PedagogySubTab = 'curriculum' | 'grades' | 'primary-dz' | 'homework';
type StaffSubTab = 'directory' | 'assignments' | 'leaves' | 'requests';
type AttendanceSubTab = 'daily' | 'student-reports' | 'staff-reports';
type FinanceSubTab = 'tuition' | 'packages' | 'expenses' | 'payroll' | 'plan';
type TransportCanteenSubTab = 'transport' | 'canteen';

interface SubTabItem {
  id: string;
  label: string;
  icon: React.ReactNode;
  badge?: number;
  feature?: FeatureKey;
}

interface AdminDashboardProps {
  schools: School[];
  activeSchool: School;
  onChangeSchool: (schoolId: string) => void;
  onChangeSchoolPlan: (schoolId: string, plan: PlanType) => void;
  students: Student[];
  allStudents: Student[];
  classes: ClassGroup[];
  allClasses: ClassGroup[];
  transfers: TransferRecord[];
  staffTransfers: StaffTransferRecord[];
  staff: StaffMember[];
  announcements: Announcement[];
  revenueSeries: RevenuePoint[];
  remindedIds: string[];
  busRoutes: BusRoute[];
  transportAssignments: StudentTransportAssignment[];
  canteenMenu: CanteenDayPlan[];
  expenses: ExpenseRecord[];
  preRegistrations: PreRegistrationRequest[];
  absenceRequests: AbsenceRequest[];
  homework: HomeworkItem[];
  gradesByStudent: Record<string, GradeSubject[]>;
  curriculumSubjects: CurriculumSubject[];
  exemptions: SubjectExemption[];
  gradebook: Record<string, Record<string, GradeEntry>>;
  publishedClasses: Record<string, PublishedClassMeta>;
  publishedStudentReports?: Record<TermKey, Record<string, PublishedStudentReportMeta>>;
  submittedClasses?: Record<string, GradeSubmissionMeta>;
  lang: Language;
  onSaveStudent: (
    data: Omit<Student, 'id' | 'schoolId' | 'attendance' | 'checkInTime' | 'enrollmentDate'>,
    editingId?: string
  ) => void;
  onDeleteStudent: (studentId: string) => void;
  onTogglePayment: (studentId: string) => void;
  onSendReminder: (student: Student) => void;
  onWhatsAppSent: (student: Student) => void;
  onReceiptOpened: () => void;
  onUpdateAttendance: (studentId: string, status: AttendanceStatus) => void;
  onMarkAllPresent: (classId: string) => void;
  onSaveAttendance: (className: string, classId?: string) => void;
  onSaveClass: (data: Omit<ClassGroup, 'id' | 'schoolId'>, editingId?: string) => void;
  onToggleArchiveClass: (classId: string) => void;
  onDeleteClass: (classId: string) => void;
  onExecuteTransfer: (
    payload: Omit<TransferRecord, 'id' | 'certificateNumber'>,
    generateCertificate: boolean
  ) => TransferRecord;
  onToggleSalaryStatus: (staffId: string) => void;
  onAddStaff: (member: Omit<StaffMember, 'id' | 'schoolId' | 'lastPaidDate'>) => void;
  onUpdateStaff: (
    staffId: string,
    updates: Partial<Omit<StaffMember, 'id' | 'schoolId' | 'employeeIdCode'>>
  ) => void;
  onDeleteStaff: (staffId: string, reassignToStaffId?: string) => void;
  onExecuteStaffTransfer: (payload: StaffTransferPayload) => StaffTransferRecord;
  onAssignStaffGroups: (staffId: string, groupIds: string[]) => void;
  onUpdateHrStatus: (
    staffId: string,
    status: StaffAttendanceStatus,
    substituteStaffId?: string
  ) => void;
  onAddAnnouncement: (ann: Omit<Announcement, 'id' | 'schoolId' | 'date'>) => void;
  onDeleteAnnouncement: (id: string) => void;
  onAddBusRoute: (route: Omit<BusRoute, 'id' | 'schoolId'>) => void;
  onAssignStudentRoute: (studentId: string, routeId: string | null) => void;
  onUpdateTransportStatus: (studentId: string, status: TransportStatus) => void;
  onAddExpense: (exp: Omit<ExpenseRecord, 'id' | 'schoolId'>) => void;
  onDeleteExpense: (id: string) => void;
  onApprovePreReg: (req: PreRegistrationRequest) => void;
  onRejectPreReg: (id: string) => void;
  onSubmitPublicPreReg: (
    req: Omit<PreRegistrationRequest, 'id' | 'schoolId' | 'submittedAt' | 'status'>
  ) => void;
  onApproveAbsence: (id: string) => void;
  onAddHomework: (item: Omit<HomeworkItem, 'id' | 'schoolId' | 'createdAt'>) => void;
  onDeleteHomework: (id: string) => void;
  onSaveSubject: (
    data: Omit<CurriculumSubject, 'id' | 'schoolId' | 'order'>,
    editingId?: string
  ) => void;
  onReorderSubject: (subjectId: string, direction: 'up' | 'down') => void;
  onDeleteSubject: (subjectId: string) => void;
  onAddExemption: (studentId: string, subjectId: string, reasonAr: string, reasonFr: string) => void;
  onRemoveExemption: (exemptionId: string) => void;
  onUpdateGradeEntry?: (
    studentId: string,
    subjectId: string,
    patch: Partial<GradeEntry>
  ) => void;
  onToggleStudentReportPublish?: (studentId: string, term?: TermKey) => void;
  onPublishClassGrades?: (classId: string, term?: TermKey) => void;
  studentLogs: Record<string, StudentDayLogEntry[]>;
  staffLogs: Record<string, StaffDayLogEntry[]>;
  archivedMonths: ArchivedMonthRecord[];
  onUpdateStudentDayStatus: (
    studentId: string,
    monthKey: string,
    date: string,
    status: StudentDayStatus
  ) => void;
  onLogStaffAttendance: (
    staffId: string,
    monthKey: string,
    entry: StaffDayLogEntry
  ) => void;
  onArchiveMonth: (academicYear: string, monthKey: string) => void;
  onImportStudents?: (rows: Record<string, string>[]) => void;
  onImportStaff?: (rows: Record<string, string>[]) => void;
  onImportGrades?: (classId: string, rows: Record<string, string>[]) => void;
  onImportTransfers?: (rows: Record<string, string>[]) => void;
  docRequests?: DocumentRequest[];
  onFulfillDocRequest?: (request: DocumentRequest) => void;
  termGradebook?: Record<TermKey, Record<string, Record<string, GradeEntry>>>;
  activeTerm?: TermKey;
  onChangeTerm?: (term: TermKey) => void;
  gradeLockConfig?: GradeLockConfig;
  onUpdateGradeLock?: (next: GradeLockConfig) => void;
  financialSnapshots?: MonthlyFinancialSnapshot[];
  onCloseFinancialMonth?: (monthKey: string) => void;
  tuitionPackages?: TuitionPackage[];
  onUpdateTuitionPackage?: (pkgId: string, updates: Partial<TuitionPackage>) => void;
  adminNotifications?: AdminNotification[];
  onMarkAllNotificationsRead?: () => void;
  primaryEvals?: Record<string, PrimaryStudentEval>;
  tamazightEnabled?: boolean;
  onToggleTamazight?: () => void;
  onUpdatePrimaryEval?: (
    studentId: string,
    updater: (prev: PrimaryStudentEval) => PrimaryStudentEval
  ) => void;
  onTogglePrimaryStudentPublish?: (studentId: string, term: TermKey) => void;
  onPublishPrimaryLevelResults?: (
    levelOrClassId: PrimaryLevelCode | string,
    term: TermKey
  ) => void;
  onSaveRemedialResults?: (student: Student, scores: Record<string, number>) => void;
}

export const AdminDashboard: React.FC<AdminDashboardProps> = ({
  schools,
  activeSchool,
  onChangeSchool,
  onChangeSchoolPlan,
  students,
  allStudents,
  classes,
  allClasses,
  transfers,
  staffTransfers,
  staff,
  announcements,
  revenueSeries,
  remindedIds,
  busRoutes,
  transportAssignments,
  canteenMenu,
  expenses,
  preRegistrations,
  absenceRequests,
  homework,
  gradesByStudent: _gradesByStudent,
  curriculumSubjects,
  exemptions,
  gradebook,
  publishedClasses,
  publishedStudentReports,
  submittedClasses = {},
  lang,
  onSaveStudent,
  onDeleteStudent,
  onTogglePayment,
  onSendReminder,
  onWhatsAppSent,
  onReceiptOpened,
  onUpdateAttendance,
  onMarkAllPresent,
  onSaveAttendance,
  onSaveClass,
  onToggleArchiveClass,
  onDeleteClass,
  onExecuteTransfer,
  onToggleSalaryStatus,
  onAddStaff,
  onUpdateStaff,
  onDeleteStaff,
  onExecuteStaffTransfer,
  onAssignStaffGroups,
  onUpdateHrStatus,
  onAddAnnouncement,
  onDeleteAnnouncement,
  onAddBusRoute,
  onAssignStudentRoute,
  onUpdateTransportStatus,
  onAddExpense,
  onDeleteExpense,
  onApprovePreReg,
  onRejectPreReg,
  onSubmitPublicPreReg,
  onApproveAbsence,
  onAddHomework,
  onDeleteHomework,
  onSaveSubject,
  onReorderSubject,
  onDeleteSubject,
  onAddExemption,
  onRemoveExemption,
  onUpdateGradeEntry,
  onToggleStudentReportPublish,
  onPublishClassGrades,
  studentLogs,
  staffLogs,
  archivedMonths,
  onUpdateStudentDayStatus,
  onLogStaffAttendance,
  onArchiveMonth,
  onImportStudents,
  onImportStaff,
  onImportGrades,
  onImportTransfers,
  docRequests = [],
  onFulfillDocRequest,
  termGradebook,
  activeTerm = 't1',
  onChangeTerm,
  gradeLockConfig,
  onUpdateGradeLock,
  financialSnapshots = [],
  onCloseFinancialMonth,
  tuitionPackages = [],
  onUpdateTuitionPackage,
  adminNotifications = [],
  onMarkAllNotificationsRead,
  primaryEvals = {},
  tamazightEnabled = false,
  onToggleTamazight,
  onUpdatePrimaryEval,
  onTogglePrimaryStudentPublish,
  onPublishPrimaryLevelResults,
  onSaveRemedialResults,
}) => {
  const t = TRANSLATIONS[lang].admin;
  const [activeTab, setActiveTab] = useState<PrimaryTab>('overview');
  const [studentsSubTab, setStudentsSubTab] = useState<StudentsSubTab>('list');
  const [pedagogySubTab, setPedagogySubTab] = useState<PedagogySubTab>('curriculum');
  const [staffSubTab, setStaffSubTab] = useState<StaffSubTab>('directory');
  const [attendanceSubTab, setAttendanceSubTab] = useState<AttendanceSubTab>('daily');
  const [financeSubTab, setFinanceSubTab] = useState<FinanceSubTab>('tuition');
  const [transportSubTab, setTransportSubTab] = useState<TransportCanteenSubTab>('transport');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [announcementsOpen, setAnnouncementsOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [receiptStudent, setReceiptStudent] = useState<Student | null>(null);
  const [whatsappStudent, setWhatsappStudent] = useState<Student | null>(null);
  const [transferStudent, setTransferStudent] = useState<Student | null>(null);
  const [certPayload, setCertPayload] = useState<{
    student: Student;
    record: TransferRecord;
  } | null>(null);
  const [staffDecisionPayload, setStaffDecisionPayload] = useState<{
    record: StaffTransferRecord;
    staffMember: StaffMember | null;
  } | null>(null);
  const [docPayload, setDocPayload] = useState<OfficialDocPayload | null>(null);
  const [viewingDocRequest, setViewingDocRequest] = useState<DocumentRequest | null>(null);
  const [publicPreRegOpen, setPublicPreRegOpen] = useState(false);
  const [studentsInitialFilter, setStudentsInitialFilter] = useState<'all' | 'paid' | 'overdue'>('all');

  const activeClassesList = useMemo(() => classes.filter((c) => !c.archived), [classes]);

  const scaledRevenueSeries = useMemo(() => {
    const mult = activeSchool.revenueMultiplier || 0.25;
    return revenueSeries.map((pt) => ({
      ...pt,
      collected: Math.round((pt.collected * mult) / 1000) * 1000,
      pending: Math.round((pt.pending * mult) / 1000) * 1000,
      studentsCount: Math.max(1, Math.round(pt.studentsCount * mult)),
    }));
  }, [revenueSeries, activeSchool.revenueMultiplier]);

  const kpis = useMemo(() => {
    const totalStudents = students.length;
    const interactivePresent = students.filter(
      (s) => s.attendance === 'present' || s.attendance === 'late'
    ).length;
    const attendanceRate =
      totalStudents > 0
        ? ((interactivePresent / totalStudents) * 100).toFixed(1)
        : '0.0';
    const paidSum = students
      .filter((s) => s.paymentStatus === 'paid')
      .reduce((acc, s) => acc + s.monthlyFee, 0);
    const overdueList = students.filter((s) => s.paymentStatus === 'overdue');
    const overdueSum = overdueList.reduce((acc, s) => acc + s.monthlyFee, 0);
    const monthlyRevenue = paidSum;
    const activeClasses = activeClassesList.length;
    const totalPendingSeries = overdueSum;

    return {
      totalStudents,
      attendanceRate,
      monthlyRevenue,
      activeClasses,
      overdueList,
      totalPendingSeries,
    };
  }, [students, activeClassesList.length]);

  const pendingPreRegsCount = preRegistrations.filter((r) => r.status === 'pending').length;
  const pendingAbsences = absenceRequests.filter((r) => r.status === 'pending');
  const pendingDocRequestsCount = docRequests.filter((r) => r.status === 'pending').length;
  const staffLeaveCount = staff.filter(
    (m) => m.hrStatus === 'leave' || m.hrStatus === 'absent'
  ).length;
  const schoolTransfersCount = useMemo(
    () =>
      transfers.filter(
        (tr) => tr.fromSchoolId === activeSchool.id || tr.toSchoolId === activeSchool.id
      ).length,
    [transfers, activeSchool.id]
  );
  const pendingGradeSubmissionsCount = useMemo(() => {
    const classIds = new Set(classes.map((c) => c.id));
    return Object.values(submittedClasses).filter((meta) => classIds.has(meta.classId)).length;
  }, [submittedClasses, classes]);
  const operatingExpenses = useMemo(
    () =>
      expenses
        .filter((e) => e.category !== 'salaries')
        .reduce((acc, e) => acc + e.amount, 0),
    [expenses]
  );
  const totalNetPayroll = useMemo(
    () =>
      staff.reduce(
        (acc, m) => acc + Math.max(0, m.monthlySalary - (m.absenceDeduction?.amount ?? 0)),
        0
      ),
    [staff]
  );
  const netProfit = kpis.monthlyRevenue - (operatingExpenses + totalNetPayroll);
  const canWhatsApp = hasFeature(activeSchool.plan, 'whatsappAuto');

  const navigateTo = (tab: PrimaryTab, subTab?: string) => {
    setActiveTab(tab);
    setMobileNavOpen(false);
    if (subTab) {
      if (tab === 'students') setStudentsSubTab(subTab as StudentsSubTab);
      if (tab === 'pedagogy') setPedagogySubTab(subTab as PedagogySubTab);
      if (tab === 'staff') setStaffSubTab(subTab as StaffSubTab);
      if (tab === 'attendance') setAttendanceSubTab(subTab as AttendanceSubTab);
      if (tab === 'finance') setFinanceSubTab(subTab as FinanceSubTab);
      if (tab === 'transport-canteen') setTransportSubTab(subTab as TransportCanteenSubTab);
    }
  };

  const primaryNavItems: {
    id: PrimaryTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
    hasLock?: boolean;
  }[] = [
    {
      id: 'overview',
      label: tr(lang, 'الرئيسية', 'Tableau de bord', 'Dashboard'),
      icon: <LayoutDashboard className="w-4.5 h-4.5 shrink-0" />,
    },
    {
      id: 'students',
      label: tr(lang, 'التلاميذ والأفواج', 'Élèves & Groupes', 'Students & Classes'),
      icon: <Users className="w-4.5 h-4.5 shrink-0" />,
      badge: pendingPreRegsCount > 0 ? pendingPreRegsCount : undefined,
    },
    {
      id: 'pedagogy',
      label: tr(lang, 'المتابعة البيداغوجية', 'Suivi pédagogique', 'Pedagogy & Grades'),
      icon: <BookOpen className="w-4.5 h-4.5 shrink-0" />,
      badge: pendingGradeSubmissionsCount > 0 ? pendingGradeSubmissionsCount : undefined,
    },
    {
      id: 'staff',
      label: tr(lang, 'الموظفون والموارد البشرية', 'Personnel & RH', 'Staff & HR'),
      icon: <GraduationCap className="w-4.5 h-4.5 shrink-0" />,
      badge:
        staffLeaveCount + pendingDocRequestsCount > 0
          ? staffLeaveCount + pendingDocRequestsCount
          : undefined,
    },
    {
      id: 'attendance',
      label: tr(lang, 'الحضور والأرشيف', 'Présences & Archives', 'Attendance & Archive'),
      icon: <ClipboardList className="w-4.5 h-4.5 shrink-0" />,
    },
    {
      id: 'finance',
      label: tr(lang, 'المالية والمحاسبة', 'Finance & Compta', 'Finance & Accounting'),
      icon: <Wallet className="w-4.5 h-4.5 shrink-0" />,
      badge: kpis.overdueList.length > 0 ? kpis.overdueList.length : undefined,
    },
    {
      id: 'transport-canteen',
      label: tr(lang, 'النقل والإطعام', 'Transport & Cantine', 'Transport & Canteen'),
      icon: <Bus className="w-4.5 h-4.5 shrink-0" />,
      hasLock:
        !hasFeature(activeSchool.plan, 'transport') &&
        !hasFeature(activeSchool.plan, 'canteen'),
    },
  ];

  const subTabsBySection: Record<Exclude<PrimaryTab, 'overview'>, SubTabItem[]> = {
    students: [
      {
        id: 'list',
        label: lang === 'ar' ? 'قائمة التلاميذ' : 'Liste des élèves',
        icon: <Users className="w-4 h-4 shrink-0" />,
        badge: students.length > 0 ? students.length : undefined,
      },
      {
        id: 'classes',
        label: lang === 'ar' ? 'الأفواج والأقسام' : 'Groupes & Classes',
        icon: <Layers className="w-4 h-4 shrink-0" />,
        badge: activeClassesList.length > 0 ? activeClassesList.length : undefined,
      },
      {
        id: 'transfers',
        label: lang === 'ar' ? 'تحويلات التلاميذ' : 'Transferts',
        icon: <ArrowLeftRight className="w-4 h-4 shrink-0" />,
        badge: schoolTransfersCount > 0 ? schoolTransfersCount : undefined,
      },
      {
        id: 'prereg',
        label: lang === 'ar' ? 'التسجيل المسبق' : 'Pré-inscriptions',
        icon: <UserPlus className="w-4 h-4 shrink-0" />,
        badge: pendingPreRegsCount > 0 ? pendingPreRegsCount : undefined,
        feature: 'prereg',
      },
    ],
    pedagogy: [
      {
        id: 'curriculum',
        label: lang === 'ar' ? 'المواد والأنشطة' : 'Matières & Activités',
        icon: <BookMarked className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'grades',
        label: tr(lang, 'كشوف النقاط', 'Bulletins & Notes', 'Report Cards'),
        icon: <FileSpreadsheet className="w-4 h-4 shrink-0" />,
        badge: pendingGradeSubmissionsCount > 0 ? pendingGradeSubmissionsCount : undefined,
        feature: 'grades',
      },
      ...(getSchoolStageScope(activeSchool) !== 'kindergarten_only'
        ? [
            {
              id: 'primary-dz' as PedagogySubTab,
              label: tr(lang, 'الابتدائي (1AP–5AP) والاستدراك', 'Primaire 1AP–5AP & Rattrapage', 'Primary 1AP–5AP'),
              icon: <ClipboardList className="w-4 h-4 shrink-0" />,
            },
          ]
        : []),
      {
        id: 'homework',
        label: tr(lang, 'الواجبات المنزلية', 'Devoirs', 'Homework'),
        icon: <BookOpen className="w-4 h-4 shrink-0" />,
        badge: homework.length > 0 ? homework.length : undefined,
        feature: 'grades',
      },
    ],
    staff: [
      {
        id: 'directory',
        label: lang === 'ar' ? 'قائمة الموظفين' : 'Équipe & Profils',
        icon: <GraduationCap className="w-4 h-4 shrink-0" />,
        badge: staff.length > 0 ? staff.length : undefined,
      },
      {
        id: 'assignments',
        label: lang === 'ar' ? 'إسناد الأفواج' : 'Affectation groupes',
        icon: <UserCog className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'leaves',
        label: lang === 'ar' ? 'العطل والبدلاء' : 'Congés & Remplaçants',
        icon: <CalendarOff className="w-4 h-4 shrink-0" />,
        badge: staffLeaveCount > 0 ? staffLeaveCount : undefined,
      },
      {
        id: 'requests',
        label: lang === 'ar' ? 'طلبات الوثائق' : 'Demandes de docs',
        icon: <Inbox className="w-4 h-4 shrink-0" />,
        badge: pendingDocRequestsCount > 0 ? pendingDocRequestsCount : undefined,
      },
    ],
    attendance: [
      {
        id: 'daily',
        label: lang === 'ar' ? 'الحضور اليومي' : 'Appel quotidien',
        icon: <ClipboardList className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'student-reports',
        label: lang === 'ar' ? 'تقارير التلاميذ' : 'Rapports élèves',
        icon: <BarChart3 className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'staff-reports',
        label: lang === 'ar' ? 'تقارير الموظفين والأرشيف' : 'Rapports personnel & Archives',
        icon: <CalendarClock className="w-4 h-4 shrink-0" />,
      },
    ],
    finance: [
      {
        id: 'tuition',
        label: tr(lang, 'اشتراكات التلاميذ', 'Frais de scolarité', 'Student Tuition'),
        icon: <Receipt className="w-4 h-4 shrink-0" />,
        badge: kpis.overdueList.length > 0 ? kpis.overdueList.length : undefined,
      },
      {
        id: 'packages',
        label: tr(lang, 'باقات اشتراك التلاميذ', 'Forfaits scolarité', 'Tuition Packages'),
        icon: <Package className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'expenses',
        label: tr(lang, 'المصاريف وصافي الربح', 'Dépenses & Profit', 'Expenses & Profit'),
        icon: <TrendingUp className="w-4 h-4 shrink-0" />,
        feature: 'expenses',
      },
      {
        id: 'payroll',
        label: tr(lang, 'رواتب الموظفين', 'Paie du personnel', 'Staff Payroll'),
        icon: <Banknote className="w-4 h-4 shrink-0" />,
      },
      {
        id: 'plan',
        label: tr(lang, 'باقة المؤسسة', 'Forfait Scolify', 'School SaaS Plan'),
        icon: <Crown className="w-4 h-4 shrink-0" />,
      },
    ],
    'transport-canteen': [
      {
        id: 'transport',
        label: lang === 'ar' ? 'النقل المدرسي' : 'Transport scolaire',
        icon: <Bus className="w-4 h-4 shrink-0" />,
        feature: 'transport',
      },
      {
        id: 'canteen',
        label: lang === 'ar' ? 'المطعم والحساسية' : 'Cantine & Allergies',
        icon: <Utensils className="w-4 h-4 shrink-0" />,
        feature: 'canteen',
      },
    ],
  };

  const activeSubTabMap: Record<Exclude<PrimaryTab, 'overview'>, string> = {
    students: studentsSubTab,
    pedagogy: pedagogySubTab,
    staff: staffSubTab,
    attendance: attendanceSubTab,
    finance: financeSubTab,
    'transport-canteen': transportSubTab,
  };

  const activePrimaryMeta = primaryNavItems.find((item) => item.id === activeTab)!;

  const openAddModal = () => {
    setEditingStudent(null);
    setModalOpen(true);
  };

  const openEditModal = (student: Student) => {
    setEditingStudent(student);
    setModalOpen(true);
  };

  const handleOpenReceipt = (student: Student) => {
    setReceiptStudent(student);
    onReceiptOpened();
  };

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const receiptClass = receiptStudent
    ? classes.find((c) => c.id === receiptStudent.classId)
    : undefined;

  const renderSidebarContent = (collapsed: boolean, isMobile = false) => (
    <>
      <div
        className={`pb-4 mb-4 border-b border-white/12 flex flex-col gap-3 ${
          collapsed ? 'items-center px-0' : 'items-start px-1'
        }`}
      >
        <div className={`w-full flex items-center ${collapsed ? 'justify-center' : 'justify-between gap-2'}`}>
          {collapsed ? (
            <BrandMark variant="icon" theme="dark" className="w-9 h-9" />
          ) : (
            <BrandMark variant="lockup" theme="dark" className="w-10 h-10" />
          )}
          {isMobile ? (
            <button
              type="button"
              onClick={() => setMobileNavOpen(false)}
              className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center shrink-0 transition-colors"
              aria-label={lang === 'ar' ? 'إغلاق القائمة' : 'Fermer le menu'}
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-blue-100 hover:text-white flex items-center justify-center shrink-0 transition-colors"
                title={lang === 'ar' ? 'طي القائمة الجانبية' : 'Réduire le menu'}
              >
                <PanelLeftClose className="w-4 h-4" />
              </button>
            )
          )}
        </div>

        {!isMobile && collapsed && (
          <button
            type="button"
            onClick={() => setSidebarCollapsed(false)}
            className="w-9 h-9 rounded-lg bg-white/10 hover:bg-white/20 text-blue-100 hover:text-white flex items-center justify-center transition-colors"
            title={lang === 'ar' ? 'توسيع القائمة الجانبية' : 'Agrandir le menu'}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        {!collapsed ? (
          <div className="w-full rounded-xl bg-white/10 backdrop-blur-xs border border-white/12 p-2.5 flex items-center gap-2.5">
            <SchoolBadge school={activeSchool} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {lang === 'ar' ? activeSchool.shortNameAr : activeSchool.shortNameFr}
              </p>
              <p className="text-[10px] text-teal-200/90 truncate">
                {lang === 'ar' ? activeSchool.wilayaAr : activeSchool.wilayaFr}
              </p>
            </div>
          </div>
        ) : (
          <div title={lang === 'ar' ? activeSchool.nameAr : activeSchool.nameFr}>
            <SchoolBadge school={activeSchool} size="sm" />
          </div>
        )}
      </div>

      <nav className="space-y-1.5 flex-1">
        {primaryNavItems.map((item) => {
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={collapsed ? item.label : undefined}
              onClick={() => {
                setStudentsInitialFilter('all');
                navigateTo(item.id);
              }}
              className={`group relative w-full flex items-center rounded-xl text-sm font-bold transition-all ${
                collapsed ? 'justify-center px-0 py-3' : 'justify-between gap-2.5 px-3.5 py-2.5'
              } ${
                active
                  ? 'bg-gradient-to-l from-[#0D9488] to-[#0F766E] text-white shadow-md shadow-teal-950/30 ring-1 ring-teal-300/35'
                  : 'text-blue-100/90 hover:bg-white/10 hover:text-teal-200'
              }`}
            >
              <span className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5 truncate'}`}>
                {item.icon}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed &&
                (item.hasLock ? (
                  <Lock className="w-3.5 h-3.5 text-amber-300/90 shrink-0" />
                ) : item.badge !== undefined ? (
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                      active ? 'bg-white/25 text-white' : 'bg-[#F59E0B] text-slate-950'
                    }`}
                  >
                    {item.badge}
                  </span>
                ) : null)}
              {collapsed && item.badge !== undefined && (
                <span className="absolute top-1.5 end-1.5 w-2.5 h-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#1C3275]" />
              )}
              {collapsed && (
                <span
                  className={`pointer-events-none opacity-0 group-hover:opacity-100 transition-opacity duration-150 absolute top-1/2 -translate-y-1/2 z-50 whitespace-nowrap rounded-lg bg-[#0F172A] text-white text-xs font-bold px-2.5 py-1.5 shadow-lg border border-white/10 ${
                    lang === 'ar' ? 'right-full mr-3' : 'left-full ml-3'
                  }`}
                >
                  {item.label}
                  {item.badge !== undefined ? ` (${item.badge})` : ''}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Current SaaS Plan Quick Pill */}
      {!collapsed ? (
        <>
          <button
            type="button"
            onClick={() => navigateTo('finance', 'plan')}
            className="mt-5 w-full rounded-2xl bg-white/10 hover:bg-white/16 border border-white/12 p-3.5 text-start transition-colors space-y-1.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[11px] font-bold text-amber-300 inline-flex items-center gap-1">
                <Crown className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'الباقة الحالية' : 'Forfait actuel'}</span>
              </span>
              <span className="text-[10px] font-bold text-teal-200 underline">
                {lang === 'ar' ? 'ترقية' : 'Changer'}
              </span>
            </div>
            <p className="text-sm font-extrabold text-white truncate">
              {lang === 'ar'
                ? SAAS_PLANS[activeSchool.plan].nameAr
                : SAAS_PLANS[activeSchool.plan].nameFr}
            </p>
            <p className="text-[11px] text-blue-100/85 tabular-nums">
              {formatDZD(SAAS_PLANS[activeSchool.plan].priceDZD, lang)} /{' '}
              {lang === 'ar' ? 'شهر' : 'mois'}
            </p>
          </button>

          <div className="mt-3 rounded-2xl bg-white/10 border border-white/10 p-4 space-y-2">
            <p className="text-[11px] font-semibold text-blue-100/85">{t.kpi.attendance}</p>
            <p className="text-2xl font-extrabold text-white tabular-nums">{kpis.attendanceRate}%</p>
            <div className="h-1.5 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full rounded-full bg-[#0D9488] transition-all duration-300"
                style={{ width: `${Math.min(100, Number(kpis.attendanceRate))}%` }}
              />
            </div>
          </div>
        </>
      ) : (
        <button
          type="button"
          onClick={() => navigateTo('finance', 'plan')}
          title={
            lang === 'ar'
              ? `الباقة الحالية: ${SAAS_PLANS[activeSchool.plan].nameAr}`
              : `Forfait : ${SAAS_PLANS[activeSchool.plan].nameFr}`
          }
          className="mt-5 w-11 h-11 mx-auto rounded-xl bg-white/10 hover:bg-white/20 border border-white/12 flex items-center justify-center text-amber-300 transition-colors"
        >
          <Crown className="w-5 h-5" />
        </button>
      )}
    </>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-7">
      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside
            className={`relative z-10 flex flex-col w-[280px] max-w-[85vw] h-full bg-gradient-to-b from-[#1E3A8A] via-[#1C3275] to-[#172554] text-white p-5 shadow-2xl overflow-y-auto ${
              lang === 'ar' ? 'ms-0 border-e border-white/10' : 'me-auto border-e border-white/10'
            }`}
          >
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Rich Collapsible Deep Navy Gradient SaaS Sidebar (desktop) */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 rounded-3xl bg-gradient-to-b from-[#1E3A8A] via-[#1C3275] to-[#172554] text-white border border-white/10 shadow-xl shadow-[#172554]/22 sticky top-20 transition-all duration-300 no-print ${
            sidebarCollapsed ? 'w-[78px] p-3.5' : 'w-[256px] p-5'
          }`}
        >
          {renderSidebarContent(sidebarCollapsed, false)}
        </aside>

        {/* Main Admin Workspace */}
        <div className="flex-1 min-w-0 w-full space-y-5">
          {/* Header Row */}
          <div className="flex flex-col xl:flex-row xl:items-end justify-between gap-4 no-print">
            <div className="flex items-start gap-3">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                className="lg:hidden mt-1 w-10 h-10 rounded-xl bg-gradient-to-b from-[#1E3A8A] to-[#172554] text-white flex items-center justify-center shadow-sm shrink-0 hover:opacity-95 transition-opacity"
                aria-label={lang === 'ar' ? 'فتح القائمة' : 'Ouvrir le menu'}
              >
                <Menu className="w-5 h-5" />
              </button>
              <div>
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <p className="text-xs font-bold text-[#0D9488]">
                    {lang === 'ar' ? activeSchool.nameAr : activeSchool.nameFr}
                  </p>
                  {(() => {
                    const sm = getStageScopeMeta(getSchoolStageScope(activeSchool));
                    return (
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-extrabold ${sm.badgeClass}`}
                      >
                        {lang === 'ar' ? sm.badgeAr : lang === 'en' ? sm.badgeEn : sm.badgeFr}
                      </span>
                    );
                  })()}
                  <button
                    type="button"
                    onClick={() => navigateTo('finance', 'plan')}
                    className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A] text-[10px] font-extrabold hover:bg-[#1E3A8A]/15 transition-colors"
                  >
                    <Crown className="w-3 h-3 text-[#F59E0B]" />
                    <span>
                      {lang === 'ar'
                        ? SAAS_PLANS[activeSchool.plan].nameAr
                        : SAAS_PLANS[activeSchool.plan].nameFr}
                    </span>
                  </button>
                  {activeSchool.status === 'expired' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                      <AlertCircle className="w-3 h-3" />
                      <span>{TRANSLATIONS[lang].superadmin.table.statuses.expired}</span>
                    </span>
                  )}
                  {(activeSchool.status === 'pending_approval' || activeSchool.pendingPlan) && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 border border-amber-300/60 text-[10px] font-bold">
                      <AlertCircle className="w-3 h-3" />
                      <span>{TRANSLATIONS[lang].superadmin.table.statuses.pending_approval}</span>
                    </span>
                  )}
                  {activeSchool.status === 'suspended' && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-700 text-[10px] font-bold">
                      <Lock className="w-3 h-3" />
                      <span>{TRANSLATIONS[lang].superadmin.table.statuses.suspended}</span>
                    </span>
                  )}
                </div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
                  {activeTab === 'overview' ? t.greeting : activePrimaryMeta.label}
                </h1>
                <p className="text-sm text-slate-600 mt-1 max-w-2xl">{t.subtitle}</p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 self-start xl:self-auto">
              <SchoolSelector
                schools={schools}
                activeSchoolId={activeSchool.id}
                onChangeSchool={onChangeSchool}
                lang={lang}
              />
              {pendingDocRequestsCount > 0 && (
                <button
                  type="button"
                  onClick={() => navigateTo('staff', 'requests')}
                  className="inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl bg-amber-50 hover:bg-amber-100 border border-amber-300/80 text-amber-900 text-xs sm:text-sm font-bold transition-colors whitespace-nowrap shrink-0"
                >
                  <Inbox className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'طلبات وثائق' : 'Demandes'} ({pendingDocRequestsCount})
                  </span>
                </button>
              )}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotifOpen((v) => !v)}
                  className="relative inline-flex items-center justify-center w-11 h-11 rounded-xl card-surface hover:border-[#0D9488]/40 text-slate-800 transition-colors shrink-0"
                  aria-label={tr(lang, 'مركز الإشعارات', 'Notifications', 'Notification Center')}
                >
                  <Bell className="w-4.5 h-4.5 text-[#1E3A8A]" />
                  {adminNotifications.filter((n) => !n.read).length > 0 && (
                    <span className="absolute -top-1 -end-1 min-w-[19px] h-[19px] px-1 rounded-full bg-red-500 text-white text-[10px] font-extrabold flex items-center justify-center tabular-nums ring-2 ring-white">
                      {adminNotifications.filter((n) => !n.read).length}
                    </span>
                  )}
                </button>

                {notifOpen && (
                  <div className="absolute end-0 mt-2 w-80 sm:w-96 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-2xl z-50 overflow-hidden animate-fade-in">
                    <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 dark:text-slate-100">
                        {tr(lang, 'مركز الإشعارات والمدفوعات', 'Alertes & E-Paiements', 'Notifications & E-Payments')}
                      </span>
                      <div className="flex items-center gap-2">
                        {onMarkAllNotificationsRead &&
                          adminNotifications.some((n) => !n.read) && (
                            <button
                              type="button"
                              onClick={onMarkAllNotificationsRead}
                              className="text-[10px] font-bold text-[#0D9488] hover:underline"
                            >
                              {tr(lang, 'تحديد كمقروء', 'Tout lire', 'Mark all read')}
                            </button>
                          )}
                        <button
                          type="button"
                          onClick={() => setNotifOpen(false)}
                          className="p-1 rounded-lg text-slate-400 hover:bg-slate-100"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                    <div className="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
                      {adminNotifications.length === 0 ? (
                        <p className="p-5 text-center text-xs text-slate-500">
                          {tr(lang, 'لا توجد إشعارات جديدة.', 'Aucune alerte.', 'No notifications yet.')}
                        </p>
                      ) : (
                        adminNotifications.map((n) => (
                          <div
                            key={n.id}
                            className={`p-3.5 text-xs space-y-1 ${
                              !n.read ? 'bg-teal-50/60 dark:bg-teal-950/30' : ''
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-extrabold text-slate-900 dark:text-slate-100">
                                {tr(lang, n.titleAr, n.titleFr, n.titleEn)}
                              </span>
                              {n.amount !== undefined && (
                                <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-300 tabular-nums shrink-0">
                                  +{formatDZD(n.amount, lang)}
                                </span>
                              )}
                            </div>
                            <p className="text-slate-600 dark:text-slate-300 leading-relaxed">
                              {tr(lang, n.bodyAr, n.bodyFr, n.bodyEn)}
                            </p>
                            {n.reference && (
                              <p dir="ltr" className="text-[10px] font-mono text-slate-400 text-start">
                                {n.reference}
                              </p>
                            )}
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setAnnouncementsOpen(true)}
                className="relative inline-flex items-center justify-center gap-2 h-11 px-4 rounded-xl card-surface hover:border-[#0D9488]/40 text-slate-800 text-sm font-bold transition-colors whitespace-nowrap shrink-0"
              >
                <Megaphone className="w-4 h-4 text-[#F59E0B] shrink-0" />
                <span className="hidden sm:inline">
                  {tr(lang, 'إعلانات الأولياء', 'Annonces', 'Announcements')}
                </span>
                {announcements.length > 0 && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A] text-[10px] font-extrabold tabular-nums">
                    {announcements.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={openAddModal}
                className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors shadow-sm whitespace-nowrap shrink-0"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>{t.quickActions.addStudent}</span>
              </button>
            </div>
          </div>

          {/* Sleek Pill-Shaped Segmented Sub-Tabs for Sections 2–7 */}
          {activeTab !== 'overview' && (
            <div className="no-print">
              <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl card-surface max-w-full">
                {subTabsBySection[activeTab].map((sub) => {
                  const isActive = activeSubTabMap[activeTab] === sub.id;
                  const locked = sub.feature ? !hasFeature(activeSchool.plan, sub.feature) : false;
                  return (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => {
                        setStudentsInitialFilter('all');
                        navigateTo(activeTab, sub.id);
                      }}
                      className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                        isActive
                          ? 'bg-gradient-to-l from-[#1E3A8A] to-[#0D9488] text-white shadow-sm'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                      }`}
                    >
                      {sub.icon}
                      <span>{sub.label}</span>
                      {locked ? (
                        <Lock
                          className={`w-3.5 h-3.5 shrink-0 ${
                            isActive ? 'text-amber-300' : 'text-[#D97706]'
                          }`}
                        />
                      ) : sub.badge !== undefined ? (
                        <span
                          className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                            isActive
                              ? 'bg-white/22 text-white'
                              : 'bg-slate-200/80 text-slate-700'
                          }`}
                        >
                          {sub.badge}
                        </span>
                      ) : null}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <div className="space-y-6 animate-slide-up">
              {/* 4 KPI Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
                <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-600">{t.kpi.students}</p>
                    <span className="w-10 h-10 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
                      <Users className="w-5 h-5" />
                    </span>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
                      {kpis.totalStudents}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{t.kpi.studentsMeta}</p>
                  </div>
                </div>

                <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-600">{t.kpi.attendance}</p>
                    <span className="w-10 h-10 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
                      <UserCheck className="w-5 h-5" />
                    </span>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-[#0D9488] tabular-nums">
                      {kpis.attendanceRate}%
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{t.kpi.attendanceMeta}</p>
                  </div>
                </div>

                <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-600">{t.kpi.revenue}</p>
                    <span className="w-10 h-10 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
                      <Banknote className="w-5 h-5" />
                    </span>
                  </div>
                  <div>
                    <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums">
                      {formatDZD(kpis.monthlyRevenue, lang)}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{t.kpi.revenueMeta}</p>
                  </div>
                </div>

                <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold text-slate-600">{t.kpi.classes}</p>
                    <span className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center">
                      <Layers className="w-5 h-5" />
                    </span>
                  </div>
                  <div>
                    <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
                      {kpis.activeClasses}
                    </p>
                    <p className="text-xs text-slate-500 mt-1">{t.kpi.classesMeta}</p>
                  </div>
                </div>
              </div>

              {/* Net Profit Quick Strip + Pending Absence Requests */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="rounded-2xl card-surface p-5 flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
                      <TrendingUp className="w-5 h-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold text-slate-500">
                        {lang === 'ar'
                          ? 'صافي الربح الشهري (المداخيل − [المصاريف + الرواتب])'
                          : 'Bénéfice net (Revenus − [Charges + Salaires])'}
                      </p>
                      <p className="text-xl sm:text-2xl font-extrabold text-[#0F766E] tabular-nums mt-0.5">
                        {hasFeature(activeSchool.plan, 'expenses')
                          ? formatDZD(netProfit, lang)
                          : lang === 'ar'
                          ? 'متاح في باقة Pro'
                          : 'Inclus dans Pro'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo(
                        'finance',
                        hasFeature(activeSchool.plan, 'expenses') ? 'expenses' : 'plan'
                      )
                    }
                    className="h-9 px-3.5 rounded-xl bg-slate-100 hover:bg-[#0D9488]/12 text-xs font-bold text-slate-800 hover:text-[#0F766E] transition-colors whitespace-nowrap"
                  >
                    {hasFeature(activeSchool.plan, 'expenses')
                      ? lang === 'ar'
                        ? 'إدارة المصاريف'
                        : 'Voir dépenses'
                      : lang === 'ar'
                      ? 'ترقية للفتح'
                      : 'Débloquer'}
                  </button>
                </div>

                <div className="rounded-2xl card-surface p-5 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <CalendarClock className="w-4.5 h-4.5 text-[#F59E0B]" />
                      <h3 className="text-sm font-bold text-slate-900">
                        {lang === 'ar' ? 'طلبات استئذان الغياب' : "Demandes d'absence"}
                      </h3>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-extrabold tabular-nums">
                      {pendingAbsences.length}
                    </span>
                  </div>
                  {pendingAbsences.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {lang === 'ar'
                        ? 'لا توجد طلبات استئذان غياب قيد الانتظار حالياً.'
                        : "Aucune demande d'absence en attente."}
                    </p>
                  ) : (
                    <div className="space-y-2">
                      {pendingAbsences.slice(0, 2).map((req) => {
                        const st = students.find((s) => s.id === req.studentId);
                        return (
                          <div
                            key={req.id}
                            className="flex items-center justify-between gap-3 rounded-xl bg-amber-50/70 border border-amber-200/80 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="text-xs font-bold text-slate-900 truncate">
                                {st
                                  ? lang === 'ar'
                                    ? st.fullNameAr
                                    : st.fullNameFr
                                  : req.studentId}{' '}
                                · <span className="tabular-nums text-slate-500">{formatShortDate(req.date, lang)}</span>
                              </p>
                              <p className="text-[11px] text-slate-600 truncate">
                                {lang === 'ar' ? req.reasonAr : req.reasonFr}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => onApproveAbsence(req.id)}
                              className="h-8 px-3 rounded-lg bg-[#0D9488] text-white text-[11px] font-bold hover:bg-[#0F766E] shrink-0"
                            >
                              {lang === 'ar' ? 'موافقة' : 'Approuver'}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {/* Revenue Chart + Smart Financial Alerts */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-stretch">
                <div className="xl:col-span-2">
                  <RevenueChart
                    series={scaledRevenueSeries}
                    currentMonthCollected={kpis.monthlyRevenue}
                    currentMonthPending={kpis.totalPendingSeries}
                    lang={lang}
                  />
                </div>

                <aside className="rounded-2xl card-surface p-5 sm:p-6 flex flex-col justify-between gap-5">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h2 className="text-base font-bold text-slate-900">
                          {t.quickActions.recentAlerts}
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          {kpis.overdueList.length} {t.quickActions.overdueCount}
                        </p>
                      </div>
                      {kpis.overdueList.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            setStudentsInitialFilter('overdue');
                            navigateTo('finance', 'tuition');
                          }}
                          className="text-xs font-bold text-[#1E3A8A] hover:underline whitespace-nowrap"
                        >
                          {t.quickActions.viewAll}
                        </button>
                      )}
                    </div>

                    {kpis.overdueList.length === 0 ? (
                      <div className="py-6 text-center space-y-2 rounded-2xl bg-[#F0FDFA] border border-[#0D9488]/20">
                        <CheckCircle2 className="w-8 h-8 text-[#0D9488] mx-auto" />
                        <p className="text-sm text-[#0F766E] font-semibold">
                          {t.quickActions.noAlerts}
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-2.5">
                        {kpis.overdueList.slice(0, 4).map((st) => {
                          const cls = classes.find((c) => c.id === st.classId);
                          const name = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
                          const wasReminded = remindedIds.includes(st.id);
                          return (
                            <div
                              key={st.id}
                              className="rounded-xl bg-amber-50/75 border border-amber-200/80 p-3 space-y-2.5"
                            >
                              <div className="flex items-center justify-between gap-2.5">
                                <div className="flex items-center gap-2.5 min-w-0">
                                  <Avatar name={name} src={st.avatarUrl} size="sm" tone="amber" />
                                  <div className="min-w-0">
                                    <p className="text-sm font-bold text-slate-900 truncate">
                                      {name}
                                    </p>
                                    <p className="text-[11px] text-slate-600 truncate">
                                      {cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : ''}
                                    </p>
                                  </div>
                                </div>
                                <span className="inline-flex items-center gap-1 text-xs font-extrabold text-red-700 tabular-nums shrink-0">
                                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                                  <span>{formatDZD(st.monthlyFee, lang)}</span>
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => onSendReminder(st)}
                                  className={`flex-1 h-9 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all ${
                                    wasReminded
                                      ? 'bg-white text-[#0F766E] border border-[#0D9488]/30'
                                      : 'bg-[#F59E0B] text-slate-950 hover:bg-[#D97706] hover:text-white shadow-2xs'
                                  }`}
                                >
                                  {wasReminded ? (
                                    <Check className="w-3.5 h-3.5 shrink-0" />
                                  ) : (
                                    <BellRing className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>
                                    {wasReminded
                                      ? t.quickActions.reminderSent
                                      : t.quickActions.sendReminder}
                                  </span>
                                </button>
                                {canWhatsApp && (
                                  <button
                                    type="button"
                                    onClick={() => setWhatsappStudent(st)}
                                    title={lang === 'ar' ? 'تذكير آلي عبر واتساب' : 'Rappel WhatsApp'}
                                    className="h-9 px-3 rounded-lg bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] inline-flex items-center gap-1 shrink-0"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                    <span className="hidden sm:inline">WA</span>
                                  </button>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-2">
                    <button
                      type="button"
                      onClick={() => navigateTo('attendance', 'daily')}
                      className="w-full h-10 px-4 rounded-xl bg-slate-50 hover:bg-[#0D9488]/10 text-slate-800 hover:text-[#0F766E] text-sm font-semibold flex items-center justify-between transition-colors"
                    >
                      <span>{t.quickActions.markAttendance}</span>
                      <ArrowIcon className="w-4 h-4 shrink-0" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('staff', 'directory')}
                      className="w-full h-10 px-4 rounded-xl bg-slate-50 hover:bg-[#1E3A8A]/8 text-slate-800 hover:text-[#1E3A8A] text-sm font-semibold flex items-center justify-between transition-colors"
                    >
                      <span>{t.quickActions.manageStaff}</span>
                      <ArrowIcon className="w-4 h-4 shrink-0" />
                    </button>
                  </div>
                </aside>
              </div>

              {/* Embedded Student Table for instant testing */}
              <StudentTable
                students={students}
                classes={classes}
                lang={lang}
                remindedIds={remindedIds}
                onAddStudent={openAddModal}
                onEditStudent={openEditModal}
                onDeleteStudent={onDeleteStudent}
                onTogglePayment={onTogglePayment}
                onOpenReceipt={handleOpenReceipt}
                onSendReminder={onSendReminder}
                onOpenWhatsApp={canWhatsApp ? (st) => setWhatsappStudent(st) : undefined}
                onOpenTransfer={(st) => setTransferStudent(st)}
                onOpenDocument={(st, docType) =>
                  setDocPayload({ kind: 'student', docType, student: st })
                }
                onImportStudents={onImportStudents}
              />
            </div>
          )}

          {/* 2. Students & Classes Section */}
          {activeTab === 'students' && studentsSubTab === 'list' && (
            <div className="animate-slide-up">
              <StudentTable
                key={`students-${studentsInitialFilter}`}
                students={students}
                classes={classes}
                lang={lang}
                remindedIds={remindedIds}
                onAddStudent={openAddModal}
                onEditStudent={openEditModal}
                onDeleteStudent={onDeleteStudent}
                onTogglePayment={onTogglePayment}
                onOpenReceipt={handleOpenReceipt}
                onSendReminder={onSendReminder}
                onOpenWhatsApp={canWhatsApp ? (st) => setWhatsappStudent(st) : undefined}
                onOpenTransfer={(st) => setTransferStudent(st)}
                onOpenDocument={(st, docType) =>
                  setDocPayload({ kind: 'student', docType, student: st })
                }
                onImportStudents={onImportStudents}
                initialStatusFilter={studentsInitialFilter}
              />
            </div>
          )}

          {activeTab === 'students' && studentsSubTab === 'classes' && (
            <div className="animate-slide-up">
              <ClassesPanel
                school={activeSchool}
                classes={classes}
                students={students}
                staff={staff}
                lang={lang}
                onSaveClass={onSaveClass}
                onToggleArchiveClass={onToggleArchiveClass}
                onDeleteClass={onDeleteClass}
                onOpenTransfer={(st) => setTransferStudent(st)}
                onEditStudent={openEditModal}
                onOpenReceipt={handleOpenReceipt}
              />
            </div>
          )}

          {activeTab === 'students' && studentsSubTab === 'transfers' && (
            <div className="animate-slide-up">
              <TransfersPanel
                activeSchool={activeSchool}
                students={students}
                allStudents={allStudents}
                classes={classes}
                transfers={transfers}
                lang={lang}
                onOpenTransfer={(st) => setTransferStudent(st)}
                onPrintCertificate={(st, record) => setCertPayload({ student: st, record })}
                onImportTransfers={onImportTransfers}
              />
            </div>
          )}

          {activeTab === 'students' &&
            studentsSubTab === 'prereg' &&
            (hasFeature(activeSchool.plan, 'prereg') ? (
              <div className="animate-slide-up">
                <PreRegistrationPanel
                  school={activeSchool}
                  classes={classes}
                  requests={preRegistrations}
                  lang={lang}
                  onApprove={onApprovePreReg}
                  onReject={onRejectPreReg}
                  onOpenPublicForm={() => setPublicPreRegOpen(true)}
                />
              </div>
            ) : (
              <FeatureGateCard
                titleAr="بوابة التسجيل المسبق الإلكتروني"
                titleFr="Portail de pré-inscription en ligne"
                descAr="رابط عام لمؤسستك يستقبل طلبات تسجيل الأولياء مباشرة للمراجعة والموافقة وتحويلها لقائمة التلاميذ."
                descFr="Partagez un lien public pour recevoir et approuver les nouvelles pré-inscriptions."
                requiredPlan="pro"
                lang={lang}
                onUpgradeClick={() => navigateTo('finance', 'plan')}
              />
            ))}

          {/* 3. Pedagogy Section */}
          {activeTab === 'pedagogy' && pedagogySubTab === 'curriculum' && (
            <div className="animate-slide-up">
              <CurriculumPanel
                classes={activeClassesList}
                students={students}
                subjects={curriculumSubjects}
                exemptions={exemptions}
                lang={lang}
                onSaveSubject={onSaveSubject}
                onReorderSubject={onReorderSubject}
                onDeleteSubject={onDeleteSubject}
                onAddExemption={onAddExemption}
                onRemoveExemption={onRemoveExemption}
                gradeLockConfig={gradeLockConfig}
                onUpdateGradeLock={onUpdateGradeLock}
              />
            </div>
          )}

          {activeTab === 'pedagogy' && pedagogySubTab === 'primary-dz' && (
            <div className="animate-slide-up">
              <PrimaryEvaluationPanel
                school={activeSchool}
                students={students}
                classes={activeClassesList}
                mode="admin"
                primaryEvals={primaryEvals}
                submittedClasses={submittedClasses}
                tamazightEnabled={tamazightEnabled}
                onToggleTamazight={() => onToggleTamazight?.()}
                lang={lang}
                activeTerm={activeTerm}
                onChangeTerm={onChangeTerm}
                onUpdateEval={(studentId, updater) => onUpdatePrimaryEval?.(studentId, updater)}
                onToggleStudentPublish={onTogglePrimaryStudentPublish}
                onPublishLevelResults={(lvl, tm) => onPublishPrimaryLevelResults?.(lvl, tm)}
                onSaveRemedialResults={(st, scores) => onSaveRemedialResults?.(st, scores)}
              />
            </div>
          )}

          {activeTab === 'pedagogy' &&
            (pedagogySubTab === 'grades' || pedagogySubTab === 'homework') &&
            (hasFeature(activeSchool.plan, 'grades') ? (
              <div className="animate-slide-up">
                <AcademicsPanel
                  school={activeSchool}
                  classes={activeClassesList}
                  students={students}
                  homework={homework}
                  subjects={curriculumSubjects}
                  exemptions={exemptions}
                  gradebook={gradebook}
                  termGradebook={termGradebook}
                  activeTerm={activeTerm}
                  onChangeTerm={onChangeTerm}
                  publishedClasses={publishedClasses}
                  publishedStudentReports={publishedStudentReports}
                  submittedClasses={submittedClasses}
                  primaryEvals={primaryEvals}
                  tamazightEnabled={tamazightEnabled}
                  onToggleTamazight={() => onToggleTamazight?.()}
                  onUpdatePrimaryEval={onUpdatePrimaryEval}
                  onTogglePrimaryStudentPublish={onTogglePrimaryStudentPublish}
                  onPublishPrimaryLevelResults={onPublishPrimaryLevelResults}
                  onSaveRemedialResults={onSaveRemedialResults}
                  onUpdateGradeEntry={onUpdateGradeEntry}
                  onToggleStudentReportPublish={onToggleStudentReportPublish}
                  onPublishClassGrades={onPublishClassGrades}
                  lang={lang}
                  viewMode={pedagogySubTab}
                  onAddHomework={onAddHomework}
                  onDeleteHomework={onDeleteHomework}
                  onImportGrades={onImportGrades}
                />
              </div>
            ) : (
              <FeatureGateCard
                titleAr="وحدة الواجبات المنزلية وكشوف النقاط"
                titleFr="Module Devoirs & bulletins trimestriels"
                descAr="انشر الواجبات المنزلية اليومية للأفواج واطبع كشوف النقاط الفصلية الثنائية اللغة مع حساب المعدل تلقائياً."
                descFr="Publiez les devoirs quotidiens et imprimez des bulletins bilingues avec moyenne automatique."
                requiredPlan="enterprise"
                lang={lang}
                onUpgradeClick={() => navigateTo('finance', 'plan')}
              />
            ))}

          {/* 4. Staff & HR Section */}
          {activeTab === 'staff' && staffSubTab === 'requests' && (
            <DocumentRequestsInbox
              requests={docRequests}
              staff={staff}
              students={students}
              lang={lang}
              onFulfillRequest={(req) => onFulfillDocRequest?.(req)}
              onViewFulfilled={(req) => setViewingDocRequest(req)}
            />
          )}

          {activeTab === 'staff' && staffSubTab !== 'requests' && (
            <div className="animate-slide-up">
              <StaffPanel
                staff={staff}
                classes={activeClassesList}
                activeSchool={activeSchool}
                schools={schools}
                staffTransfers={staffTransfers}
                lang={lang}
                viewMode={staffSubTab}
                onToggleSalaryStatus={onToggleSalaryStatus}
                onAddStaff={onAddStaff}
                onUpdateStaff={onUpdateStaff}
                onDeleteStaff={onDeleteStaff}
                onExecuteStaffTransfer={onExecuteStaffTransfer}
                onOpenStaffDecision={(record, staffMember) =>
                  setStaffDecisionPayload({ record, staffMember })
                }
                onAssignStaffGroups={onAssignStaffGroups}
                onUpdateHrStatus={onUpdateHrStatus}
                onOpenDocument={(member, docType) =>
                  setDocPayload({ kind: 'staff', docType, staffMember: member })
                }
                onImportStaff={onImportStaff}
              />
            </div>
          )}

          {/* 5. Attendance & Archives Section */}
          {activeTab === 'attendance' && attendanceSubTab === 'daily' && (
            <div className="animate-slide-up">
              <AttendanceTracker
                students={students}
                classes={activeClassesList}
                lang={lang}
                onUpdateAttendance={onUpdateAttendance}
                onMarkAllPresent={onMarkAllPresent}
                onSaveAttendance={onSaveAttendance}
              />
            </div>
          )}

          {activeTab === 'attendance' &&
            (attendanceSubTab === 'student-reports' || attendanceSubTab === 'staff-reports') && (
              <div className="animate-slide-up">
                <AttendanceReportsPanel
                  school={activeSchool}
                  students={students}
                  classes={classes}
                  staff={staff}
                  studentLogs={studentLogs}
                  staffLogs={staffLogs}
                  archivedMonths={archivedMonths}
                  lang={lang}
                  controlledSubTab={attendanceSubTab === 'student-reports' ? 'students' : 'staff'}
                  hideInternalTabs
                  onUpdateStudentDayStatus={onUpdateStudentDayStatus}
                  onLogStaffAttendance={onLogStaffAttendance}
                  onArchiveMonth={onArchiveMonth}
                />
              </div>
            )}

          {/* 6. Finance & Accounting Section */}
          {activeTab === 'finance' && financeSubTab === 'tuition' && (
            <div className="animate-slide-up">
              <StudentTable
                key={`tuition-${studentsInitialFilter}`}
                students={students}
                classes={classes}
                lang={lang}
                remindedIds={remindedIds}
                onAddStudent={openAddModal}
                onEditStudent={openEditModal}
                onDeleteStudent={onDeleteStudent}
                onTogglePayment={onTogglePayment}
                onOpenReceipt={handleOpenReceipt}
                onSendReminder={onSendReminder}
                onOpenWhatsApp={canWhatsApp ? (st) => setWhatsappStudent(st) : undefined}
                onOpenTransfer={(st) => setTransferStudent(st)}
                onOpenDocument={(st, docType) =>
                  setDocPayload({ kind: 'student', docType, student: st })
                }
                onImportStudents={onImportStudents}
                initialStatusFilter={studentsInitialFilter}
              />
            </div>
          )}

          {activeTab === 'finance' &&
            financeSubTab === 'expenses' &&
            (hasFeature(activeSchool.plan, 'expenses') ? (
              <div className="animate-slide-up">
                <ExpensesPanel
                  expenses={expenses}
                  monthlyRevenue={kpis.monthlyRevenue}
                  totalNetPayroll={totalNetPayroll}
                  financialSnapshots={financialSnapshots}
                  lang={lang}
                  onAddExpense={onAddExpense}
                  onDeleteExpense={onDeleteExpense}
                  onCloseFinancialMonth={onCloseFinancialMonth}
                />
              </div>
            ) : (
              <FeatureGateCard
                titleAr="وحدة المصاريف وحساب الأرباح الصافية"
                titleFr="Module Dépenses & bénéfice net"
                descAr="سجّل الكراء والفواتير والرواتب والمستلزمات لحساب صافي الربح الشهري تلقائياً بدقة."
                descFr="Enregistrez vos charges et suivez automatiquement votre bénéfice net mensuel en DZD."
                requiredPlan="pro"
                lang={lang}
                onUpgradeClick={() => navigateTo('finance', 'plan')}
              />
            ))}

          {activeTab === 'finance' && financeSubTab === 'payroll' && (
            <div className="animate-slide-up">
              <StaffPanel
                staff={staff}
                classes={activeClassesList}
                activeSchool={activeSchool}
                schools={schools}
                staffTransfers={staffTransfers}
                financialSnapshots={financialSnapshots}
                lang={lang}
                viewMode="payroll"
                onToggleSalaryStatus={onToggleSalaryStatus}
                onAddStaff={onAddStaff}
                onUpdateStaff={onUpdateStaff}
                onDeleteStaff={onDeleteStaff}
                onExecuteStaffTransfer={onExecuteStaffTransfer}
                onOpenStaffDecision={(record, staffMember) =>
                  setStaffDecisionPayload({ record, staffMember })
                }
                onAssignStaffGroups={onAssignStaffGroups}
                onUpdateHrStatus={onUpdateHrStatus}
                onOpenDocument={(member, docType, payrollSnapshot, monthKey) =>
                  setDocPayload({
                    kind: 'staff',
                    docType,
                    staffMember: member,
                    payrollSnapshot,
                    monthKey,
                  })
                }
                onImportStaff={onImportStaff}
                onNavigateToHr={() => navigateTo('staff', 'directory')}
              />
            </div>
          )}

          {activeTab === 'finance' && financeSubTab === 'packages' && (
            <div className="animate-slide-up">
              <TuitionPackagesPanel
                packages={tuitionPackages}
                students={students}
                lang={lang}
                onUpdatePackage={(pkgId, updates) => onUpdateTuitionPackage?.(pkgId, updates)}
              />
            </div>
          )}

          {activeTab === 'finance' && financeSubTab === 'plan' && (
            <div className="animate-slide-up">
              <PlansSection
                activeSchool={activeSchool}
                lang={lang}
                onSelectPlan={onChangeSchoolPlan}
                isModal={false}
              />
            </div>
          )}

          {/* 7. Transport & Canteen Section */}
          {activeTab === 'transport-canteen' &&
            transportSubTab === 'transport' &&
            (hasFeature(activeSchool.plan, 'transport') ? (
              <div className="animate-slide-up">
                <TransportPanel
                  routes={busRoutes}
                  students={students}
                  assignments={transportAssignments}
                  lang={lang}
                  onAddRoute={onAddBusRoute}
                  onAssignStudent={onAssignStudentRoute}
                  onUpdateStatus={onUpdateTransportStatus}
                />
              </div>
            ) : (
              <FeatureGateCard
                titleAr="وحدة النقل المدرسي وتتبع الحافلات"
                titleFr="Module Transport scolaire & suivi"
                descAr="أضف خطوط النقل والسائقين ووزّع التلاميذ مع إشعار فوري للأولياء عند الصعود أو الوصول بأمان."
                descFr="Gérez les lignes de bus et notifiez les parents en 1 clic à l'embarquement et à l'arrivée."
                requiredPlan="pro"
                lang={lang}
                onUpgradeClick={() => navigateTo('finance', 'plan')}
              />
            ))}

          {activeTab === 'transport-canteen' &&
            transportSubTab === 'canteen' &&
            (hasFeature(activeSchool.plan, 'canteen') ? (
              <div className="animate-slide-up">
                <CanteenPanel
                  menu={canteenMenu}
                  students={students}
                  classes={classes}
                  lang={lang}
                />
              </div>
            ) : (
              <FeatureGateCard
                titleAr="وحدة المطعم وتنبيهات الحساسية الغذائية"
                titleFr="Module Cantine & alertes allergies"
                descAr="جدول الوجبات الأسبوعي مع تنبيهات تلقائية حمراء للتلاميذ ذوي الحساسية مثل الغلوتين أو المكسرات."
                descFr="Planifiez les menus de la semaine avec des alertes automatiques sur les allergies élèves."
                requiredPlan="pro"
                lang={lang}
                onUpgradeClick={() => navigateTo('finance', 'plan')}
              />
            ))}

          {/* Official Scolify Brand About Footer Card */}
          <BrandAboutFooter lang={lang} />
        </div>
      </div>

      <StudentModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        onSave={onSaveStudent}
        editingStudent={editingStudent}
        school={activeSchool}
        classes={activeClassesList}
        lang={lang}
        transferHistory={
          editingStudent
            ? transfers.filter((r) => r.studentId === editingStudent.id)
            : []
        }
        onOpenTransfer={(st) => {
          setModalOpen(false);
          setTransferStudent(st);
        }}
        curriculumSubjects={curriculumSubjects}
        exemptions={exemptions}
        onAddExemption={onAddExemption}
        onRemoveExemption={onRemoveExemption}
      />

      <TransferModal
        open={!!transferStudent}
        onClose={() => setTransferStudent(null)}
        student={transferStudent}
        activeSchool={activeSchool}
        schools={schools}
        allClasses={allClasses}
        allStudents={allStudents}
        history={
          transferStudent
            ? transfers.filter((r) => r.studentId === transferStudent.id)
            : []
        }
        lang={lang}
        onExecuteTransfer={onExecuteTransfer}
        onPrintCertificate={(st, record) => {
          setCertPayload({ student: st, record });
        }}
      />

      <TransferCertificateModal
        open={!!certPayload}
        onClose={() => setCertPayload(null)}
        student={certPayload?.student ?? null}
        school={activeSchool}
        record={certPayload?.record ?? null}
        lang={lang}
      />

      <StaffTransferDecisionModal
        open={!!staffDecisionPayload}
        onClose={() => setStaffDecisionPayload(null)}
        record={staffDecisionPayload?.record ?? null}
        staffMember={staffDecisionPayload?.staffMember ?? null}
        school={activeSchool}
        lang={lang}
      />

      <ReceiptModal
        open={!!receiptStudent}
        onClose={() => setReceiptStudent(null)}
        student={receiptStudent}
        classGroup={receiptClass}
        school={activeSchool}
        lang={lang}
      />

      <WhatsAppReminderModal
        open={!!whatsappStudent}
        onClose={() => setWhatsappStudent(null)}
        student={whatsappStudent}
        school={activeSchool}
        lang={lang}
        onSent={onWhatsAppSent}
      />

      <PublicRegistrationModal
        open={publicPreRegOpen}
        onClose={() => setPublicPreRegOpen(false)}
        school={activeSchool}
        classes={activeClassesList}
        tuitionPackages={tuitionPackages}
        lang={lang}
        onSubmit={onSubmitPublicPreReg}
      />

      <OfficialDocumentModal
        payload={docPayload}
        onClose={() => setDocPayload(null)}
        school={activeSchool}
        classes={classes}
        staffLogs={staffLogs}
        lang={lang}
      />

      <FulfilledDocumentModal
        request={viewingDocRequest}
        school={activeSchool}
        staffMember={
          viewingDocRequest?.staffId
            ? staff.find((m) => m.id === viewingDocRequest.staffId)
            : undefined
        }
        student={
          viewingDocRequest?.studentId
            ? students.find((s) => s.id === viewingDocRequest.studentId)
            : undefined
        }
        classGroup={
          viewingDocRequest?.studentId
            ? classes.find(
                (c) =>
                  c.id ===
                  students.find((s) => s.id === viewingDocRequest.studentId)?.classId
              )
            : undefined
        }
        lang={lang}
        onClose={() => setViewingDocRequest(null)}
      />

      {announcementsOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={() => setAnnouncementsOpen(false)}
        >
          <div
            className="w-full max-w-4xl max-h-[88vh] overflow-y-auto rounded-3xl card-surface shadow-2xl p-5 sm:p-6 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 border-b border-slate-200/70 pb-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-amber-100 text-[#D97706] flex items-center justify-center">
                  <Megaphone className="w-4.5 h-4.5" />
                </span>
                <div>
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    {t.nav.announcements}
                  </h2>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'أرسل إشعارات وإعلانات فورية لجميع الأولياء أو لفوج معيّن'
                      : 'Diffusez des annonces ciblées aux parents'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setAnnouncementsOpen(false)}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center transition-colors"
                aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer'}
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>
            <AnnouncementsPanel
              announcements={announcements}
              classes={classes}
              lang={lang}
              onAddAnnouncement={onAddAnnouncement}
              onDeleteAnnouncement={onDeleteAnnouncement}
            />
          </div>
        </div>
      )}
    </div>
  );
};
