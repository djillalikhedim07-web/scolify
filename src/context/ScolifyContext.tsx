import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import type {
  AbsenceRequest,
  AdminNotification,
  Announcement,
  ArchivedMonthRecord,
  AttendanceStatus,
  AuthSession,
  BusRoute,
  CanteenDayPlan,
  ClassGroup,
  CurriculumSubject,
  DailyReport,
  DocumentRequest,
  DocumentRequestType,
  ExpenseRecord,
  GradeEntry,
  GradeLockConfig,
  GradeSubmissionMeta,
  GradeSubject,
  HomeworkItem,
  InvoiceRecord,
  Language,
  MonthlyFinancialSnapshot,
  ParentNotification,
  PickupPerson,
  PickupVerificationLog,
  PlanType,
  PortfolioItem,
  PreRegistrationRequest,
  PrimaryLevelCode,
  PrimaryStudentEval,
  PublishedClassMeta,
  PublishedStudentReportMeta,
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
  SuperAdminMonthlySnapshot,
  TermKey,
  TransferRecord,
  TransportStatus,
  TuitionPackage,
  UserCredentialRecord,
  UserRole,
} from '../types';
import type { StaffTransferPayload } from '../components/admin/StaffTransferModal';
import type { ToastMessage } from '../components/Toast';
import {
  INITIAL_ANNOUNCEMENTS,
  INITIAL_CLASSES,
  INITIAL_INVOICE_HISTORY,
  INITIAL_REPORTS,
  INITIAL_REVENUE_SERIES,
  INITIAL_SCHOOLS,
  INITIAL_STAFF,
  INITIAL_STAFF_TRANSFERS,
  INITIAL_STUDENTS,
  TODAY_ISO,
} from '../data/initialData';
import {
  buildInitialPublishedStudentReports,
  buildInitialTermGradebook,
  INITIAL_ABSENCE_REQUESTS,
  INITIAL_BUS_ROUTES,
  INITIAL_CANTEEN_PLAN,
  INITIAL_CURRICULUM_SUBJECTS,
  INITIAL_DOC_REQUESTS,
  INITIAL_EXEMPTIONS,
  INITIAL_EXPENSES,
  INITIAL_GRADEBOOK,
  INITIAL_GRADES,
  INITIAL_HOMEWORK,
  INITIAL_PICKUP_PERSONS,
  INITIAL_PORTFOLIO_ITEMS,
  INITIAL_PREREGISTRATIONS,
  INITIAL_PUBLISHED_CLASSES,
  INITIAL_TRANSFERS,
  INITIAL_TRANSPORT_ASSIGNMENTS,
} from '../data/saasData';
import {
  buildInitialArchivedMonths,
  buildInitialStaffLogs,
  buildInitialStudentLogs,
  generateStaffMonthEntries,
  generateStudentMonthEntries,
  getStaffMonthLogKey,
  getStudentMonthLogKey,
} from '../data/attendanceArchiveData';
import {
  buildInitialFinancialSnapshots,
  buildInitialSuperAdminSnapshots,
  getFinanceMonthLabel,
} from '../data/financialArchiveData';
import {
  buildInitialTuitionPackages,
  INITIAL_ADMIN_NOTIFICATIONS,
} from '../data/tuitionPackages';
import {
  buildCurriculumSubjectsForClass,
  buildEmptyPrimaryEval,
  buildInitialPrimaryEvals,
  computePrimaryAnnualOutcome,
  computePrimaryTermResult,
  DECISION_META,
  detectPrimaryLevelFromClass,
  PRIMARY_LEVEL_META,
} from '../data/algerianPrimaryRules';
import { findLevelByLabel, inferLevelFromAge } from '../data/educationLevels';
import { SAAS_PLANS } from '../data/plans';
import { formatDZD, tr, TRANSLATIONS } from '../i18n';
import { useLocalStorage } from '../hooks/useLocalStorage';
import {
  buildParentCredential,
  buildStaffCredential,
} from '../utils/credentials';
import {
  generateNextStaffId,
  generateNextStudentId,
  getStaffOfficialId,
  getStudentOfficialId,
} from '../utils/officialIds';
import { TERM_META } from '../utils/pedagogy';
import { pickField } from '../utils/excel';
import {
  dbAppendStaffTransfer,
  dbDeleteActivity,
  dbDeleteClass,
  dbDeleteSchool,
  dbDeleteStaff,
  dbDeleteStudent,
  dbInsertClass,
  dbInsertDocRequest,
  dbInsertSchool,
  dbInsertStaff,
  dbInsertStudent,
  dbUpdateClass,
  dbUpdateDocRequestStatus,
  dbUpdateGradeLock,
  dbUpdateSchool,
  dbUpdateSchoolTamazight,
  dbUpdateSchoolTuitionPackages,
  dbUpdateStaff,
  dbUpdateStudent,
  dbUpsertAnnouncement,
  dbUpsertAttendanceLog,
  dbUpsertDailyReport,
  dbUpsertFinancialSnapshot,
  dbUpsertGeneralGradeEntry,
  dbUpsertHomework,
  dbUpsertPrimaryEval,
  dbUpsertProfile,
  dbUpsertStaffBatch,
  dbUpsertStudentsBatch,
  hydrateFromSupabase,
} from '../lib/supabaseSync';

const AUTH_STORAGE_KEY = 'scolify_auth_session_v1';

function readStoredSession(): AuthSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw =
      window.localStorage.getItem(AUTH_STORAGE_KEY) ??
      window.sessionStorage.getItem(AUTH_STORAGE_KEY);
    return raw ? (JSON.parse(raw) as AuthSession) : null;
  } catch {
    return null;
  }
}

const DEFAULT_STUDENT_LOGS = buildInitialStudentLogs();
const DEFAULT_STAFF_LOGS = buildInitialStaffLogs();
const DEFAULT_ARCHIVED_MONTHS = buildInitialArchivedMonths();
const DEFAULT_TERM_GRADEBOOK = buildInitialTermGradebook(INITIAL_GRADEBOOK);
const DEFAULT_PUBLISHED_STUDENT_REPORTS = buildInitialPublishedStudentReports();
const DEFAULT_GRADE_LOCK: GradeLockConfig = {
  locked: false,
  deadlineDate: '2027-01-15',
};

const INITIAL_SUBMITTED_CLASSES: Record<string, GradeSubmissionMeta> = {
  'prim-1ap:t2': {
    classId: 'prim-1ap',
    term: 't2',
    submittedAt: '2026-12-26T14:30:00.000Z',
    submittedByAr: 'أ. خديجة بن عمار',
    submittedByFr: 'Mme Khadidja Benamar',
  },
  'prim-3ap:t2': {
    classId: 'prim-3ap',
    term: 't2',
    submittedAt: '2026-12-27T15:10:00.000Z',
    submittedByAr: 'أ. أمال بن يحيى',
    submittedByFr: 'Mme Amel Benyahia',
  },
  'prim-5ap:t2': {
    classId: 'prim-5ap',
    term: 't2',
    submittedAt: '2026-12-27T16:00:00.000Z',
    submittedByAr: 'أ. سميرة بوعزيز',
    submittedByFr: 'Mme Samira Bouaziz',
  },
};

export interface ScolifyContextValue {
  // Core UI & Auth
  isLoading: boolean;
  dbConnected: boolean;
  lang: Language;
  darkMode: boolean;
  role: UserRole;
  setRole: (role: UserRole) => void;
  authSession: AuthSession | null;
  welcomeSession: AuthSession | null;
  setWelcomeSession: (s: AuthSession | null) => void;
  activeCredentialCard: UserCredentialRecord | null;
  setActiveCredentialCard: (c: UserCredentialRecord | null) => void;
  parentPreRegSchoolId: string | null;
  setParentPreRegSchoolId: (id: string | null) => void;
  toast: ToastMessage | null;
  dismissToast: () => void;
  showToast: (text: string, tone?: ToastMessage['tone']) => void;
  handleToggleLang: () => void;
  handleChangeLang: (next: Language) => void;
  handleToggleDarkMode: () => void;
  handleAuthenticate: (session: AuthSession) => void;
  handleLogout: () => void;

  // Global Synchronized Collections
  schools: School[];
  classes: ClassGroup[];
  activeSchoolId: string;
  setActiveSchoolId: (id: string) => void;
  students: Student[];
  staff: StaffMember[];
  transfers: TransferRecord[];
  staffTransfers: StaffTransferRecord[];
  reports: Record<string, DailyReport>;
  announcements: Announcement[];
  invoiceHistory: Record<string, InvoiceRecord[]>;
  remindedIds: string[];
  busRoutes: BusRoute[];
  transportAssignments: StudentTransportAssignment[];
  canteenMenu: CanteenDayPlan[];
  expenses: ExpenseRecord[];
  preRegistrations: PreRegistrationRequest[];
  pickupPersons: Record<string, PickupPerson[]>;
  pickupLogs: PickupVerificationLog[];
  absenceRequests: AbsenceRequest[];
  homework: HomeworkItem[];
  curriculumSubjects: CurriculumSubject[];
  exemptions: SubjectExemption[];
  gradebook: Record<string, Record<string, GradeEntry>>;
  termGradebook: Record<TermKey, Record<string, Record<string, GradeEntry>>>;
  publishedClasses: Record<string, PublishedClassMeta>;
  publishedStudentReports: Record<TermKey, Record<string, PublishedStudentReportMeta>>;
  submittedClasses: Record<string, GradeSubmissionMeta>;
  gradesByStudent: Record<string, GradeSubject[]>;
  portfolioItems: PortfolioItem[];
  studentLogs: Record<string, StudentDayLogEntry[]>;
  staffLogs: Record<string, StaffDayLogEntry[]>;
  archivedMonths: ArchivedMonthRecord[];
  credentials: UserCredentialRecord[];
  docRequests: DocumentRequest[];
  gradeLockConfig: GradeLockConfig;
  financialSnapshots: MonthlyFinancialSnapshot[];
  superAdminSnapshots: SuperAdminMonthlySnapshot[];
  tuitionPackages: TuitionPackage[];
  adminNotifications: AdminNotification[];
  primaryEvals: Record<string, PrimaryStudentEval>;
  tamazightEnabled: boolean;
  setTamazightEnabled: (v: boolean | ((prev: boolean) => boolean)) => void;
  parentNotifications: ParentNotification[];
  activeTerm: TermKey;
  setActiveTerm: (term: TermKey) => void;
  revenueSeries: typeof INITIAL_REVENUE_SERIES;

  // Scoped Active School Slices
  activeSchool: School | undefined;
  activeSchoolClasses: ClassGroup[];
  activeSchoolStudents: Student[];
  activeSchoolStaff: StaffMember[];
  activeSchoolAnnouncements: Announcement[];
  activeSchoolBusRoutes: BusRoute[];
  activeSchoolTransport: StudentTransportAssignment[];
  activeSchoolCanteen: CanteenDayPlan[];
  activeSchoolExpenses: ExpenseRecord[];
  activeSchoolPreRegs: PreRegistrationRequest[];
  activeSchoolAbsences: AbsenceRequest[];
  activeSchoolHomework: HomeworkItem[];
  activeSchoolSubjects: CurriculumSubject[];
  activeSchoolPickupLogs: PickupVerificationLog[];
  activeSchoolArchivedMonths: ArchivedMonthRecord[];
  activeSchoolDocRequests: DocumentRequest[];

  // Actions
  handleUpdateTuitionPackage: (pkgId: string, updates: Partial<TuitionPackage>) => void;
  handleMarkAllNotificationsRead: () => void;
  handleUpdatePrimaryEval: (
    studentId: string,
    updater: (prev: PrimaryStudentEval) => PrimaryStudentEval
  ) => void;
  handleTogglePrimaryStudentPublish: (studentId: string, term: TermKey) => void;
  handlePublishPrimaryLevelResults: (
    levelOrClassId: PrimaryLevelCode | string,
    term: TermKey
  ) => void;
  handleSaveRemedialResults: (student: Student, scores: Record<string, number>) => void;
  handleSubmitClassGradesForReview: (
    classId: string,
    term?: TermKey,
    submittedBy?: { ar: string; fr: string }
  ) => void;
  handleToggleStudentReportPublish: (studentId: string, term?: TermKey) => void;
  handlePublishClassGrades: (classId: string, term?: TermKey) => void;
  handleAddSchool: (
    data: Omit<
      School,
      | 'id'
      | 'baselineOtherStudents'
      | 'baselineOtherGroups'
      | 'baselineOtherPresent'
      | 'baselineOtherRevenue'
      | 'revenueMultiplier'
    >
  ) => void;
  handleUpdateSchool: (schoolId: string, patch: Partial<School>) => void;
  handleApproveSchool: (schoolId: string) => void;
  handleSuspendSchool: (schoolId: string) => void;
  handleDeleteSchool: (schoolId: string) => void;
  handleOpenSchool: (schoolId: string) => void;
  handleChangeSchoolPlan: (schoolId: string, plan: PlanType) => void;
  handleRequestSchoolPlan: (schoolId: string, plan: PlanType) => void;
  handleAddBusRoute: (route: Omit<BusRoute, 'id' | 'schoolId'>) => void;
  handleAssignStudentRoute: (studentId: string, routeId: string | null) => void;
  handleUpdateTransportStatus: (studentId: string, status: TransportStatus) => void;
  handleAddExpense: (exp: Omit<ExpenseRecord, 'id' | 'schoolId'>) => void;
  handleDeleteExpense: (id: string) => void;
  handleSubmitPublicPreReg: (
    req: Omit<PreRegistrationRequest, 'id' | 'schoolId' | 'submittedAt' | 'status'>,
    schoolIdOverride?: string
  ) => void;
  handleApprovePreReg: (req: PreRegistrationRequest) => void;
  handleRejectPreReg: (id: string) => void;
  handleSubmitAbsence: (
    studentId: string,
    schoolId: string,
    date: string,
    reason: string
  ) => void;
  handleApproveAbsence: (id: string) => void;
  handleVerifyPickup: (studentId: string, person: PickupPerson) => void;
  handleAddHomework: (item: Omit<HomeworkItem, 'id' | 'schoolId' | 'createdAt'>) => void;
  handleDeleteHomework: (id: string) => void;
  handleWhatsAppSent: (student: Student) => void;
  handleSaveStudent: (
    data: Omit<Student, 'id' | 'schoolId' | 'attendance' | 'checkInTime' | 'enrollmentDate'>,
    editingId?: string
  ) => void;
  handleDeleteStudent: (studentId: string) => void;
  handleTogglePayment: (studentId: string) => void;
  handleSendReminder: (student: Student) => void;
  handleReceiptOpened: () => void;
  handleUpdateAttendance: (studentId: string, status: AttendanceStatus) => void;
  handleMarkAllPresent: (classId: string) => void;
  handleSaveAttendance: (className: string) => void;
  handleUpdateStudentDayStatus: (
    studentId: string,
    monthKey: string,
    date: string,
    status: StudentDayStatus
  ) => void;
  handleLogStaffAttendance: (
    staffId: string,
    monthKey: string,
    entry: StaffDayLogEntry
  ) => void;
  handleArchiveMonth: (academicYear: string, monthKey: string) => void;
  handleToggleSalaryStatus: (staffId: string) => void;
  handleSaveClass: (
    data: Omit<ClassGroup, 'id' | 'schoolId'>,
    editingId?: string
  ) => void;
  handleToggleArchiveClass: (classId: string) => void;
  handleDeleteClass: (classId: string) => void;
  handleExecuteTransfer: (
    payload: Omit<TransferRecord, 'id' | 'certificateNumber'>,
    generateCertificate: boolean
  ) => TransferRecord;
  handleAddStaff: (member: Omit<StaffMember, 'id' | 'schoolId' | 'lastPaidDate'>) => void;
  handleUpdateStaff: (
    staffId: string,
    updates: Partial<Omit<StaffMember, 'id' | 'schoolId' | 'employeeIdCode'>>
  ) => void;
  handleDeleteStaff: (staffId: string, reassignToStaffId?: string) => void;
  handleExecuteStaffTransfer: (payload: StaffTransferPayload) => StaffTransferRecord;
  handleAssignStaffGroups: (staffId: string, groupIds: string[]) => void;
  handleUpdateHrStatus: (
    staffId: string,
    status: StaffAttendanceStatus,
    substituteStaffId?: string
  ) => void;
  handleAddAnnouncement: (ann: Omit<Announcement, 'id' | 'schoolId' | 'date'>) => void;
  handleDeleteAnnouncement: (id: string) => void;
  handleSaveSubject: (
    data: Omit<CurriculumSubject, 'id' | 'schoolId' | 'order'>,
    editingId?: string
  ) => void;
  handleReorderSubject: (subjectId: string, direction: 'up' | 'down') => void;
  handleDeleteSubject: (subjectId: string) => void;
  handleAddExemption: (
    studentId: string,
    subjectId: string,
    reasonAr: string,
    reasonFr: string
  ) => void;
  handleRemoveExemption: (exemptionId: string) => void;
  handleUpdateGradeEntry: (
    studentId: string,
    subjectId: string,
    patch: Partial<GradeEntry>
  ) => void;
  handleUpdateGradeLock: (next: GradeLockConfig) => void;
  handleCreateDocRequest: (payload: {
    docType: DocumentRequestType;
    staffId?: string;
    studentId?: string;
    note?: string;
  }) => void;
  handleFulfillDocRequest: (request: DocumentRequest) => void;
  handleImportStudents: (rows: Record<string, string>[]) => void;
  handleImportStaff: (rows: Record<string, string>[]) => void;
  handleImportGrades: (classId: string, rows: Record<string, string>[]) => void;
  handleImportTransfers: (rows: Record<string, string>[]) => void;
  handleSaveReport: (report: DailyReport, studentName: string) => void;
  handleAcknowledgeReport: (studentId: string) => void;
  handlePayInvoice: (
    studentId: string,
    methodAr: string,
    methodFr: string,
    transactionRef?: string
  ) => void;
  handleCloseFinancialMonth: (monthKey: string) => void;
  handleCloseSuperAdminMonth: (monthKey: string) => void;
}

const ScolifyContext = createContext<ScolifyContextValue | null>(null);

export function ScolifyProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useLocalStorage<Language>('scolify_lang_v1', 'ar');
  const [darkMode, setDarkMode] = useLocalStorage<boolean>('scolify_dark_v1', false);
  const [role, setRole] = useLocalStorage<UserRole>('scolify_role_v2', 'superadmin');
  const [schools, setSchools] = useLocalStorage<School[]>(
    'scolify_schools_v4',
    INITIAL_SCHOOLS
  );
  const [classes, setClasses] = useLocalStorage<ClassGroup[]>(
    'scolify_classes_v6',
    INITIAL_CLASSES
  );
  const [activeSchoolId, setActiveSchoolId] = useLocalStorage<string>(
    'scolify_active_school_v3',
    INITIAL_SCHOOLS[0].id
  );
  const [students, setStudents] = useLocalStorage<Student[]>(
    'scolify_students_v5',
    INITIAL_STUDENTS
  );
  const [staff, setStaff] = useLocalStorage<StaffMember[]>(
    'scolify_staff_v6',
    INITIAL_STAFF
  );
  const [transfers, setTransfers] = useLocalStorage<TransferRecord[]>(
    'scolify_transfers_v4',
    INITIAL_TRANSFERS
  );
  const [staffTransfers, setStaffTransfers] = useLocalStorage<StaffTransferRecord[]>(
    'scolify_staff_transfers_v1',
    INITIAL_STAFF_TRANSFERS
  );
  const [reports, setReports] = useLocalStorage<Record<string, DailyReport>>(
    'scolify_reports_v3',
    INITIAL_REPORTS
  );
  const [announcements, setAnnouncements] = useLocalStorage<Announcement[]>(
    'scolify_announcements_v3',
    INITIAL_ANNOUNCEMENTS
  );
  const [invoiceHistory, setInvoiceHistory] = useLocalStorage<Record<string, InvoiceRecord[]>>(
    'scolify_invoices_v3',
    INITIAL_INVOICE_HISTORY
  );
  const [remindedIds, setRemindedIds] = useLocalStorage<string[]>(
    'scolify_reminded_v3',
    []
  );
  const [busRoutes, setBusRoutes] = useLocalStorage<BusRoute[]>(
    'scolify_bus_routes_v3',
    INITIAL_BUS_ROUTES
  );
  const [transportAssignments, setTransportAssignments] = useLocalStorage<
    StudentTransportAssignment[]
  >('scolify_transport_v3', INITIAL_TRANSPORT_ASSIGNMENTS);
  const [canteenMenu] = useLocalStorage<CanteenDayPlan[]>(
    'scolify_canteen_v3',
    INITIAL_CANTEEN_PLAN
  );
  const [expenses, setExpenses] = useLocalStorage<ExpenseRecord[]>(
    'scolify_expenses_v3',
    INITIAL_EXPENSES
  );
  const [preRegistrations, setPreRegistrations] = useLocalStorage<PreRegistrationRequest[]>(
    'scolify_prereg_v3',
    INITIAL_PREREGISTRATIONS
  );
  const [pickupPersons] = useLocalStorage<Record<string, PickupPerson[]>>(
    'scolify_pickups_v3',
    INITIAL_PICKUP_PERSONS
  );
  const [pickupLogs, setPickupLogs] = useLocalStorage<PickupVerificationLog[]>(
    'scolify_pickup_logs_v3',
    []
  );
  const [absenceRequests, setAbsenceRequests] = useLocalStorage<AbsenceRequest[]>(
    'scolify_absences_v3',
    INITIAL_ABSENCE_REQUESTS
  );
  const [homework, setHomework] = useLocalStorage<HomeworkItem[]>(
    'scolify_homework_v4',
    INITIAL_HOMEWORK
  );
  const [curriculumSubjects, setCurriculumSubjects] = useLocalStorage<CurriculumSubject[]>(
    'scolify_curriculum_v6',
    INITIAL_CURRICULUM_SUBJECTS
  );
  const [exemptions, setExemptions] = useLocalStorage<SubjectExemption[]>(
    'scolify_exemptions_v4',
    INITIAL_EXEMPTIONS
  );
  const [gradebook, setGradebook] = useLocalStorage<Record<string, Record<string, GradeEntry>>>(
    'scolify_gradebook_v4',
    INITIAL_GRADEBOOK
  );
  const [publishedClasses, setPublishedClasses] = useLocalStorage<
    Record<string, PublishedClassMeta>
  >('scolify_published_classes_v5', INITIAL_PUBLISHED_CLASSES);
  const [publishedStudentReports, setPublishedStudentReports] = useLocalStorage<
    Record<TermKey, Record<string, PublishedStudentReportMeta>>
  >('scolify_published_student_reports_v5', DEFAULT_PUBLISHED_STUDENT_REPORTS);
  const [submittedClasses, setSubmittedClasses] = useLocalStorage<
    Record<string, GradeSubmissionMeta>
  >('scolify_submitted_classes_v5', INITIAL_SUBMITTED_CLASSES);
  const [gradesByStudent] = useLocalStorage<Record<string, GradeSubject[]>>(
    'scolify_grades_v3',
    INITIAL_GRADES
  );
  const [portfolioItems] = useLocalStorage<PortfolioItem[]>(
    'scolify_portfolio_v3',
    INITIAL_PORTFOLIO_ITEMS
  );
  const [studentLogs, setStudentLogs] = useLocalStorage<
    Record<string, StudentDayLogEntry[]>
  >('scolify_student_att_logs_v1', DEFAULT_STUDENT_LOGS);
  const [staffLogs, setStaffLogs] = useLocalStorage<
    Record<string, StaffDayLogEntry[]>
  >('scolify_staff_att_logs_v1', DEFAULT_STAFF_LOGS);
  const [archivedMonths, setArchivedMonths] = useLocalStorage<
    ArchivedMonthRecord[]
  >('scolify_archived_months_v1', DEFAULT_ARCHIVED_MONTHS);
  const [credentials, setCredentials] = useLocalStorage<UserCredentialRecord[]>(
    'scolify_credentials_v1',
    []
  );
  const [docRequests, setDocRequests] = useLocalStorage<DocumentRequest[]>(
    'scolify_doc_requests_v1',
    INITIAL_DOC_REQUESTS
  );
  const [termGradebook, setTermGradebook] = useLocalStorage<
    Record<TermKey, Record<string, Record<string, GradeEntry>>>
  >('scolify_term_gradebook_v1', DEFAULT_TERM_GRADEBOOK);
  const [gradeLockConfig, setGradeLockConfig] = useLocalStorage<GradeLockConfig>(
    'scolify_grade_lock_v1',
    DEFAULT_GRADE_LOCK
  );
  const [financialSnapshots, setFinancialSnapshots] = useLocalStorage<MonthlyFinancialSnapshot[]>(
    'scolify_fin_snapshots_v1',
    () => buildInitialFinancialSnapshots(schools, students, staff, expenses)
  );
  const [superAdminSnapshots, setSuperAdminSnapshots] = useLocalStorage<
    SuperAdminMonthlySnapshot[]
  >('scolify_sa_snapshots_v1', () => buildInitialSuperAdminSnapshots(schools, students));
  const [tuitionPackages, setTuitionPackages] = useLocalStorage<TuitionPackage[]>(
    'scolify_tuition_packages_v1',
    () => buildInitialTuitionPackages(schools)
  );
  const [adminNotifications, setAdminNotifications] = useLocalStorage<AdminNotification[]>(
    'scolify_admin_notifications_v1',
    INITIAL_ADMIN_NOTIFICATIONS
  );
  const [primaryEvals, setPrimaryEvals] = useLocalStorage<
    Record<string, PrimaryStudentEval>
  >('scolify_primary_evals_v6', () => buildInitialPrimaryEvals(students, classes));
  const [tamazightEnabled, setTamazightEnabled] = useLocalStorage<boolean>(
    'scolify_tamazight_v1',
    true
  );
  const [parentNotifications, setParentNotifications] = useLocalStorage<
    ParentNotification[]
  >('scolify_parent_notifications_v5', []);
  const [activeTerm, setActiveTerm] = useState<TermKey>('t1');
  const [authSession, setAuthSession] = useState<AuthSession | null>(() =>
    readStoredSession()
  );
  const [welcomeSession, setWelcomeSession] = useState<AuthSession | null>(null);
  const [activeCredentialCard, setActiveCredentialCard] =
    useState<UserCredentialRecord | null>(null);
  const [parentPreRegSchoolId, setParentPreRegSchoolId] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [dbConnected, setDbConnected] = useState<boolean>(false);
  const didHydrateRef = useRef<boolean>(false);
  const isHydratedRef = useRef<boolean>(false);
  const gradeSyncTimersRef = useRef<Record<string, number>>({});

  // Initial Supabase hydration + automatic first-run demo seeding
  useEffect(() => {
    if (didHydrateRef.current) return;
    didHydrateRef.current = true;
    let active = true;

    (async () => {
      try {
        const result = await hydrateFromSupabase({
          schools,
          classes,
          staff,
          students,
          primaryEvals,
          financialSnapshots,
          reports,
          homework,
          announcements,
          docRequests,
          tamazightEnabled,
          gradeLockConfig,
          tuitionPackages,
        });
        if (!active) return;
        setDbConnected(result.connected);
        if (result.schools && result.schools.length > 0) {
          setSchools(result.schools);
          if (!result.schools.some((s) => s.id === activeSchoolId)) {
            setActiveSchoolId(result.schools[0].id);
          }
        }
        if (result.classes && result.classes.length > 0) setClasses(result.classes);
        if (result.students && result.students.length > 0) setStudents(result.students);
        if (result.staff && result.staff.length > 0) setStaff(result.staff);
        if (result.primaryEvals) setPrimaryEvals(result.primaryEvals);
        if (result.financialSnapshots && result.financialSnapshots.length > 0) {
          setFinancialSnapshots(result.financialSnapshots);
        }
        if (result.reports) setReports(result.reports);
        if (result.homework && result.homework.length > 0) setHomework(result.homework);
        if (result.announcements && result.announcements.length > 0) {
          setAnnouncements(result.announcements);
        }
        if (result.docRequests && result.docRequests.length > 0) {
          setDocRequests(result.docRequests);
        }
        if (result.gradeLockConfig) setGradeLockConfig(result.gradeLockConfig);
        if (typeof result.tamazightEnabled === 'boolean') {
          setTamazightEnabled(result.tamazightEnabled);
        }
      } catch (err) {
        console.warn('[Scolify Supabase] hydration fallback to local cache:', err);
      } finally {
        if (active) {
          isHydratedRef.current = true;
          setIsLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync Tamazight preference to Supabase after initial hydration
  useEffect(() => {
    if (!isHydratedRef.current || !activeSchoolId) return;
    void dbUpdateSchoolTamazight(activeSchoolId, tamazightEnabled);
  }, [tamazightEnabled, activeSchoolId]);

  // Scoped active school slices
  const activeSchool = useMemo(
    () => schools.find((s) => s.id === activeSchoolId) ?? schools[0],
    [schools, activeSchoolId]
  );

  const activeSchoolClasses = useMemo(
    () => classes.filter((c) => c.schoolId === activeSchool?.id),
    [classes, activeSchool?.id]
  );

  const activeSchoolStudents = useMemo(
    () => students.filter((s) => s.schoolId === activeSchool?.id),
    [students, activeSchool?.id]
  );

  const activeSchoolStaff = useMemo(
    () => staff.filter((m) => m.schoolId === activeSchool?.id),
    [staff, activeSchool?.id]
  );

  const activeSchoolAnnouncements = useMemo(
    () => announcements.filter((a) => a.schoolId === activeSchool?.id),
    [announcements, activeSchool?.id]
  );

  const activeSchoolBusRoutes = useMemo(
    () => busRoutes.filter((r) => r.schoolId === activeSchool?.id),
    [busRoutes, activeSchool?.id]
  );

  const activeSchoolTransport = useMemo(
    () => transportAssignments.filter((t) => t.schoolId === activeSchool?.id),
    [transportAssignments, activeSchool?.id]
  );

  const activeSchoolCanteen = useMemo(() => {
    const filtered = canteenMenu.filter((m) => m.schoolId === activeSchool?.id);
    return filtered.length > 0 ? filtered : canteenMenu;
  }, [canteenMenu, activeSchool?.id]);

  const activeSchoolExpenses = useMemo(
    () => expenses.filter((e) => e.schoolId === activeSchool?.id),
    [expenses, activeSchool?.id]
  );

  const activeSchoolPreRegs = useMemo(
    () => preRegistrations.filter((r) => r.schoolId === activeSchool?.id),
    [preRegistrations, activeSchool?.id]
  );

  const activeSchoolAbsences = useMemo(
    () => absenceRequests.filter((r) => r.schoolId === activeSchool?.id),
    [absenceRequests, activeSchool?.id]
  );

  const activeSchoolHomework = useMemo(
    () => homework.filter((h) => h.schoolId === activeSchool?.id),
    [homework, activeSchool?.id]
  );

  const activeSchoolSubjects = useMemo(
    () => curriculumSubjects.filter((s) => s.schoolId === activeSchool?.id),
    [curriculumSubjects, activeSchool?.id]
  );

  const activeSchoolPickupLogs = useMemo(
    () => pickupLogs.filter((l) => l.schoolId === activeSchool?.id),
    [pickupLogs, activeSchool?.id]
  );

  const activeSchoolArchivedMonths = useMemo(
    () => archivedMonths.filter((m) => m.schoolId === activeSchool?.id),
    [archivedMonths, activeSchool?.id]
  );

  const activeSchoolDocRequests = useMemo(
    () => docRequests.filter((r) => r.schoolId === activeSchool?.id),
    [docRequests, activeSchool?.id]
  );

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = tr(
      lang,
      'Scolify — إدارة رياض الأطفال والمدارس الخاصة',
      'Scolify — Gestion de crèches et écoles privées',
      'Scolify — Kindergarten & Private School Management'
    );
  }, [lang]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  useEffect(() => {
    if (authSession) {
      document.documentElement.dataset.role = role;
    }
  }, [role, authSession]);

  const showToast = useCallback((text: string, tone: ToastMessage['tone'] = 'success') => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast({ id: Date.now(), text, tone });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, tone === 'error' ? 7000 : 3500);
  }, []);

  const reportDbError = useCallback(
    (actionLabel: string, error: string) => {
      console.error(`DB Error (${actionLabel}):`, error);
      showToast(
        tr(
          lang,
          `خطأ في قاعدة البيانات: ${error}`,
          `Erreur base de données (${actionLabel}) : ${error}`,
          `Database error (${actionLabel}): ${error}`
        ),
        'error'
      );
    },
    [lang, showToast]
  );

  const dismissToast = useCallback(() => setToast(null), []);

  const ensurePrimaryEvalForStudent = useCallback(
    (student: Student, classId: string) => {
      const targetClass = classes.find((c) => c.id === classId);
      const detected =
        detectPrimaryLevelFromClass(targetClass) ??
        detectPrimaryLevelFromClass({
          educationLevelAr: student.educationLevelAr,
          educationLevelFr: student.educationLevelFr,
        });
      if (!detected) return;
      setPrimaryEvals((prev) => {
        const existing = prev[student.id];
        if (existing && existing.level === detected) return prev;
        if (existing && existing.level !== detected) {
          return {
            ...prev,
            [student.id]: {
              ...buildEmptyPrimaryEval(student, detected),
              schoolId: student.schoolId,
            },
          };
        }
        return {
          ...prev,
          [student.id]: buildEmptyPrimaryEval(student, detected),
        };
      });
    },
    [classes, setPrimaryEvals]
  );

  const buildPrimaryParentNotif = useCallback(
    (
      rec: PrimaryStudentEval,
      st: Student | undefined,
      term: TermKey,
      nowIso: string
    ): ParentNotification => {
      const level = rec.level;
      const levelMeta = PRIMARY_LEVEL_META[level];
      const outcome = computePrimaryAnnualOutcome(level, rec, tamazightEnabled);
      const termRes = computePrimaryTermResult(level, term, rec, tamazightEnabled);
      const decMeta = DECISION_META[outcome.finalDecision];
      const studentNameAr = st?.fullNameAr ?? '';
      const studentNameFr = st?.fullNameFr ?? '';

      if (level === '1ap') {
        return {
          id: `pnotif-${Date.now()}-${rec.studentId}-${Math.random().toString(36).slice(2, 6)}`,
          schoolId: rec.schoolId,
          studentId: rec.studentId,
          type: 'term_result',
          titleAr: `نشر كشف ${TERM_META[term].ar} — ${levelMeta.labelAr}`,
          titleFr: `Bulletin ${TERM_META[term].shortFr} publié — ${levelMeta.labelFr}`,
          titleEn: `${TERM_META[term].en} Report Published — ${levelMeta.labelEn}`,
          bodyAr: `تم نشر تقييم ${studentNameAr} بمستويات التملّك (أ، ب، ج، د — بدون معدل) مع تسجيل ${rec.absenceHoursByTerm[term] ?? 0} سا غياب.`,
          bodyFr: `L’évaluation par niveaux de maîtrise (sans moyenne) de ${studentNameFr} est disponible (${rec.absenceHoursByTerm[term] ?? 0} h d’absence).`,
          bodyEn: `${studentNameFr}’s mastery-level assessment (no numeric average) is now available (${rec.absenceHoursByTerm[term] ?? 0} absence hours).`,
          term,
          decision: 'mastery_only',
          createdAt: nowIso,
          read: false,
        };
      }

      if (term === 't3') {
        const isRemedial =
          outcome.initialDecision === 'remedial' && !outcome.hasRemedialScores;
        const remedialNamesAr = outcome.remedialSubjects.map((s) => s.nameAr);
        const remedialNamesFr = outcome.remedialSubjects.map((s) => s.nameFr);
        const remedialNamesEn = outcome.remedialSubjects.map((s) => s.nameEn);
        const finalAvg = outcome.postRemedialAverage ?? outcome.annualAverage ?? 0;

        return {
          id: `pnotif-${Date.now()}-${rec.studentId}-${Math.random().toString(36).slice(2, 6)}`,
          schoolId: rec.schoolId,
          studentId: rec.studentId,
          type: isRemedial ? 'remedial_alert' : 'annual_result',
          titleAr: isRemedial
            ? `تنبيه استدراك نهاية السنة — ${levelMeta.labelAr}`
            : `النتيجة السنوية النهائية — ${levelMeta.labelAr}`,
          titleFr: isRemedial
            ? `Alerte rattrapage — ${levelMeta.labelFr}`
            : `Résultat annuel final — ${levelMeta.labelFr}`,
          titleEn: isRemedial
            ? `Remedial Exam Alert — ${levelMeta.labelEn}`
            : `Final Annual Result — ${levelMeta.labelEn}`,
          bodyAr: isRemedial
            ? `المعدل السنوي للتلميذ ${studentNameAr}: ${finalAvg.toFixed(2)}/10. القرار: ${decMeta.ar}. المواد المعنية بالاستدراك: ${remedialNamesAr.join('، ')}.`
            : `المعدل السنوي للتلميذ ${studentNameAr}: ${finalAvg.toFixed(2)}/10 (${TERM_META.t1.ar}: ${(outcome.t1.average ?? 0).toFixed(2)} | ${TERM_META.t2.ar}: ${(outcome.t2.average ?? 0).toFixed(2)} | ${TERM_META.t3.ar}: ${(outcome.t3.average ?? 0).toFixed(2)}). القرار: ${decMeta.ar}.`,
          bodyFr: isRemedial
            ? `Moyenne annuelle de ${studentNameFr} : ${finalAvg.toFixed(2)}/10. Décision : ${decMeta.fr}. Matières de rattrapage : ${remedialNamesFr.join(', ')}.`
            : `Moyenne annuelle de ${studentNameFr} : ${finalAvg.toFixed(2)}/10. Décision : ${decMeta.fr}.`,
          bodyEn: isRemedial
            ? `${studentNameFr}’s annual average: ${finalAvg.toFixed(2)}/10. Decision: ${decMeta.en}. Remedial subjects: ${remedialNamesEn.join(', ')}.`
            : `${studentNameFr}’s annual average: ${finalAvg.toFixed(2)}/10. Decision: ${decMeta.en}.`,
          term: 't3',
          annualAverage: finalAvg,
          decision: outcome.finalDecision,
          remedialSubjectsAr: isRemedial ? remedialNamesAr : undefined,
          createdAt: nowIso,
          read: false,
        };
      }

      const avg = termRes.average ?? 0;
      return {
        id: `pnotif-${Date.now()}-${rec.studentId}-${Math.random().toString(36).slice(2, 6)}`,
        schoolId: rec.schoolId,
        studentId: rec.studentId,
        type: 'term_result',
        titleAr: `نشر كشف ${TERM_META[term].ar} — ${levelMeta.labelAr}`,
        titleFr: `Bulletin ${TERM_META[term].shortFr} publié — ${levelMeta.labelFr}`,
        titleEn: `${TERM_META[term].en} Report Published — ${levelMeta.labelEn}`,
        bodyAr: `معدل ${studentNameAr} في ${TERM_META[term].ar}: ${avg.toFixed(2)}/10 (${termRes.denominator} مواد).`,
        bodyFr: `Moyenne de ${studentNameFr} (${TERM_META[term].shortFr}) : ${avg.toFixed(2)}/10 (${termRes.denominator} matières).`,
        bodyEn: `${studentNameFr}’s ${TERM_META[term].en} average: ${avg.toFixed(2)}/10 (${termRes.denominator} subjects).`,
        term,
        annualAverage: avg,
        createdAt: nowIso,
        read: false,
      };
    },
    [tamazightEnabled]
  );

  const handleAuthenticate = (session: AuthSession) => {
    setAuthSession(session);
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
      const storage = session.rememberMe
        ? window.localStorage
        : window.sessionStorage;
      storage.setItem(AUTH_STORAGE_KEY, JSON.stringify(session));
    } catch {
      // Ignore storage restrictions
    }
    setRole(session.role);
    if (session.schoolId && schools.some((s) => s.id === session.schoolId)) {
      setActiveSchoolId(session.schoolId);
    }
    setWelcomeSession(session);
  };

  const handleLogout = () => {
    setAuthSession(null);
    try {
      window.localStorage.removeItem(AUTH_STORAGE_KEY);
      window.sessionStorage.removeItem(AUTH_STORAGE_KEY);
    } catch {
      // Ignore storage restrictions
    }
    showToast(
      tr(lang, 'تم تسجيل الخروج بنجاح', 'Vous êtes déconnecté', 'Signed out successfully'),
      'info'
    );
  };

  const handleToggleLang = () => {
    setLang((prev) => (prev === 'ar' ? 'fr' : prev === 'fr' ? 'en' : 'ar'));
  };

  const handleChangeLang = (next: Language) => setLang(next);
  const handleToggleDarkMode = () => setDarkMode((prev) => !prev);

  const handleUpdateTuitionPackage = (
    pkgId: string,
    updates: Partial<TuitionPackage>
  ) => {
    const nextPackages = tuitionPackages.map((p) =>
      p.id === pkgId ? { ...p, ...updates } : p
    );
    setTuitionPackages(nextPackages);
    const updated = nextPackages.find((p) => p.id === pkgId);
    if (updated?.schoolId) {
      void dbUpdateSchoolTuitionPackages(
        updated.schoolId,
        nextPackages.filter((p) => p.schoolId === updated.schoolId)
      );
    }
    showToast(
      tr(
        lang,
        'تم تحديث سعر وتفاصيل باقة الاشتراك بنجاح.',
        'Forfait de scolarité mis à jour avec succès.',
        'Tuition package updated successfully.'
      )
    );
  };

  const handleMarkAllNotificationsRead = () => {
    setAdminNotifications((prev) =>
      prev.map((n) => (n.schoolId === activeSchool?.id ? { ...n, read: true } : n))
    );
  };

  const handleUpdatePrimaryEval = (
    studentId: string,
    updater: (prev: PrimaryStudentEval) => PrimaryStudentEval
  ) => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return;
    const cls = classes.find((c) => c.id === st.classId);
    const detectedLevel =
      detectPrimaryLevelFromClass(cls) ??
      detectPrimaryLevelFromClass({
        educationLevelAr: st.educationLevelAr,
        educationLevelFr: st.educationLevelFr,
      }) ??
      '2ap';
    setPrimaryEvals((prev) => {
      const existing = prev[studentId] ?? buildEmptyPrimaryEval(st, detectedLevel);
      const nextRec = updater(existing);
      if (gradeSyncTimersRef.current[studentId]) {
        window.clearTimeout(gradeSyncTimersRef.current[studentId]);
      }
      gradeSyncTimersRef.current[studentId] = window.setTimeout(() => {
        void dbUpsertPrimaryEval(nextRec, st.classId, tamazightEnabled, ['t1', 't2', 't3']).then(
          ({ error }) => {
            if (error) reportDbError('saveGrade', error);
          }
        );
      }, 350);
      return {
        ...prev,
        [studentId]: nextRec,
      };
    });
  };

  /**
   * Educator action: Save & Submit grades to School Admin for review.
   * NEVER publishes directly to parents.
   */
  const handleSubmitClassGradesForReview = (
    classId: string,
    termOverride?: TermKey,
    submittedBy?: { ar: string; fr: string }
  ) => {
    const term = termOverride ?? activeTerm;
    const cls = classes.find((c) => c.id === classId);
    if (!cls) return;
    const nowIso = new Date().toISOString();
    const byAr = submittedBy?.ar ?? cls.teacherAr ?? 'الأستاذ(ة)';
    const byFr = submittedBy?.fr ?? cls.teacherFr ?? 'Enseignant(e)';

    setSubmittedClasses((prev) => ({
      ...prev,
      [`${classId}:${term}`]: {
        classId,
        term,
        submittedAt: nowIso,
        submittedByAr: byAr,
        submittedByFr: byFr,
      },
    }));

    const primaryLvl = detectPrimaryLevelFromClass(cls);
    const clsStudents = students.filter((s) => s.classId === classId);
    if (primaryLvl) {
      setPrimaryEvals((prev) => {
        const next = { ...prev };
        clsStudents.forEach((st) => {
          const existing = next[st.id] ?? buildEmptyPrimaryEval(st, primaryLvl);
          const updatedRec: PrimaryStudentEval = {
            ...existing,
            level: primaryLvl,
            teacherSubmittedTerms: {
              ...(existing.teacherSubmittedTerms ?? {}),
              [term]: {
                submittedAt: nowIso,
                submittedByAr: byAr,
                submittedByFr: byFr,
              },
            },
          };
          next[st.id] = updatedRec;
          void dbUpsertPrimaryEval(updatedRec, st.classId, tamazightEnabled, [term]).then(
            ({ error }) => {
              if (error) reportDbError('submitGrades', error);
            }
          );
        });
        return next;
      });
    }

    setAdminNotifications((prev) => [
      {
        id: `notif-sub-${Date.now()}-${classId}`,
        schoolId: cls.schoolId,
        type: 'grade_submission',
        titleAr: `نقاط جاهزة للمراجعة — ${cls.nameAr} (${TERM_META[term].ar})`,
        titleFr: `Notes soumises pour révision — ${cls.nameFr} (${TERM_META[term].shortFr})`,
        titleEn: `Grades Submitted for Review — ${cls.nameFr} (${TERM_META[term].en})`,
        bodyAr: `أرسل(ت) ${byAr} نقاط ${clsStudents.length} تلميذ في ${cls.nameAr} للإدارة من أجل المراجعة والنشر لأولياء الأمور.`,
        bodyFr: `${byFr} a soumis les notes de ${clsStudents.length} élève(s) (${cls.nameFr}) pour révision et publication.`,
        bodyEn: `${byFr} submitted grades for ${clsStudents.length} student(s) in ${cls.nameFr} for admin review and publishing.`,
        createdAt: nowIso,
        read: false,
      },
      ...prev,
    ]);

    showToast(
      tr(
        lang,
        `تم حفظ النقاط وإرسالها للإدارة للمراجعة (${cls.nameAr}) — لن تظهر للأولياء إلا بعد نشر الإدارة.`,
        `Notes enregistrées et soumises à la direction (${cls.nameFr}) pour validation.`,
        `Grades saved and submitted to admin (${cls.nameFr}) for review.`
      )
    );
  };

  /**
   * Admin-only Individual Toggle for Primary (1AP–5AP) student report card.
   */
  const handleTogglePrimaryStudentPublish = async (studentId: string, term: TermKey) => {
    const st = students.find((s) => s.id === studentId);
    if (!st) return;
    const cls = classes.find((c) => c.id === st.classId);
    const level =
      primaryEvals[studentId]?.level ??
      detectPrimaryLevelFromClass(cls) ??
      '2ap';
    const existing = primaryEvals[studentId] ?? buildEmptyPrimaryEval(st, level);
    const willPublish = !existing.publishedTerms[term];
    const nowIso = new Date().toISOString();

    const updatedRec: PrimaryStudentEval = {
      ...existing,
      level,
      publishedTerms: { ...existing.publishedTerms, [term]: willPublish },
      publishedFinal: term === 't3' ? willPublish : existing.publishedFinal,
      publishedMetaByTerm: {
        ...(existing.publishedMetaByTerm ?? {}),
        [term]: willPublish
          ? {
              publishedAt: nowIso,
              publishedByAr: activeSchool?.directorAr ?? 'الإدارة',
              publishedByFr: activeSchool?.directorFr ?? 'Direction',
            }
          : undefined,
      },
    };

    const { error } = await dbUpsertPrimaryEval(updatedRec, st.classId, tamazightEnabled, [term]);
    if (error) {
      reportDbError('publishReportCard', error);
      return;
    }
    setPrimaryEvals((prev) => ({ ...prev, [studentId]: updatedRec }));

    if (willPublish) {
      const notif = buildPrimaryParentNotif(updatedRec, st, term, nowIso);
      setParentNotifications((prev) => [notif, ...prev]);
      showToast(
        tr(
          lang,
          `تم نشر كشف ${st.fullNameAr} (${TERM_META[term].ar}) وإشعار ولي الأمر.`,
          `Bulletin de ${st.fullNameFr} (${TERM_META[term].shortFr}) publié.`,
          `${st.fullNameFr}’s ${TERM_META[term].en} report card published.`
        )
      );
    } else {
      showToast(
        tr(
          lang,
          `تم سحب كشف ${st.fullNameAr} مؤقتاً وإرجاعه لقيد المراجعة.`,
          `Bulletin de ${st.fullNameFr} remis en révision.`,
          `${st.fullNameFr}’s report card returned to under review.`
        ),
        'info'
      );
    }
  };

  /**
   * Admin-only Batch Publish for Primary (1AP–5AP) by level code OR classId.
   */
  const handlePublishPrimaryLevelResults = (
    levelOrClassId: PrimaryLevelCode | string,
    term: TermKey
  ) => {
    if (!activeSchool) return;
    const isLevelCode = ['1ap', '2ap', '3ap', '4ap', '5ap'].includes(levelOrClassId);
    const targetClass = isLevelCode
      ? undefined
      : classes.find((c) => c.id === levelOrClassId);
    const resolvedLevel: PrimaryLevelCode = isLevelCode
      ? (levelOrClassId as PrimaryLevelCode)
      : detectPrimaryLevelFromClass(targetClass) ?? '2ap';

    const levelMeta = PRIMARY_LEVEL_META[resolvedLevel];
    const nowIso = new Date().toISOString();

    const targetStudents = students.filter((st) => {
      if (st.schoolId !== activeSchool.id) return false;
      if (targetClass) return st.classId === targetClass.id;
      const cls = classes.find((c) => c.id === st.classId);
      const lvl =
        primaryEvals[st.id]?.level ??
        detectPrimaryLevelFromClass(cls) ??
        detectPrimaryLevelFromClass({
          educationLevelAr: st.educationLevelAr,
          educationLevelFr: st.educationLevelFr,
        });
      return lvl === resolvedLevel;
    });

    if (targetStudents.length === 0) {
      showToast(
        tr(
          lang,
          'لا يوجد تلاميذ مسجلون في هذا الفوج/المستوى حالياً.',
          'Aucun élève enregistré dans ce groupe/niveau.',
          'No students registered in this class/level.'
        ),
        'info'
      );
      return;
    }

    const updatedMap: Record<string, PrimaryStudentEval> = {};
    const newParentNotifs: ParentNotification[] = [];

    targetStudents.forEach((st) => {
      const existing = primaryEvals[st.id] ?? buildEmptyPrimaryEval(st, resolvedLevel);
      const updatedRec: PrimaryStudentEval = {
        ...existing,
        level: resolvedLevel,
        publishedTerms: { ...existing.publishedTerms, [term]: true },
        publishedFinal: term === 't3' ? true : existing.publishedFinal,
        publishedMetaByTerm: {
          ...(existing.publishedMetaByTerm ?? {}),
          [term]: {
            publishedAt: nowIso,
            publishedByAr: activeSchool.directorAr,
            publishedByFr: activeSchool.directorFr,
          },
        },
      };
      updatedMap[st.id] = updatedRec;
      newParentNotifs.push(buildPrimaryParentNotif(updatedRec, st, term, nowIso));
    });

    setPrimaryEvals((prev) => ({ ...prev, ...updatedMap }));
    setParentNotifications((prev) => [...newParentNotifs, ...prev]);
    Object.values(updatedMap).forEach((rec) => {
      const st = targetStudents.find((s) => s.id === rec.studentId);
      if (st?.classId) {
        void dbUpsertPrimaryEval(rec, st.classId, tamazightEnabled, [term]).then(({ error }) => {
          if (error) reportDbError('publishBatchGrades', error);
        });
      }
    });

    const scopeLabelAr = targetClass ? targetClass.nameAr : levelMeta.labelAr;
    const scopeLabelFr = targetClass ? targetClass.nameFr : levelMeta.labelFr;

    setAdminNotifications((prev) => [
      {
        id: `notif-res-${Date.now()}`,
        schoolId: activeSchool.id,
        type: 'academic_result',
        titleAr: `تم نشر نتائج ${scopeLabelAr} (${TERM_META[term].ar})`,
        titleFr: `Résultats ${scopeLabelFr} publiés (${TERM_META[term].shortFr})`,
        titleEn: `${scopeLabelFr} Results Published (${TERM_META[term].en})`,
        bodyAr: `تم النشر الجماعي وإرسال ${newParentNotifs.length} إشعاراً فورياً لأولياء الأمور بكشوف النقاط.`,
        bodyFr: `Publication groupée : ${newParentNotifs.length} notification(s) envoyée(s) aux parents.`,
        bodyEn: `Batch publish complete: ${newParentNotifs.length} instant notification(s) sent to parents.`,
        createdAt: nowIso,
        read: false,
      },
      ...prev,
    ]);

    showToast(
      tr(
        lang,
        `تم نشر نتائج ${scopeLabelAr} (${TERM_META[term].ar}) وإشعار ${newParentNotifs.length} ولي أمر فورياً.`,
        `Résultats ${scopeLabelFr} publiés et ${newParentNotifs.length} parent(s) notifié(s).`,
        `${scopeLabelFr} results published and ${newParentNotifs.length} parent(s) notified.`
      )
    );
  };

  /**
   * Admin-only Individual Toggle for Kindergarten / General student report card.
   */
  const handleToggleStudentReportPublish = (studentId: string, termOverride?: TermKey) => {
    const term = termOverride ?? activeTerm;
    const st = students.find((s) => s.id === studentId);
    if (!st) return;
    const isCurrentlyPublished = Boolean(publishedStudentReports[term]?.[studentId]);
    const nowIso = new Date().toISOString();

    if (isCurrentlyPublished) {
      setPublishedStudentReports((prev) => {
        const nextTerm = { ...(prev[term] ?? {}) };
        delete nextTerm[studentId];
        return { ...prev, [term]: nextTerm };
      });
      void dbUpsertGeneralGradeEntry({
        schoolId: st.schoolId,
        studentId,
        classId: st.classId,
        term,
        entries: termGradebook[term]?.[studentId] ?? {},
        published: false,
      });
      showToast(
        tr(
          lang,
          `تم سحب كشف ${st.fullNameAr} (${TERM_META[term].ar}) وإرجاعه لقيد المراجعة.`,
          `Bulletin de ${st.fullNameFr} remis en révision.`,
          `${st.fullNameFr}’s report card returned to under review.`
        ),
        'info'
      );
    } else {
      const meta: PublishedStudentReportMeta = {
        studentId,
        classId: st.classId,
        term,
        publishedAt: TODAY_ISO,
        termLabelAr: `${TERM_META[term].ar} 2026/2027`,
        termLabelFr: `${TERM_META[term].fr} (2026/2027)`,
        publishedByAr: activeSchool?.directorAr ?? 'الإدارة',
        publishedByFr: activeSchool?.directorFr ?? 'Direction',
      };
      setPublishedStudentReports((prev) => ({
        ...prev,
        [term]: {
          ...(prev[term] ?? {}),
          [studentId]: meta,
        },
      }));
      void dbUpsertGeneralGradeEntry({
        schoolId: st.schoolId,
        studentId,
        classId: st.classId,
        term,
        entries: termGradebook[term]?.[studentId] ?? {},
        published: true,
      });
      setParentNotifications((prev) => [
        {
          id: `pnotif-gen-${Date.now()}-${studentId}`,
          schoolId: st.schoolId,
          studentId,
          type: 'term_result',
          titleAr: `نشر كشف ${TERM_META[term].ar} — ${st.fullNameAr}`,
          titleFr: `Bulletin ${TERM_META[term].shortFr} publié — ${st.fullNameFr}`,
          titleEn: `${TERM_META[term].en} Report Published — ${st.fullNameFr}`,
          bodyAr: `أصبح كشف نقاط ${st.fullNameAr} لـ ${TERM_META[term].ar} متاحاً الآن للعرض والطباعة بعد مصادقة الإدارة.`,
          bodyFr: `Le bulletin de ${st.fullNameFr} (${TERM_META[term].shortFr}) est désormais disponible.`,
          bodyEn: `${st.fullNameFr}’s ${TERM_META[term].en} report card is now available.`,
          term,
          createdAt: nowIso,
          read: false,
        },
        ...prev,
      ]);
      showToast(
        tr(
          lang,
          `تم نشر كشف ${st.fullNameAr} (${TERM_META[term].ar}) وإشعار ولي الأمر.`,
          `Bulletin de ${st.fullNameFr} (${TERM_META[term].shortFr}) publié.`,
          `${st.fullNameFr}’s report card published.`
        )
      );
    }
  };

  /**
   * Admin-only Batch Publish for Kindergarten / General class report cards.
   */
  const handlePublishClassGrades = (classId: string, termOverride?: TermKey) => {
    const term = termOverride ?? activeTerm;
    const cls = classes.find((c) => c.id === classId);
    const clsStudents = students.filter((s) => s.classId === classId);
    const nowIso = new Date().toISOString();

    setPublishedClasses((prev) => ({
      ...prev,
      [classId]: {
        classId,
        publishedAt: TODAY_ISO,
        termLabelAr: `${TERM_META[term].ar} 2026/2027`,
        termLabelFr: `${TERM_META[term].fr} (2026/2027)`,
      },
    }));

    setPublishedStudentReports((prev) => {
      const nextTerm = { ...(prev[term] ?? {}) };
      clsStudents.forEach((st) => {
        nextTerm[st.id] = {
          studentId: st.id,
          classId,
          term,
          publishedAt: TODAY_ISO,
          termLabelAr: `${TERM_META[term].ar} 2026/2027`,
          termLabelFr: `${TERM_META[term].fr} (2026/2027)`,
          publishedByAr: activeSchool?.directorAr ?? 'الإدارة',
          publishedByFr: activeSchool?.directorFr ?? 'Direction',
        };
      });
      return { ...prev, [term]: nextTerm };
    });

    const newNotifs: ParentNotification[] = clsStudents.map((st) => ({
      id: `pnotif-cls-${Date.now()}-${st.id}`,
      schoolId: st.schoolId,
      studentId: st.id,
      type: 'term_result',
      titleAr: `نشر كشف ${TERM_META[term].ar} — ${cls?.nameAr ?? ''}`,
      titleFr: `Bulletin ${TERM_META[term].shortFr} publié — ${cls?.nameFr ?? ''}`,
      titleEn: `${TERM_META[term].en} Report Published — ${cls?.nameFr ?? ''}`,
      bodyAr: `تم نشر كشف نقاط ${st.fullNameAr} لـ ${TERM_META[term].ar} من طرف الإدارة.`,
      bodyFr: `Le bulletin de ${st.fullNameFr} (${TERM_META[term].shortFr}) a été publié par la direction.`,
      bodyEn: `${st.fullNameFr}’s ${TERM_META[term].en} report card was published by administration.`,
      term,
      createdAt: nowIso,
      read: false,
    }));
    setParentNotifications((prev) => [...newNotifs, ...prev]);

    const clsName = cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : '';
    showToast(
      tr(
        lang,
        `تم نشر كشوف ${TERM_META[term].ar} لكامل ${clsName} وإشعار ${newNotifs.length} ولي أمر.`,
        `Bulletins (${TERM_META[term].shortFr}) publiés pour ${clsName} (${newNotifs.length} parent(s) notifié(s)).`,
        `${TERM_META[term].en} reports published for ${clsName} (${newNotifs.length} parents notified).`
      )
    );
  };

  const handleSaveRemedialResults = async (
    student: Student,
    scores: Record<string, number>
  ) => {
    const existing =
      primaryEvals[student.id] ?? buildEmptyPrimaryEval(student, '3ap');
    const updatedRec: PrimaryStudentEval = {
      ...existing,
      remedialScores: { ...existing.remedialScores, ...scores },
      publishedTerms: { ...existing.publishedTerms, t3: true },
      publishedFinal: true,
    };
    const { error } = await dbUpsertPrimaryEval(updatedRec, student.classId, tamazightEnabled, ['t3']);
    if (error) {
      reportDbError('saveRemedial', error);
      return;
    }
    setPrimaryEvals((prev) => ({ ...prev, [student.id]: updatedRec }));

    const outcome = computePrimaryAnnualOutcome(
      updatedRec.level,
      updatedRec,
      tamazightEnabled
    );
    const decMeta = DECISION_META[outcome.finalDecision];
    const postAvg = outcome.postRemedialAverage ?? outcome.annualAverage ?? 0;

    setParentNotifications((prev) => [
      {
        id: `pnotif-rem-${Date.now()}-${student.id}`,
        schoolId: student.schoolId,
        studentId: student.id,
        type: 'post_remedial',
        titleAr: 'قرار الامتحان الاستدراكي النهائي',
        titleFr: 'Décision finale après rattrapage',
        titleEn: 'Final Post-Remedial Decision',
        bodyAr: `بعد احتساب نقاط الاستدراك للتلميذ ${student.fullNameAr}، أصبح المعدل السنوي النهائي: ${postAvg.toFixed(2)}/10. القرار النهائي: ${decMeta.ar}.`,
        bodyFr: `Après rattrapage pour ${student.fullNameFr}, la moyenne annuelle finale est de ${postAvg.toFixed(2)}/10. Décision : ${decMeta.fr}.`,
        bodyEn: `After remedial scores for ${student.fullNameFr}, final annual average is ${postAvg.toFixed(2)}/10. Decision: ${decMeta.en}.`,
        term: 't3',
        annualAverage: postAvg,
        decision: outcome.finalDecision,
        createdAt: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);

    showToast(
      tr(
        lang,
        `تم حفظ نقاط الاستدراك وإشعار ولي الأمر — المعدل الجديد: ${postAvg.toFixed(2)}/10 (${decMeta.ar})`,
        `Notes de rattrapage enregistrées — Moyenne : ${postAvg.toFixed(2)}/10 (${decMeta.fr})`,
        `Remedial scores saved — New avg: ${postAvg.toFixed(2)}/10 (${decMeta.en})`
      )
    );
  };

  const handleAddSchool = async (
    data: Omit<
      School,
      | 'id'
      | 'baselineOtherStudents'
      | 'baselineOtherGroups'
      | 'baselineOtherPresent'
      | 'baselineOtherRevenue'
      | 'revenueMultiplier'
    >
  ) => {
    const stage = data.educationalStage ?? 'both';
    const isPrimaryOnly = stage === 'primary_only';
    const draftSchool: Omit<School, 'id'> = {
      ...data,
      educationalStage: stage,
      baselineOtherStudents: 0,
      baselineOtherGroups: 0,
      baselineOtherPresent: 0,
      baselineOtherRevenue: 0,
      revenueMultiplier: 0.18,
    };

    const { data: insertedRow, error } = await dbInsertSchool(draftSchool);
    if (error || !insertedRow) {
      reportDbError('addSchool', error ?? 'Insert returned empty row');
      return;
    }

    const newId = String(insertedRow.id);
    const enrichedSchool: School = {
      ...draftSchool,
      id: newId,
      nameAr: String(insertedRow.name ?? data.nameAr),
      wilayaAr: String(insertedRow.wilaya ?? data.wilayaAr),
      monthlySaaSFee: Number(insertedRow.monthly_fee_dzd ?? data.monthlySaaSFee),
    };

    const starterClassDraft: Omit<ClassGroup, 'id'> = isPrimaryOnly
      ? {
          schoolId: newId,
          nameAr: 'السنة الأولى ابتدائي — فوج أ',
          nameFr: '1AP — Groupe A',
          ageRangeAr: '6 سنوات',
          ageRangeFr: '6 ans',
          educationLevelAr: 'السنة الأولى ابتدائي (1AP) — 6 سنوات',
          educationLevelFr: '1ère Année Primaire (1AP) — 6 ans',
          primaryLevel: '1ap',
          teacherAr: data.directorAr,
          teacherFr: data.directorFr,
          arabicTeacherAr: data.directorAr,
          arabicTeacherFr: data.directorFr,
          room: 'P-101',
          capacity: 26,
          monthlyFee: data.plan === 'pro' ? 15000 : 12000,
          accentColor: data.accentColor,
        }
      : {
          schoolId: newId,
          nameAr: 'فوج البراعم',
          nameFr: 'Groupe Bourgeons',
          ageRangeAr: '3 - 5 سنوات',
          ageRangeFr: '3 - 5 ans',
          educationLevelAr: 'القسم المتوسط (Moyenne Section) — من 3 إلى 4 سنوات',
          educationLevelFr: 'Moyenne Section — de 3 à 4 ans',
          teacherAr: data.directorAr,
          teacherFr: data.directorFr,
          room: 'قاعة 01',
          capacity: 18,
          monthlyFee: data.plan === 'pro' ? 12000 : 9500,
          accentColor: data.accentColor,
        };

    const { data: insertedCls, error: clsError } = await dbInsertClass(starterClassDraft);
    if (clsError || !insertedCls) {
      reportDbError('starterClass', clsError ?? 'Starter class insert returned empty row');
    }
    const starterClass: ClassGroup = {
      ...starterClassDraft,
      id: insertedCls?.id ? String(insertedCls.id) : `grp-${Date.now()}`,
    };

    setSchools((prev) => [enrichedSchool, ...prev]);
    if (!clsError && insertedCls) {
      setClasses((prev) => [...prev, starterClass]);
      if (isPrimaryOnly) {
        const autoSubjects = buildCurriculumSubjectsForClass(starterClass, false);
        if (autoSubjects.length > 0) {
          setCurriculumSubjects((prev) => [...prev, ...autoSubjects]);
        }
      }
    }
    const name = lang === 'ar' ? enrichedSchool.nameAr : enrichedSchool.nameFr;
    showToast(TRANSLATIONS[lang].superadmin.table.addedToast.replace('{name}', name));
  };

  const handleUpdateSchool = async (schoolId: string, patch: Partial<School>) => {
    const target = schools.find((s) => s.id === schoolId);
    if (!target) return;
    const { error } = await dbUpdateSchool(schoolId, patch);
    if (error) {
      reportDbError('updateSchool', error);
      return;
    }
    const updatedSchool: School = { ...target, ...patch };
    setSchools((prev) =>
      prev.map((sch) => (sch.id === schoolId ? updatedSchool : sch))
    );
    const displayName =
      lang === 'ar' ? patch.nameAr ?? target.nameAr : patch.nameFr ?? target.nameFr;
    showToast(
      tr(
        lang,
        `تم تحديث بيانات المؤسسة والأطوار المعتمدة: ${displayName}`,
        `Établissement mis à jour : ${displayName}`,
        `Institution updated: ${displayName}`
      )
    );
  };

  const handleApproveSchool = async (schoolId: string) => {
    const target = schools.find((s) => s.id === schoolId);
    if (!target) return;
    const nextPlan = target.pendingPlan ?? target.plan;
    const planDef = SAAS_PLANS[nextPlan];
    const { error } = await dbUpdateSchool(
      schoolId,
      {
        status: 'active',
        plan: nextPlan,
        monthlySaaSFee: planDef.priceDZD,
      },
      {
        hasTamazight: tamazightEnabled,
        gradeLock: gradeLockConfig,
      }
    );
    if (error) {
      reportDbError('approveSchool', error);
      return;
    }
    const approvedSchool: School = {
      ...target,
      status: 'active',
      plan: nextPlan,
      monthlySaaSFee: planDef.priceDZD,
      pendingPlan: undefined,
      requestedPlanAt: undefined,
      renewalDate: '2027-12-27',
    };
    setSchools((prev) =>
      prev.map((sch) => (sch.id === schoolId ? approvedSchool : sch))
    );
    const name = lang === 'ar' ? target.nameAr : target.nameFr;
    const planName = lang === 'ar' ? planDef.nameAr : planDef.nameFr;
    showToast(
      lang === 'ar'
        ? `تمت الموافقة وتفعيل اشتراك ${name} (${planName})`
        : `${name} approuvée et activée (${planName})`
    );
  };

  const handleSuspendSchool = async (schoolId: string) => {
    const target = schools.find((s) => s.id === schoolId);
    const { error } = await dbUpdateSchool(schoolId, { status: 'suspended' });
    if (error) {
      reportDbError('suspendSchool', error);
      return;
    }
    setSchools((prev) =>
      prev.map((sch) =>
        sch.id === schoolId ? { ...sch, status: 'suspended' } : sch
      )
    );
    if (target) {
      const name = lang === 'ar' ? target.nameAr : target.nameFr;
      showToast(
        lang === 'ar'
          ? `تم تعليق خدمات مؤسسة ${name} مؤقتاً`
          : `Services suspendus temporairement pour ${name}`,
        'info'
      );
    }
  };

  const handleDeleteSchool = async (schoolId: string) => {
    const target = schools.find((s) => s.id === schoolId);
    const { error } = await dbDeleteSchool(schoolId);
    if (error) {
      reportDbError('deleteSchool', error);
      return;
    }
    const remaining = schools.filter((s) => s.id !== schoolId);
    setSchools(remaining);
    setStudents((prev) => prev.filter((s) => s.schoolId !== schoolId));
    setClasses((prev) => prev.filter((c) => c.schoolId !== schoolId));
    setStaff((prev) => prev.filter((m) => m.schoolId !== schoolId));
    setStaffTransfers((prev) =>
      prev.filter((t) => t.fromSchoolId !== schoolId && t.toSchoolId !== schoolId)
    );
    setAnnouncements((prev) => prev.filter((a) => a.schoolId !== schoolId));
    setBusRoutes((prev) => prev.filter((r) => r.schoolId !== schoolId));
    setTransportAssignments((prev) => prev.filter((t) => t.schoolId !== schoolId));
    setExpenses((prev) => prev.filter((e) => e.schoolId !== schoolId));
    setPreRegistrations((prev) => prev.filter((p) => p.schoolId !== schoolId));
    setAbsenceRequests((prev) => prev.filter((a) => a.schoolId !== schoolId));
    setHomework((prev) => prev.filter((h) => h.schoolId !== schoolId));
    setCurriculumSubjects((prev) => prev.filter((c) => c.schoolId !== schoolId));
    setDocRequests((prev) => prev.filter((d) => d.schoolId !== schoolId));
    if (activeSchoolId === schoolId && remaining[0]) {
      setActiveSchoolId(remaining[0].id);
    }
    if (target) {
      const name = lang === 'ar' ? target.nameAr : target.nameFr;
      showToast(
        lang === 'ar'
          ? `تم حذف مؤسسة ${name} وجميع بياناتها نهائياً`
          : `${name} et ses données ont été supprimées`,
        'info'
      );
    }
  };

  const handleOpenSchool = (schoolId: string) => {
    setActiveSchoolId(schoolId);
    setRole('admin');
  };

  const handleChangeSchoolPlan = async (schoolId: string, plan: PlanType) => {
    const planDef = SAAS_PLANS[plan];
    const target = schools.find((s) => s.id === schoolId);
    const nextStatus = target?.status === 'pending_approval' ? 'active' : target?.status;
    const { error } = await dbUpdateSchool(schoolId, {
      plan,
      monthlySaaSFee: planDef.priceDZD,
      status: nextStatus,
    });
    if (error) {
      reportDbError('changePlan', error);
      return;
    }
    setSchools((prev) =>
      prev.map((sch) =>
        sch.id === schoolId
          ? {
              ...sch,
              plan,
              monthlySaaSFee: planDef.priceDZD,
              pendingPlan: undefined,
              requestedPlanAt: undefined,
              status: sch.status === 'pending_approval' ? 'active' : sch.status,
            }
          : sch
      )
    );
    const schName = target ? (lang === 'ar' ? target.shortNameAr : target.shortNameFr) : '';
    const planName = lang === 'ar' ? planDef.nameAr : planDef.nameFr;
    showToast(
      lang === 'ar'
        ? `تم تحديث باقة ${schName} إلى ${planName}`
        : `Forfait de ${schName} mis à jour vers ${planName}`
    );
  };

  const handleRequestSchoolPlan = async (schoolId: string, plan: PlanType) => {
    const target = schools.find((s) => s.id === schoolId);
    if (!target || (target.plan === plan && !target.pendingPlan)) return;
    const planDef = SAAS_PLANS[plan];
    const { error } = await dbUpdateSchool(schoolId, { status: 'pending_approval' });
    if (error) {
      reportDbError('requestPlan', error);
      return;
    }
    setSchools((prev) =>
      prev.map((sch) =>
        sch.id === schoolId
          ? {
              ...sch,
              status: 'pending_approval',
              pendingPlan: plan,
              requestedPlanAt: TODAY_ISO,
            }
          : sch
      )
    );
    const planName = lang === 'ar' ? planDef.nameAr : planDef.nameFr;
    showToast(
      lang === 'ar'
        ? `تم إرسال طلب باقة ${planName} — في انتظار موافقة الإدارة العليا`
        : `Demande pour ${planName} envoyée — en attente d’approbation`,
      'info'
    );
  };

  const handleAddBusRoute = (route: Omit<BusRoute, 'id' | 'schoolId'>) => {
    if (!activeSchool) return;
    setBusRoutes((prev) => [
      { ...route, id: `bus-${Date.now()}`, schoolId: activeSchool.id },
      ...prev,
    ]);
    showToast(lang === 'ar' ? 'تمت إضافة خط النقل المدرسي' : 'Ligne de transport ajoutée');
  };

  const handleAssignStudentRoute = (studentId: string, routeId: string | null) => {
    if (!activeSchool) return;
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setTransportAssignments((prev) => {
      const existing = prev.find((a) => a.studentId === studentId);
      if (existing) {
        return prev.map((a) =>
          a.studentId === studentId ? { ...a, routeId, status: 'waiting', updatedAt: timeStr } : a
        );
      }
      return [
        ...prev,
        {
          studentId,
          schoolId: activeSchool.id,
          routeId,
          status: 'waiting',
          updatedAt: timeStr,
        },
      ];
    });
    showToast(
      lang === 'ar' ? 'تم تحديث خط النقل للتلميذ' : 'Ligne de transport mise à jour',
      'info'
    );
  };

  const handleUpdateTransportStatus = (studentId: string, status: TransportStatus) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setTransportAssignments((prev) =>
      prev.map((a) => (a.studentId === studentId ? { ...a, status, updatedAt: timeStr } : a))
    );
    const st = students.find((s) => s.id === studentId);
    const name = st ? (lang === 'ar' ? st.fullNameAr : st.fullNameFr) : '';
    const msg =
      status === 'boarded'
        ? lang === 'ar'
          ? `تم إشعار ولي الأمر: ${name} صعد للحافلة (${timeStr})`
          : `Parent notifié : ${name} est monté dans le bus (${timeStr})`
        : lang === 'ar'
        ? `تم إشعار ولي الأمر: ${name} وصل بأمان (${timeStr})`
        : `Parent notifié : ${name} est bien arrivé (${timeStr})`;
    showToast(msg);
  };

  const handleAddExpense = (exp: Omit<ExpenseRecord, 'id' | 'schoolId'>) => {
    if (!activeSchool) return;
    setExpenses((prev) => [
      { ...exp, id: `exp-${Date.now()}`, schoolId: activeSchool.id },
      ...prev,
    ]);
    showToast(lang === 'ar' ? 'تم تسجيل المصروف وتحديث صافي الربح' : 'Dépense enregistrée');
  };

  const handleDeleteExpense = (id: string) => {
    setExpenses((prev) => prev.filter((e) => e.id !== id));
    showToast(lang === 'ar' ? 'تم حذف المصروف' : 'Dépense supprimée', 'info');
  };

  const handleSubmitPublicPreReg = async (
    req: Omit<PreRegistrationRequest, 'id' | 'schoolId' | 'submittedAt' | 'status'>,
    schoolIdOverride?: string
  ) => {
    const targetSchoolId = schoolIdOverride ?? activeSchool?.id ?? '';
    const isPaidOnline = Boolean(req.paidOnline);
    const feeAmount =
      req.quotedMonthlyFee ??
      classes.find((c) => c.id === req.preferredGroupId)?.monthlyFee ??
      9500;

    setPreRegistrations((prev) => [
      {
        ...req,
        id: `pre-${Date.now()}`,
        schoolId: targetSchoolId,
        submittedAt: TODAY_ISO,
        status: isPaidOnline ? 'approved' : 'pending',
      },
      ...prev,
    ]);

    if (isPaidOnline) {
      const targetSchool = schools.find((s) => s.id === targetSchoolId) ?? activeSchool;
      const targetClassId =
        req.preferredGroupId || classes.find((c) => c.schoolId === targetSchoolId)?.id || '';
      const draftStudent: Omit<Student, 'id'> = {
        schoolId: targetSchoolId,
        schoolIdCode: generateNextStudentId(students),
        fullNameAr: req.childNameAr,
        fullNameFr: req.childNameFr,
        ageYears: req.ageYears,
        classId: targetClassId,
        educationLevelAr: req.educationLevelAr,
        educationLevelFr: req.educationLevelFr,
        tuitionPackageId: req.tuitionPackageId,
        parentNameAr: req.parentNameAr,
        parentNameFr: req.parentNameFr,
        parentPhone: req.parentPhone,
        parentEmail: '',
        monthlyFee: feeAmount,
        paymentStatus: 'paid',
        paidOnline: true,
        paymentRef: req.paymentRef,
        paymentMethodAr:
          req.paymentMethod === 'cib'
            ? 'بطاقة CIB البنكية — إلكتروني'
            : 'البطاقة الذهبية (Edahabia) — إلكتروني',
        paymentMethodFr:
          req.paymentMethod === 'cib'
            ? 'Carte CIB — Paiement en ligne'
            : 'Carte Edahabia — Paiement en ligne',
        lastPaymentDate: TODAY_ISO,
        enrollmentDate: TODAY_ISO,
        attendance: 'present',
        checkInTime: '08:15',
        allergiesAr: req.allergiesAr,
        allergiesFr: req.allergiesAr,
        wilayaAr: targetSchool?.wilayaAr ?? 'الجزائر',
        wilayaFr: targetSchool?.wilayaFr ?? 'Alger',
      };
      const { data: insertedRow, error } = await dbInsertStudent(draftStudent);
      if (error || !insertedRow) {
        reportDbError('addStudent', error ?? 'Insert returned empty row');
        return;
      }
      const newStudentId = String(insertedRow.id);
      const newStudent: Student = {
        ...draftStudent,
        id: newStudentId,
        schoolIdCode: String(insertedRow.student_matricule ?? draftStudent.schoolIdCode),
      };
      setStudents((prev) => [newStudent, ...prev]);
      ensurePrimaryEvalForStudent(newStudent, targetClassId);

      setInvoiceHistory((prev) => ({
        ...prev,
        [newStudentId]: [
          {
            id: `inv-${Date.now()}`,
            studentId: newStudentId,
            invoiceNumber: req.paymentRef ?? `SCL-2026-${Date.now().toString().slice(-4)}`,
            monthLabelAr: 'ديسمبر 2026 — تسجيل جديد',
            monthLabelFr: 'Décembre 2026 — Inscription',
            amount: feeAmount,
            dueDate: TODAY_ISO,
            paidDate: TODAY_ISO,
            status: 'paid',
            paidOnline: true,
            transactionRef: req.paymentRef,
            methodAr: newStudent.paymentMethodAr,
            methodFr: newStudent.paymentMethodFr,
          },
        ],
      }));

      setAdminNotifications((prev) => [
        {
          id: `notif-${Date.now()}`,
          schoolId: targetSchoolId,
          type: 'epayment',
          titleAr: 'تسجيل جديد مدفوع إلكترونياً',
          titleFr: 'Nouvelle inscription payée en ligne',
          titleEn: 'New Online-Paid Registration',
          bodyAr: `تم استلام دفعة إلكترونية جديدة من ولي التلميذ ${req.childNameAr} بقيمة ${formatDZD(feeAmount, 'ar')}.`,
          bodyFr: `Nouveau paiement en ligne reçu du parent de ${req.childNameFr} (${formatDZD(feeAmount, 'fr')}).`,
          bodyEn: `New online payment received from ${req.childNameFr}’s parent (${formatDZD(feeAmount, 'en')}).`,
          amount: feeAmount,
          reference: req.paymentRef,
          createdAt: new Date().toISOString(),
          read: false,
        },
        ...prev,
      ]);

      showToast(
        tr(
          lang,
          `تم تسجيل الطفل ${req.childNameAr} والدفع الإلكتروني وإضافة المبلغ للإيرادات بنجاح!`,
          `${req.childNameFr} inscrit, payé en ligne et synchronisé avec la comptabilité.`,
          `${req.childNameFr} enrolled, paid online, and synced to accounting.`
        )
      );
      return;
    }

    showToast(
      tr(
        lang,
        'تم إرسال طلب التسجيل المسبق إلى قائمة الإدارة',
        'Pré-inscription ajoutée à la file de direction',
        'Registration request added to admin queue'
      )
    );
  };

  const handleApprovePreReg = async (req: PreRegistrationRequest) => {
    const targetClassId =
      req.preferredGroupId || classes.find((c) => c.schoolId === req.schoolId)?.id || '';
    const cls = classes.find((c) => c.id === targetClassId);
    const sch = schools.find((s) => s.id === req.schoolId) ?? activeSchool;
    const draftStudent: Omit<Student, 'id'> = {
      schoolId: req.schoolId,
      schoolIdCode: generateNextStudentId(students),
      fullNameAr: req.childNameAr,
      fullNameFr: req.childNameFr,
      ageYears: req.ageYears,
      classId: targetClassId,
      educationLevelAr: req.educationLevelAr ?? cls?.educationLevelAr,
      educationLevelFr: req.educationLevelFr ?? cls?.educationLevelFr,
      parentNameAr: req.parentNameAr,
      parentNameFr: req.parentNameFr,
      parentPhone: req.parentPhone,
      parentEmail: '',
      monthlyFee: cls?.monthlyFee ?? 10000,
      paymentStatus: 'overdue',
      lastPaymentDate: TODAY_ISO,
      attendance: 'present',
      checkInTime: '08:00',
      enrollmentDate: TODAY_ISO,
      wilayaAr: sch?.wilayaAr ?? 'الجزائر',
      wilayaFr: sch?.wilayaFr ?? 'Alger',
      allergiesAr: req.allergiesAr,
      allergiesFr: req.allergiesAr,
    };
    const { data: insertedRow, error } = await dbInsertStudent(draftStudent);
    if (error || !insertedRow) {
      reportDbError('approvePreReg', error ?? 'Insert returned empty row');
      return;
    }
    const newStudent: Student = {
      ...draftStudent,
      id: String(insertedRow.id),
      schoolIdCode: String(insertedRow.student_matricule ?? draftStudent.schoolIdCode),
    };
    setPreRegistrations((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: 'approved' } : r))
    );
    setStudents((prev) => [newStudent, ...prev]);
    ensurePrimaryEvalForStudent(newStudent, targetClassId);
    showToast(
      lang === 'ar'
        ? `تمت الموافقة وإضافة ${req.childNameAr} إلى قائمة التلاميذ`
        : `${req.childNameFr} a été inscrit avec succès`
    );
  };

  const handleRejectPreReg = (id: string) => {
    setPreRegistrations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'rejected' } : r))
    );
    showToast(lang === 'ar' ? 'تم رفض الطلب' : 'Demande refusée', 'info');
  };

  const handleSubmitAbsence = (
    studentId: string,
    schoolId: string,
    date: string,
    reason: string
  ) => {
    setAbsenceRequests((prev) => [
      {
        id: `abs-${Date.now()}`,
        studentId,
        schoolId,
        date,
        reasonAr: reason,
        reasonFr: reason,
        status: 'pending',
        createdAt: TODAY_ISO,
      },
      ...prev,
    ]);
    showToast(
      lang === 'ar'
        ? 'تم إرسال طلب استئذان الغياب للإدارة'
        : "Demande d'absence envoyée à la direction"
    );
  };

  const handleApproveAbsence = (id: string) => {
    setAbsenceRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'approved' } : r))
    );
    showToast(lang === 'ar' ? 'تمت الموافقة على طلب الغياب' : "Demande d'absence approuvée");
  };

  const handleVerifyPickup = (studentId: string, person: PickupPerson) => {
    if (!activeSchool) return;
    const now = new Date();
    const verifiedAt = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    setPickupLogs((prev) => [
      {
        id: `plog-${Date.now()}`,
        studentId,
        schoolId: activeSchool.id,
        personNameAr: person.nameAr,
        personNameFr: person.nameFr,
        relationAr: person.relationAr,
        relationFr: person.relationFr,
        verifiedAt,
      },
      ...prev,
    ]);
    showToast(
      lang === 'ar'
        ? `تم التحقق وتوثيق استلام التلميذ من طرف ${person.nameAr} (${verifiedAt})`
        : `Sortie vérifiée pour ${person.nameFr} (${verifiedAt})`
    );
  };

  const handleAddHomework = async (item: Omit<HomeworkItem, 'id' | 'schoolId' | 'createdAt'>) => {
    if (!activeSchool) return;
    const newHw: HomeworkItem = {
      ...item,
      id: `hw-${Date.now()}`,
      schoolId: activeSchool.id,
      createdAt: TODAY_ISO,
    };
    const { error } = await dbUpsertHomework(newHw);
    if (error) {
      reportDbError('addHomework', error);
      return;
    }
    setHomework((prev) => [newHw, ...prev]);
    showToast(lang === 'ar' ? 'تم نشر الواجب المنزلي بنجاح' : 'Devoir publié aux parents');
  };

  const handleDeleteHomework = async (id: string) => {
    const { error } = await dbDeleteActivity(id);
    if (error) {
      reportDbError('deleteHomework', error);
      return;
    }
    setHomework((prev) => prev.filter((h) => h.id !== id));
    showToast(lang === 'ar' ? 'تم حذف الواجب' : 'Devoir supprimé', 'info');
  };

  const handleWhatsAppSent = (student: Student) => {
    setRemindedIds((prev) => (prev.includes(student.id) ? prev : [...prev, student.id]));
    const name = lang === 'ar' ? student.fullNameAr : student.fullNameFr;
    showToast(
      lang === 'ar'
        ? `تم إرسال تذكير واتساب آلي إلى ولي أمر ${name}`
        : `Rappel WhatsApp envoyé au parent de ${name}`
    );
  };

  const handleSaveStudent = async (
    data: Omit<Student, 'id' | 'schoolId' | 'attendance' | 'checkInTime' | 'enrollmentDate'>,
    editingId?: string
  ) => {
    const t = TRANSLATIONS[lang].admin.students.modal;
    if (editingId) {
      const existing = students.find((st) => st.id === editingId);
      if (!existing) return;
      const updatedStudent: Student = { ...existing, ...data };
      const { error } = await dbUpdateStudent(editingId, updatedStudent);
      if (error) {
        reportDbError('updateStudent', error);
        return;
      }
      setStudents((prev) =>
        prev.map((st) => (st.id === editingId ? updatedStudent : st))
      );
      ensurePrimaryEvalForStudent(updatedStudent, updatedStudent.classId);
      showToast(t.savedToast);
    } else if (activeSchool) {
      const now = new Date();
      const draftStudent: Omit<Student, 'id'> = {
        ...data,
        schoolId: activeSchool.id,
        schoolIdCode: data.schoolIdCode || generateNextStudentId(students),
        attendance: 'present',
        checkInTime: `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}`,
        enrollmentDate: TODAY_ISO,
      };
      const { data: insertedRow, error } = await dbInsertStudent(draftStudent);
      if (error || !insertedRow) {
        reportDbError('addStudent', error ?? 'Insert returned empty row');
        return;
      }
      const newStudent: Student = {
        ...draftStudent,
        id: String(insertedRow.id),
        schoolIdCode: String(insertedRow.student_matricule ?? draftStudent.schoolIdCode),
      };
      setStudents((prev) => [newStudent, ...prev]);
      ensurePrimaryEvalForStudent(newStudent, newStudent.classId);
      const cls = classes.find((c) => c.id === newStudent.classId);
      const cred = buildParentCredential(newStudent, activeSchool, cls);
      setCredentials((prev) => [cred, ...prev]);
      void dbUpsertProfile(cred).then(({ error: profErr }) => {
        if (profErr) reportDbError('createParentProfile', profErr);
      });
      setActiveCredentialCard(cred);
      showToast(t.addedToast);
    }
  };

  const handleDeleteStudent = async (studentId: string) => {
    const { error } = await dbDeleteStudent(studentId);
    if (error) {
      reportDbError('deleteStudent', error);
      return;
    }
    setStudents((prev) => prev.filter((st) => st.id !== studentId));
    showToast(TRANSLATIONS[lang].admin.students.modal.deletedToast, 'info');
  };

  const handleTogglePayment = async (studentId: string) => {
    const existing = students.find((st) => st.id === studentId);
    if (!existing) return;
    const nextStatus = existing.paymentStatus === 'paid' ? 'overdue' : 'paid';
    const updatedSt: Student = {
      ...existing,
      paymentStatus: nextStatus,
      lastPaymentDate: nextStatus === 'paid' ? TODAY_ISO : existing.lastPaymentDate,
    };
    const { error } = await dbUpdateStudent(studentId, updatedSt);
    if (error) {
      reportDbError('togglePayment', error);
      return;
    }
    if (nextStatus === 'paid') {
      setRemindedIds((ids) => ids.filter((id) => id !== studentId));
    }
    setStudents((prev) =>
      prev.map((st) => (st.id === studentId ? updatedSt : st))
    );
  };

  const handleSendReminder = (student: Student) => {
    setRemindedIds((prev) => (prev.includes(student.id) ? prev : [...prev, student.id]));
    const name = lang === 'ar' ? student.fullNameAr : student.fullNameFr;
    showToast(TRANSLATIONS[lang].admin.quickActions.reminderToast.replace('{name}', name), 'info');
  };

  const handleReceiptOpened = () => {
    showToast(TRANSLATIONS[lang].admin.receipt.readyToast);
  };

  const handleUpdateAttendance = (studentId: string, status: AttendanceStatus) => {
    const now = new Date();
    const timeStr = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;
    const targetSt = students.find((s) => s.id === studentId);
    if (targetSt) {
      void dbUpsertAttendanceLog({
        schoolId: targetSt.schoolId,
        classId: targetSt.classId,
        targetType: 'student',
        targetId: studentId,
        date: TODAY_ISO,
        status,
      }).then(({ error }) => {
        if (error) reportDbError('attendanceLog', error);
      });
    }
    setStudents((prev) =>
      prev.map((st) =>
        st.id === studentId
          ? {
              ...st,
              attendance: status,
              checkInTime:
                status === 'absent'
                  ? '—'
                  : st.checkInTime === '—'
                  ? timeStr
                  : st.checkInTime,
            }
          : st
      )
    );
  };

  const handleMarkAllPresent = (classId: string) => {
    students
      .filter((st) => st.classId === classId)
      .forEach((st) => {
        void dbUpsertAttendanceLog({
          schoolId: st.schoolId,
          classId: st.classId,
          targetType: 'student',
          targetId: st.id,
          date: TODAY_ISO,
          status: 'present',
        }).then(({ error }) => {
          if (error) reportDbError('attendanceLog', error);
        });
      });
    setStudents((prev) =>
      prev.map((st) =>
        st.classId === classId
          ? {
              ...st,
              attendance: 'present',
              checkInTime: st.checkInTime === '—' ? '08:15' : st.checkInTime,
            }
          : st
      )
    );
  };

  const handleSaveAttendance = (className: string) => {
    const msg = TRANSLATIONS[lang].admin.attendance.savedToast;
    showToast(`${msg} (${className})`);
  };

  const handleUpdateStudentDayStatus = (
    studentId: string,
    monthKey: string,
    date: string,
    status: StudentDayStatus
  ) => {
    const st = students.find((s) => s.id === studentId);
    const key = getStudentMonthLogKey(studentId, monthKey);
    setStudentLogs((prev) => {
      const base =
        prev[key] ?? (st ? generateStudentMonthEntries(st, monthKey) : []);
      const updated = base.map((entry) =>
        entry.date === date
          ? {
              ...entry,
              status,
              noteAr:
                status === 'excused'
                  ? 'تم اعتماد التبرير من الإدارة'
                  : status === 'unexcused'
                  ? 'غياب بدون تبرير معتمد'
                  : entry.noteAr,
              noteFr:
                status === 'excused'
                  ? 'Justificatif validé par la direction'
                  : status === 'unexcused'
                  ? 'Absence non justifiée'
                  : entry.noteFr,
            }
          : entry
      );
      return { ...prev, [key]: updated };
    });
    if (st) {
      void dbUpsertAttendanceLog({
        schoolId: st.schoolId,
        classId: st.classId,
        targetType: 'student',
        targetId: studentId,
        date,
        status,
      }).then(({ error }) => {
        if (error) reportDbError('studentDayStatus', error);
      });
    }
    showToast(
      status === 'excused'
        ? lang === 'ar'
          ? 'تم تحويل الغياب إلى مبرر وتحديث التقرير'
          : 'Absence marquée comme justifiée'
        : lang === 'ar'
        ? 'تم تحويل الغياب إلى غير مبرر'
        : 'Absence marquée comme injustifiée',
      'info'
    );
  };

  const handleLogStaffAttendance = (
    staffId: string,
    monthKey: string,
    entry: StaffDayLogEntry
  ) => {
    const member = staff.find((m) => m.id === staffId);
    const key = getStaffMonthLogKey(staffId, monthKey);
    setStaffLogs((prev) => {
      const base =
        prev[key] ?? (member ? generateStaffMonthEntries(member, monthKey) : []);
      const exists = base.some((e) => e.date === entry.date);
      const next = exists
        ? base.map((e) => (e.date === entry.date ? entry : e))
        : [...base, entry].sort((a, b) => a.date.localeCompare(b.date));
      return { ...prev, [key]: next };
    });
    if (member) {
      void dbUpsertAttendanceLog({
        schoolId: member.schoolId,
        classId: member.assignedGroupId !== 'all' ? member.assignedGroupId : null,
        targetType: 'staff',
        targetId: staffId,
        date: entry.date,
        status: entry.status,
        note: entry.noteAr ?? entry.noteFr,
      }).then(({ error }) => {
        if (error) reportDbError('staffAttendance', error);
      });
    }
    const mName = member
      ? lang === 'ar'
        ? member.fullNameAr
        : member.fullNameFr
      : '';
    showToast(
      lang === 'ar'
        ? `تم تسجيل حضور ${mName} ليوم ${entry.date} وتحديث المصفوفة`
        : `Pointage enregistré pour ${mName} (${entry.date})`
    );
  };

  const handleArchiveMonth = (academicYear: string, monthKey: string) => {
    if (!activeSchool) return;
    setArchivedMonths((prev) => {
      if (
        prev.some(
          (m) => m.schoolId === activeSchool.id && m.monthKey === monthKey
        )
      ) {
        return prev;
      }
      const nextRec: ArchivedMonthRecord = {
        id: `arch-${activeSchool.id}-${monthKey}`,
        schoolId: activeSchool.id,
        academicYear,
        monthKey,
        closedAt: TODAY_ISO,
        closedByAr: activeSchool.directorAr,
        closedByFr: activeSchool.directorFr,
        noteAr: 'تمت المصادقة والأرشفة الشهرية',
        noteFr: 'Validé et archivé mensuellement',
      };
      return [nextRec, ...prev];
    });
    showToast(
      lang === 'ar'
        ? `تم إغلاق وأرشفة شهر ${monthKey} في الأرشيف الدائم بنجاح`
        : `Mois ${monthKey} clôturé et archivé avec succès`
    );
  };

  const handleToggleSalaryStatus = (staffId: string) => {
    const member = staff.find((m) => m.id === staffId);
    setStaff((prev) =>
      prev.map((m) => {
        if (m.id !== staffId) return m;
        const nextStatus = m.salaryStatus === 'paid' ? 'pending' : 'paid';
        return {
          ...m,
          salaryStatus: nextStatus,
          lastPaidDate: nextStatus === 'paid' ? TODAY_ISO : m.lastPaidDate,
        };
      })
    );
    if (member) {
      const name = lang === 'ar' ? member.fullNameAr : member.fullNameFr;
      showToast(TRANSLATIONS[lang].admin.staff.payrollToast.replace('{name}', name));
    }
  };

  /**
   * Automatically detects primary level (1AP–5AP), provisions official subjects + CA domains
   * via getCurriculumForLevel(), and syncs educator class assignment in real time.
   */
  const handleSaveClass = async (
    data: Omit<ClassGroup, 'id' | 'schoolId'>,
    editingId?: string
  ) => {
    if (!activeSchool) return;
    const detectedPrimary = detectPrimaryLevelFromClass(data);
    const enrichedData: Omit<ClassGroup, 'id' | 'schoolId'> = {
      ...data,
      primaryLevel: detectedPrimary ?? undefined,
      hasTamazight:
        detectedPrimary === '4ap' || detectedPrimary === '5ap'
          ? Boolean(data.hasTamazight)
          : undefined,
    };

    const syncTeacherAssignment = (classId: string, teacherAr: string, teacherFr: string) => {
      if (!teacherAr && !teacherFr) return;
      staff.forEach((m) => {
        const isMatch =
          (teacherAr && (m.fullNameAr === teacherAr || teacherAr.includes(m.fullNameAr))) ||
          (teacherFr && (m.fullNameFr === teacherFr || teacherFr.includes(m.fullNameFr)));
        if (!isMatch) return;
        const existingIds =
          m.assignedGroupIds && m.assignedGroupIds.length > 0
            ? m.assignedGroupIds
            : m.assignedGroupId && m.assignedGroupId !== 'all'
            ? [m.assignedGroupId]
            : [];
        if (existingIds.includes(classId)) return;
        const nextIds = [...existingIds, classId];
        const updatedStaff: StaffMember = {
          ...m,
          assignedGroupIds: nextIds,
          assignedGroupId: nextIds[0] ?? 'all',
        };
        void dbUpdateStaff(m.id, updatedStaff).then(({ error: stErr }) => {
          if (stErr) reportDbError('assignTeacher', stErr);
        });
        setStaff((prev) => prev.map((x) => (x.id === m.id ? updatedStaff : x)));
      });
    };

    if (editingId) {
      const updatedClass: ClassGroup = {
        ...enrichedData,
        id: editingId,
        schoolId: activeSchool.id,
      };
      const { error } = await dbUpdateClass(editingId, {
        ...enrichedData,
        schoolId: activeSchool.id,
      });
      if (error) {
        reportDbError('updateClass', error);
        return;
      }
      setClasses((prev) =>
        prev.map((cls) => (cls.id === editingId ? { ...cls, ...enrichedData } : cls))
      );
      syncTeacherAssignment(editingId, enrichedData.teacherAr, enrichedData.teacherFr);

      if (detectedPrimary) {
        const autoSubjects = buildCurriculumSubjectsForClass(updatedClass);
        setCurriculumSubjects((prev) => {
          const others = prev.filter((s) => s.classId !== editingId);
          return [...others, ...autoSubjects];
        });
        showToast(
          tr(
            lang,
            `تم تحديث الفوج ومزامنة ${autoSubjects.length} مادة وميادينها تلقائياً (${PRIMARY_LEVEL_META[detectedPrimary].shortAr}).`,
            `Classe mise à jour et ${autoSubjects.length} matière(s) synchronisée(s) (${PRIMARY_LEVEL_META[detectedPrimary].shortFr}).`,
            `Class updated and ${autoSubjects.length} official subjects synced (${PRIMARY_LEVEL_META[detectedPrimary].shortFr}).`
          )
        );
      } else {
        showToast(
          tr(
            lang,
            'تم تحديث بيانات الفوج بنجاح',
            'Groupe mis à jour avec succès',
            'Class updated successfully'
          )
        );
      }
    } else {
      const draftClass: Omit<ClassGroup, 'id'> = {
        ...enrichedData,
        schoolId: activeSchool.id,
        archived: false,
      };
      const { data: insertedRow, error } = await dbInsertClass(draftClass);
      if (error || !insertedRow) {
        reportDbError('addClass', error ?? 'Insert returned empty row');
        return;
      }
      const newClassId = String(insertedRow.id);
      const newClass: ClassGroup = {
        ...draftClass,
        id: newClassId,
      };
      setClasses((prev) => [newClass, ...prev]);
      syncTeacherAssignment(newClassId, enrichedData.teacherAr, enrichedData.teacherFr);

      if (detectedPrimary) {
        const autoSubjects = buildCurriculumSubjectsForClass(newClass);
        setCurriculumSubjects((prev) => [...prev, ...autoSubjects]);
        showToast(
          tr(
            lang,
            `تم إنشاء الفوج وإرفاق ${autoSubjects.length} مادة رسمية وميادين التقويم تلقائياً (${PRIMARY_LEVEL_META[detectedPrimary].shortAr})!`,
            `Classe créée avec ${autoSubjects.length} matières et domaines officiels attachés automatiquement (${PRIMARY_LEVEL_META[detectedPrimary].shortFr}) !`,
            `Class created with ${autoSubjects.length} official subjects & CA domains auto-provisioned (${PRIMARY_LEVEL_META[detectedPrimary].shortFr})!`
          )
        );
      } else {
        showToast(
          tr(
            lang,
            'تم إنشاء الفوج الجديد بنجاح',
            'Nouveau groupe créé avec succès',
            'New class created successfully'
          )
        );
      }
    }
  };

  const handleToggleArchiveClass = async (classId: string) => {
    const target = classes.find((c) => c.id === classId);
    const willArchive = !target?.archived;
    if (target) {
      const { id: _omitted, ...rest } = target;
      void _omitted;
      const { error } = await dbUpdateClass(classId, rest, { isArchived: willArchive });
      if (error) {
        reportDbError('archiveClass', error);
        return;
      }
    }
    setClasses((prev) =>
      prev.map((cls) => (cls.id === classId ? { ...cls, archived: willArchive } : cls))
    );
    showToast(
      willArchive
        ? lang === 'ar'
          ? 'تمت أرشفة الفوج مع الحفاظ على بياناته'
          : 'Groupe archivé en toute sécurité'
        : lang === 'ar'
        ? 'تمت استعادة الفوج إلى القائمة النشطة'
        : 'Groupe restauré dans la liste active',
      'info'
    );
  };

  const handleDeleteClass = async (classId: string) => {
    const { error } = await dbDeleteClass(classId);
    if (error) {
      reportDbError('deleteClass', error);
      return;
    }
    setClasses((prev) => prev.filter((cls) => cls.id !== classId));
    setCurriculumSubjects((prev) => prev.filter((s) => s.classId !== classId));
    setStaff((prev) =>
      prev.map((m) => {
        const nextIds = (
          m.assignedGroupIds ?? (m.assignedGroupId !== 'all' ? [m.assignedGroupId] : [])
        ).filter((id) => id !== classId);
        return {
          ...m,
          assignedGroupIds: nextIds,
          assignedGroupId: nextIds[0] ?? 'all',
        };
      })
    );
    showToast(lang === 'ar' ? 'تم حذف الفوج الفارغ نهائياً' : 'Groupe supprimé', 'info');
  };

  const handleExecuteTransfer = (
    payload: Omit<TransferRecord, 'id' | 'certificateNumber'>,
    generateCertificate: boolean
  ): TransferRecord => {
    const id = `tr-${Date.now()}`;
    const certNum = generateCertificate
      ? `TR-${activeSchool?.code ?? 'SC'}-26-${String(Date.now()).slice(-4)}`
      : undefined;
    const record: TransferRecord = {
      ...payload,
      id,
      certificateNumber: certNum,
    };
    setTransfers((prev) => [record, ...prev]);

    const movingStudent = students.find((s) => s.id === payload.studentId);

    if (payload.type === 'intra' && payload.toClassId) {
      const targetClass = classes.find((c) => c.id === payload.toClassId);
      setStudents((prev) =>
        prev.map((st) =>
          st.id === payload.studentId
            ? {
                ...st,
                classId: payload.toClassId!,
                educationLevelAr: targetClass?.educationLevelAr ?? st.educationLevelAr,
                educationLevelFr: targetClass?.educationLevelFr ?? st.educationLevelFr,
              }
            : st
        )
      );
      if (movingStudent) {
        const updatedMoved: Student = {
          ...movingStudent,
          classId: payload.toClassId,
          educationLevelAr: targetClass?.educationLevelAr ?? movingStudent.educationLevelAr,
          educationLevelFr: targetClass?.educationLevelFr ?? movingStudent.educationLevelFr,
        };
        ensurePrimaryEvalForStudent(updatedMoved, payload.toClassId);
        void dbUpdateStudent(updatedMoved.id, updatedMoved, { transferHistory: [record] }).then(({ error }) => {
          if (error) reportDbError('transferStudent', error);
        });
      }
      showToast(
        lang === 'ar'
          ? 'تم تحويل التلميذ إلى الفوج الجديد ومزامنة جميع البوابات'
          : 'Élève transféré et synchronisé sur tous les portails'
      );
    } else if (payload.type === 'inter' && payload.toSchoolId && payload.toClassId) {
      const targetSchool = schools.find((s) => s.id === payload.toSchoolId);
      const targetClass = classes.find((c) => c.id === payload.toClassId);
      setStudents((prev) =>
        prev.map((st) =>
          st.id === payload.studentId
            ? {
                ...st,
                schoolId: payload.toSchoolId!,
                classId: payload.toClassId!,
                educationLevelAr: targetClass?.educationLevelAr ?? st.educationLevelAr,
                educationLevelFr: targetClass?.educationLevelFr ?? st.educationLevelFr,
                wilayaAr: targetSchool?.wilayaAr ?? st.wilayaAr,
                wilayaFr: targetSchool?.wilayaFr ?? st.wilayaFr,
              }
            : st
        )
      );
      if (movingStudent) {
        const updatedMoved: Student = {
          ...movingStudent,
          schoolId: payload.toSchoolId,
          classId: payload.toClassId,
          educationLevelAr: targetClass?.educationLevelAr ?? movingStudent.educationLevelAr,
          educationLevelFr: targetClass?.educationLevelFr ?? movingStudent.educationLevelFr,
          wilayaAr: targetSchool?.wilayaAr ?? movingStudent.wilayaAr,
          wilayaFr: targetSchool?.wilayaFr ?? movingStudent.wilayaFr,
        };
        ensurePrimaryEvalForStudent(updatedMoved, payload.toClassId);
        void dbUpdateStudent(updatedMoved.id, updatedMoved, { transferHistory: [record] }).then(({ error }) => {
          if (error) reportDbError('transferStudent', error);
        });
      }
      showToast(
        lang === 'ar'
          ? `تم تحويل التلميذ إلى ${payload.toSchoolNameAr} وإصدار الشهادة`
          : `Élève transféré vers ${payload.toSchoolNameFr}`
      );
    } else {
      showToast(
        lang === 'ar'
          ? 'تم تسجيل التحويل الخارجي وإعداد شهادة التحويل للطباعة'
          : 'Transfert externe enregistré — certificat prêt'
      );
    }

    return record;
  };

  const handleAddStaff = async (member: Omit<StaffMember, 'id' | 'schoolId' | 'lastPaidDate'>) => {
    if (!activeSchool) return;
    const groupIds =
      member.assignedGroupIds && member.assignedGroupIds.length > 0
        ? member.assignedGroupIds
        : member.assignedGroupId && member.assignedGroupId !== 'all'
        ? [member.assignedGroupId]
        : [];
    const draftMember: Omit<StaffMember, 'id'> = {
      ...member,
      schoolId: activeSchool.id,
      employeeIdCode: member.employeeIdCode || generateNextStaffId(staff),
      lastPaidDate: TODAY_ISO,
      assignedGroupIds: groupIds,
      assignedGroupId: groupIds[0] ?? 'all',
    };
    const { data: insertedRow, error } = await dbInsertStaff(draftMember);
    if (error || !insertedRow) {
      reportDbError('addStaff', error ?? 'Insert returned empty row');
      return;
    }
    const newMember: StaffMember = {
      ...draftMember,
      id: String(insertedRow.id),
      employeeIdCode: String(insertedRow.employee_matricule ?? draftMember.employeeIdCode),
    };
    setStaff((prev) => [newMember, ...prev]);
    if (groupIds.length > 0) {
      setClasses((prev) =>
        prev.map((cls) =>
          groupIds.includes(cls.id)
            ? { ...cls, teacherAr: member.fullNameAr, teacherFr: member.fullNameFr }
            : cls
        )
      );
    }
    const assignedCls = classes.find((c) => c.id === newMember.assignedGroupId);
    const cred = buildStaffCredential(newMember, activeSchool, assignedCls);
    setCredentials((prev) => [cred, ...prev]);
    void dbUpsertProfile(cred).then(({ error: profErr }) => {
      if (profErr) reportDbError('createStaffProfile', profErr);
    });
    setActiveCredentialCard(cred);
    showToast(TRANSLATIONS[lang].admin.staff.addedToast);
  };

  const handleUpdateStaff = async (
    staffId: string,
    updates: Partial<Omit<StaffMember, 'id' | 'schoolId' | 'employeeIdCode'>>
  ) => {
    const existing = staff.find((m) => m.id === staffId);
    if (!existing) return;
    const nextGroupIds =
      updates.assignedGroupIds !== undefined
        ? updates.assignedGroupIds
        : existing.assignedGroupIds ??
          (existing.assignedGroupId !== 'all' ? [existing.assignedGroupId] : []);
    const nextNameAr = updates.fullNameAr ?? existing.fullNameAr;
    const nextNameFr = updates.fullNameFr ?? existing.fullNameFr;

    const updatedStaffMember: StaffMember = {
      ...existing,
      ...updates,
      employeeIdCode: existing.employeeIdCode,
      assignedGroupIds: nextGroupIds,
      assignedGroupId: nextGroupIds[0] ?? 'all',
    };
    const { error } = await dbUpdateStaff(staffId, updatedStaffMember);
    if (error) {
      reportDbError('updateStaff', error);
      return;
    }
    setStaff((prev) =>
      prev.map((m) => (m.id === staffId ? updatedStaffMember : m))
    );

    if (nextGroupIds.length > 0) {
      setClasses((prev) =>
        prev.map((cls) =>
          nextGroupIds.includes(cls.id)
            ? { ...cls, teacherAr: nextNameAr, teacherFr: nextNameFr }
            : cls
        )
      );
    }

    showToast(
      lang === 'ar'
        ? `تم تحديث بيانات ${nextNameAr} بنجاح`
        : `Profil de ${nextNameFr} mis à jour`
    );
  };

  const handleDeleteStaff = (staffId: string, reassignToStaffId?: string) => {
    const target = staff.find((m) => m.id === staffId);
    if (!target) return;
    const targetGroupIds =
      target.assignedGroupIds && target.assignedGroupIds.length > 0
        ? target.assignedGroupIds
        : target.assignedGroupId && target.assignedGroupId !== 'all'
        ? [target.assignedGroupId]
        : [];
    const replacement = reassignToStaffId
      ? staff.find((m) => m.id === reassignToStaffId)
      : undefined;

    if (targetGroupIds.length > 0) {
      if (replacement) {
        const repExisting =
          replacement.assignedGroupIds && replacement.assignedGroupIds.length > 0
            ? replacement.assignedGroupIds
            : replacement.assignedGroupId && replacement.assignedGroupId !== 'all'
            ? [replacement.assignedGroupId]
            : [];
        const merged = Array.from(new Set([...repExisting, ...targetGroupIds]));
        setStaff((prev) =>
          prev
            .filter((m) => m.id !== staffId)
            .map((m) => {
              if (m.id === replacement.id) {
                return {
                  ...m,
                  assignedGroupIds: merged,
                  assignedGroupId: merged[0] ?? 'all',
                };
              }
              return m.substituteStaffId === staffId
                ? { ...m, substituteStaffId: undefined }
                : m;
            })
        );
        setClasses((prev) =>
          prev.map((cls) =>
            targetGroupIds.includes(cls.id)
              ? {
                  ...cls,
                  teacherAr: replacement.fullNameAr,
                  teacherFr: replacement.fullNameFr,
                }
              : cls
          )
        );
      } else {
        setStaff((prev) =>
          prev
            .filter((m) => m.id !== staffId)
            .map((m) =>
              m.substituteStaffId === staffId
                ? { ...m, substituteStaffId: undefined }
                : m
            )
        );
        setClasses((prev) =>
          prev.map((cls) =>
            targetGroupIds.includes(cls.id) &&
            (cls.teacherAr === target.fullNameAr || cls.teacherFr === target.fullNameFr)
              ? { ...cls, teacherAr: 'غير مسند', teacherFr: 'Non assigné' }
              : cls
          )
        );
      }
    } else {
      setStaff((prev) =>
        prev
          .filter((m) => m.id !== staffId)
          .map((m) =>
            m.substituteStaffId === staffId
              ? { ...m, substituteStaffId: undefined }
              : m
          )
      );
    }

    void dbDeleteStaff(staffId).then(({ error }) => {
      if (error) reportDbError('deleteStaff', error);
    });
    if (targetGroupIds.length > 0 && replacement) {
      const repExisting =
        replacement.assignedGroupIds && replacement.assignedGroupIds.length > 0
          ? replacement.assignedGroupIds
          : replacement.assignedGroupId && replacement.assignedGroupId !== 'all'
          ? [replacement.assignedGroupId]
          : [];
      const merged = Array.from(new Set([...repExisting, ...targetGroupIds]));
      void dbUpdateStaff(replacement.id, {
        ...replacement,
        assignedGroupIds: merged,
        assignedGroupId: merged[0] ?? 'all',
      }).then(({ error }) => {
        if (error) reportDbError('reassignStaff', error);
      });
    }
    showToast(
      lang === 'ar'
        ? replacement
          ? `تم حذف ${target.fullNameAr} وإعادة إسناد الأفواج إلى ${replacement.fullNameAr}`
          : `تم حذف الموظف ${target.fullNameAr} من قائمة المؤسسة`
        : replacement
        ? `${target.fullNameFr} supprimé(e) — groupes réaffectés à ${replacement.fullNameFr}`
        : `${target.fullNameFr} supprimé(e) de l'annuaire`,
      'info'
    );
  };

  const handleExecuteStaffTransfer = (payload: StaffTransferPayload): StaffTransferRecord => {
    const member = staff.find((m) => m.id === payload.staffId);
    const oldGroupIds = member
      ? member.assignedGroupIds && member.assignedGroupIds.length > 0
        ? member.assignedGroupIds
        : member.assignedGroupId && member.assignedGroupId !== 'all'
        ? [member.assignedGroupId]
        : []
      : [];
    const oldGroupNamesAr = oldGroupIds
      .map((gid) => classes.find((c) => c.id === gid)?.nameAr ?? gid)
      .join('، ');
    const oldGroupNamesFr = oldGroupIds
      .map((gid) => classes.find((c) => c.id === gid)?.nameFr ?? gid)
      .join(', ');

    const newGroupIds = payload.newGroupIds ?? [];
    const newGroupNamesAr = newGroupIds
      .map((gid) => classes.find((c) => c.id === gid)?.nameAr ?? gid)
      .join('، ');
    const newGroupNamesFr = newGroupIds
      .map((gid) => classes.find((c) => c.id === gid)?.nameFr ?? gid)
      .join(', ');

    const destSchool =
      payload.type === 'inter' && payload.toSchoolId
        ? schools.find((s) => s.id === payload.toSchoolId)
        : undefined;

    const decisionSeq = String(staffTransfers.length + 31).padStart(4, '0');
    const record: StaffTransferRecord = {
      id: `str-${Date.now()}`,
      staffId: payload.staffId,
      employeeIdCode: member ? getStaffOfficialId(member) : 'EMP-2026-000',
      staffNameAr: member?.fullNameAr ?? '',
      staffNameFr: member?.fullNameFr ?? '',
      type: payload.type,
      date: payload.date,
      fromSchoolId: activeSchool?.id ?? '',
      fromSchoolNameAr: activeSchool?.nameAr ?? '',
      fromSchoolNameFr: activeSchool?.nameFr ?? '',
      fromRoleAr: member?.roleAr ?? '',
      fromRoleFr: member?.roleFr ?? '',
      fromGroupNamesAr: oldGroupNamesAr,
      fromGroupNamesFr: oldGroupNamesFr,
      toSchoolId:
        payload.type === 'intra'
          ? activeSchool?.id
          : payload.isExternal
          ? undefined
          : destSchool?.id,
      toSchoolNameAr:
        payload.type === 'intra'
          ? activeSchool?.nameAr ?? ''
          : payload.isExternal
          ? payload.externalSchoolNameAr ?? 'مؤسسة خارجية'
          : destSchool?.nameAr ?? 'مؤسسة أخرى',
      toSchoolNameFr:
        payload.type === 'intra'
          ? activeSchool?.nameFr ?? ''
          : payload.isExternal
          ? payload.externalSchoolNameFr ?? 'Établissement externe'
          : destSchool?.nameFr ?? 'Autre établissement',
      toRoleAr: payload.type === 'intra' ? payload.newRoleAr ?? member?.roleAr : member?.roleAr,
      toRoleFr: payload.type === 'intra' ? payload.newRoleFr ?? member?.roleFr : member?.roleFr,
      toGroupNamesAr: payload.type === 'intra' ? newGroupNamesAr : '',
      toGroupNamesFr: payload.type === 'intra' ? newGroupNamesFr : '',
      isExternal: payload.isExternal,
      reasonAr: payload.reasonAr,
      reasonFr: payload.reasonFr,
      decisionNumber: `DT-${activeSchool?.code ?? 'SC'}-26-${decisionSeq}`,
    };

    setStaffTransfers((prev) => [record, ...prev]);

    if (member) {
      if (payload.type === 'intra') {
        const movedStaff: StaffMember = {
          ...member,
          roleKey: payload.newRoleKey ?? member.roleKey,
          roleAr: payload.newRoleAr ?? member.roleAr,
          roleFr: payload.newRoleFr ?? member.roleFr,
          assignedGroupIds: newGroupIds,
          assignedGroupId: newGroupIds[0] ?? 'all',
        };
        setStaff((prev) => prev.map((m) => (m.id === member.id ? movedStaff : m)));
        void dbUpdateStaff(movedStaff.id, movedStaff).then(({ error }) => {
          if (error) reportDbError('transferStaff', error);
        });
        void dbAppendStaffTransfer(member.id, record).then(({ error }) => {
          if (error) reportDbError('transferStaff', error);
        });
        if (newGroupIds.length > 0) {
          setClasses((prev) =>
            prev.map((cls) =>
              newGroupIds.includes(cls.id)
                ? { ...cls, teacherAr: member.fullNameAr, teacherFr: member.fullNameFr }
                : cls
            )
          );
        }
        showToast(
          lang === 'ar'
            ? `تم تنفيذ التحويل الداخلي للموظف ${member.fullNameAr} وحفظه في السجل`
            : `Transfert interne effectué pour ${member.fullNameFr}`
        );
      } else if (!payload.isExternal && destSchool) {
        const movedStaff: StaffMember = {
          ...member,
          schoolId: destSchool.id,
          assignedGroupIds: [],
          assignedGroupId: 'all',
          substituteStaffId: undefined,
        };
        setStaff((prev) =>
          prev.map((m) =>
            m.id === member.id
              ? movedStaff
              : m.substituteStaffId === member.id
              ? { ...m, substituteStaffId: undefined }
              : m
          )
        );
        void dbUpdateStaff(movedStaff.id, movedStaff).then(({ error }) => {
          if (error) reportDbError('transferStaff', error);
        });
        void dbAppendStaffTransfer(member.id, record).then(({ error }) => {
          if (error) reportDbError('transferStaff', error);
        });
        if (oldGroupIds.length > 0) {
          setClasses((prev) =>
            prev.map((cls) =>
              oldGroupIds.includes(cls.id)
                ? { ...cls, teacherAr: 'غير مسند', teacherFr: 'Non assigné' }
                : cls
            )
          );
        }
        showToast(
          lang === 'ar'
            ? `تم تحويل ${member.fullNameAr} إلى ${destSchool.nameAr} — المقرر جاهز للطباعة`
            : `${member.fullNameFr} transféré(e) vers ${destSchool.nameFr} — décision prête`
        );
      } else {
        setStaff((prev) =>
          prev
            .filter((m) => m.id !== member.id)
            .map((m) =>
              m.substituteStaffId === member.id ? { ...m, substituteStaffId: undefined } : m
            )
        );
        if (oldGroupIds.length > 0) {
          setClasses((prev) =>
            prev.map((cls) =>
              oldGroupIds.includes(cls.id)
                ? { ...cls, teacherAr: 'غير مسند', teacherFr: 'Non assigné' }
                : cls
            )
          );
        }
        showToast(
          lang === 'ar'
            ? `تم تسجيل التحويل الخارجي للموظف ${member.fullNameAr} وإصدار مقرر A4`
            : `Transfert externe archivé pour ${member.fullNameFr} — décision A4 prête`
        );
      }
    }

    return record;
  };

  const handleAssignStaffGroups = async (staffId: string, groupIds: string[]) => {
    const targetMember = staff.find((m) => m.id === staffId);
    if (targetMember) {
      const updatedMember: StaffMember = {
        ...targetMember,
        assignedGroupIds: groupIds,
        assignedGroupId: groupIds[0] ?? 'all',
      };
      const { error } = await dbUpdateStaff(staffId, updatedMember);
      if (error) {
        reportDbError('assignGroups', error);
        return;
      }
      setStaff((prev) =>
        prev.map((m) => (m.id === staffId ? updatedMember : m))
      );
      if (groupIds.length > 0) {
        setClasses((prev) =>
          prev.map((cls) =>
            groupIds.includes(cls.id)
              ? {
                  ...cls,
                  teacherAr: targetMember.fullNameAr,
                  teacherFr: targetMember.fullNameFr,
                }
              : cls
          )
        );
      }
    }
    showToast(
      lang === 'ar'
        ? 'تم تحديث إسناد الأفواج ومزامنة فضاء المربيات'
        : 'Groupes assignés et synchronisés avec les éducatrices'
    );
  };

  const handleUpdateHrStatus = async (
    staffId: string,
    status: StaffAttendanceStatus,
    substituteStaffId?: string
  ) => {
    const existing = staff.find((m) => m.id === staffId);
    if (existing) {
      const updatedMember: StaffMember = {
        ...existing,
        hrStatus: status,
        substituteStaffId: status === 'active' ? undefined : substituteStaffId,
      };
      const { error } = await dbUpdateStaff(staffId, updatedMember);
      if (error) {
        reportDbError('updateHrStatus', error);
        return;
      }
      setStaff((prev) =>
        prev.map((m) => (m.id === staffId ? updatedMember : m))
      );
    }
    const label =
      status === 'active'
        ? lang === 'ar'
          ? 'نشط / حاضر'
          : 'Actif'
        : status === 'leave'
        ? lang === 'ar'
          ? 'في عطلة مع تفعيل التغطية البديلة'
          : 'En congé avec suppléance'
        : lang === 'ar'
        ? 'غائب مع تفعيل التغطية البديلة'
        : 'Absent avec suppléance';
    showToast(
      lang === 'ar' ? `تم تحديث وضعية الموظف: ${label}` : `Statut RH mis à jour : ${label}`,
      status === 'active' ? 'success' : 'info'
    );
  };

  const handleAddAnnouncement = async (ann: Omit<Announcement, 'id' | 'schoolId' | 'date'>) => {
    if (!activeSchool) return;
    const newAnn: Announcement = {
      ...ann,
      schoolId: activeSchool.id,
      id: `ann-${Date.now()}`,
      date: TODAY_ISO,
    };
    const { error } = await dbUpsertAnnouncement(newAnn);
    if (error) {
      reportDbError('addAnnouncement', error);
      return;
    }
    setAnnouncements((prev) => [newAnn, ...prev]);
    showToast(TRANSLATIONS[lang].admin.announcements.publishedToast);
  };

  const handleDeleteAnnouncement = async (id: string) => {
    const { error } = await dbDeleteActivity(id);
    if (error) {
      reportDbError('deleteAnnouncement', error);
      return;
    }
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    showToast(TRANSLATIONS[lang].admin.announcements.deletedToast, 'info');
  };

  const handleSaveSubject = (
    data: Omit<CurriculumSubject, 'id' | 'schoolId' | 'order'>,
    editingId?: string
  ) => {
    if (!activeSchool) return;
    if (editingId) {
      setCurriculumSubjects((prev) =>
        prev.map((s) => (s.id === editingId ? { ...s, ...data } : s))
      );
      showToast(
        lang === 'ar'
          ? 'تم تحديث المادة والمعامل بنجاح'
          : 'Matière et coefficient mis à jour'
      );
    } else {
      const sameClass = curriculumSubjects.filter((s) => s.classId === data.classId);
      const nextOrder = sameClass.reduce((max, s) => Math.max(max, s.order), 0) + 1;
      setCurriculumSubjects((prev) => [
        ...prev,
        {
          ...data,
          id: `subj-${Date.now()}`,
          schoolId: activeSchool.id,
          order: nextOrder,
        },
      ]);
      showToast(
        lang === 'ar'
          ? 'تمت إضافة المادة إلى برنامج الفوج'
          : 'Matière ajoutée au programme'
      );
    }
  };

  const handleReorderSubject = (subjectId: string, direction: 'up' | 'down') => {
    setCurriculumSubjects((prev) => {
      const target = prev.find((s) => s.id === subjectId);
      if (!target) return prev;
      const sameClass = prev
        .filter((s) => s.classId === target.classId)
        .sort((a, b) => a.order - b.order);
      const idx = sameClass.findIndex((s) => s.id === subjectId);
      const swapIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (swapIdx < 0 || swapIdx >= sameClass.length) return prev;
      const neighbor = sameClass[swapIdx];
      return prev.map((s) => {
        if (s.id === target.id) return { ...s, order: neighbor.order };
        if (s.id === neighbor.id) return { ...s, order: target.order };
        return s;
      });
    });
  };

  const handleDeleteSubject = (subjectId: string) => {
    setCurriculumSubjects((prev) => prev.filter((s) => s.id !== subjectId));
    setExemptions((prev) => prev.filter((e) => e.subjectId !== subjectId));
    showToast(lang === 'ar' ? 'تم حذف المادة من الفوج' : 'Matière supprimée', 'info');
  };

  const handleAddExemption = (
    studentId: string,
    subjectId: string,
    reasonAr: string,
    reasonFr: string
  ) => {
    setExemptions((prev) => {
      const exists = prev.find((e) => e.studentId === studentId && e.subjectId === subjectId);
      if (exists) {
        return prev.map((e) =>
          e.id === exists.id ? { ...e, reasonAr, reasonFr } : e
        );
      }
      return [
        {
          id: `ex-${Date.now()}`,
          studentId,
          subjectId,
          reasonAr,
          reasonFr,
        },
        ...prev,
      ];
    });
    showToast(
      lang === 'ar'
        ? 'تم تسجيل الإعفاء واستثناء المادة من المعدل'
        : 'Dispense enregistrée et exclue de la moyenne'
    );
  };

  const handleRemoveExemption = (exemptionId: string) => {
    setExemptions((prev) => prev.filter((e) => e.id !== exemptionId));
    showToast(
      lang === 'ar' ? 'تم إلغاء الإعفاء وإعادة احتساب المعدل' : 'Dispense retirée',
      'info'
    );
  };

  const handleUpdateGradeEntry = (
    studentId: string,
    subjectId: string,
    patch: Partial<GradeEntry>
  ) => {
    setTermGradebook((prev) => {
      const termData = prev[activeTerm] ?? {};
      const nextStudentEntries = {
        ...(termData[studentId] ?? {}),
        [subjectId]: {
          ...(termData[studentId]?.[subjectId] ?? {}),
          ...patch,
        },
      };
      const st = students.find((s) => s.id === studentId);
      if (st?.classId) {
        const timerKey = `g:${studentId}:${activeTerm}`;
        if (gradeSyncTimersRef.current[timerKey]) {
          window.clearTimeout(gradeSyncTimersRef.current[timerKey]);
        }
        gradeSyncTimersRef.current[timerKey] = window.setTimeout(() => {
          void dbUpsertGeneralGradeEntry({
            schoolId: st.schoolId,
            studentId,
            classId: st.classId,
            term: activeTerm,
            entries: nextStudentEntries,
            published: Boolean(publishedStudentReports[activeTerm]?.[studentId]),
          }).then(({ error }) => {
            if (error) reportDbError('saveGrade', error);
          });
        }, 350);
      }
      return {
        ...prev,
        [activeTerm]: {
          ...termData,
          [studentId]: nextStudentEntries,
        },
      };
    });
    if (activeTerm === 't1') {
      setGradebook((prev) => ({
        ...prev,
        [studentId]: {
          ...(prev[studentId] ?? {}),
          [subjectId]: {
            ...(prev[studentId]?.[subjectId] ?? {}),
            ...patch,
          },
        },
      }));
    }
  };

  const handleUpdateGradeLock = async (next: GradeLockConfig) => {
    if (activeSchool?.id) {
      const { error } = await dbUpdateGradeLock(activeSchool.id, next);
      if (error) {
        reportDbError('gradeLock', error);
        return;
      }
    }
    setGradeLockConfig(next);
    showToast(
      next.locked
        ? lang === 'ar'
          ? 'تم غلق فترة حجز النقاط لدى المربيات والأساتذة'
          : 'Saisie des notes verrouillée pour le personnel'
        : lang === 'ar'
        ? `تم فتح حجز النقاط حتى ${next.deadlineDate}`
        : `Saisie des notes ouverte jusqu’au ${next.deadlineDate}`,
      next.locked ? 'info' : 'success'
    );
  };

  const handleCreateDocRequest = async (payload: {
    docType: DocumentRequestType;
    staffId?: string;
    studentId?: string;
    note?: string;
  }) => {
    const isParent = payload.docType === 'school_certificate';
    const student = payload.studentId
      ? students.find((s) => s.id === payload.studentId)
      : undefined;
    const member = payload.staffId
      ? staff.find((m) => m.id === payload.staffId)
      : undefined;
    const schoolId = student?.schoolId ?? member?.schoolId ?? activeSchool?.id ?? '';
    const draftReq: Omit<DocumentRequest, 'id'> = {
      schoolId,
      requesterRole: isParent ? 'parent' : 'teacher',
      requesterNameAr: isParent
        ? student?.parentNameAr ?? authSession?.displayNameAr ?? 'ولي الأمر'
        : member?.fullNameAr ?? authSession?.displayNameAr ?? 'المربية',
      requesterNameFr: isParent
        ? student?.parentNameFr ?? authSession?.displayNameFr ?? 'Parent'
        : member?.fullNameFr ?? authSession?.displayNameFr ?? 'Éducatrice',
      staffId: payload.staffId,
      studentId: payload.studentId,
      docType: payload.docType,
      note: payload.note,
      status: 'pending',
      createdAt: TODAY_ISO,
    };
    const { data: insertedReq, error } = await dbInsertDocRequest(draftReq);
    if (error || !insertedReq) {
      reportDbError('createDocRequest', error ?? 'Insert returned empty row');
      return;
    }
    const req: DocumentRequest = {
      ...draftReq,
      id: String(insertedReq.id),
    };
    setDocRequests((prev) => [req, ...prev]);
    showToast(
      lang === 'ar'
        ? 'تم إرسال طلب الوثيقة إلى إدارة المؤسسة بنجاح'
        : 'Demande envoyée à la direction avec succès'
    );
  };

  const handleFulfillDocRequest = async (request: DocumentRequest) => {
    const member = request.staffId
      ? staff.find((m) => m.id === request.staffId)
      : undefined;
    const deductionAmount = member?.absenceDeduction?.amount ?? 0;
    const netSalary = member
      ? Math.max(0, member.monthlySalary - deductionAmount)
      : undefined;
    const sch = schools.find((s) => s.id === request.schoolId) ?? activeSchool;
    const refNumber = `DOC-${sch?.code ?? 'SC'}-26-${String(Date.now()).slice(-4)}`;

    const fulfilledReq: DocumentRequest = {
      ...request,
      status: 'fulfilled',
      fulfilledAt: TODAY_ISO,
      referenceNumber: refNumber,
      deductionAmount: member ? deductionAmount : undefined,
      netSalary,
    };
    const { error } = await dbUpdateDocRequestStatus(request.id, 'fulfilled');
    if (error) {
      reportDbError('fulfillDocRequest', error);
      return;
    }
    setDocRequests((prev) =>
      prev.map((r) => (r.id === request.id ? fulfilledReq : r))
    );
    showToast(
      lang === 'ar'
        ? `تم إنجاز وإرسال الوثيقة (${refNumber}) إلى حساب ${request.requesterNameAr}`
        : `Document (${refNumber}) envoyé à ${request.requesterNameFr}`
    );
  };

  const handleImportStudents = (rows: Record<string, string>[]) => {
    if (!activeSchool || rows.length === 0) return;
    const schoolClasses = classes.filter((c) => c.schoolId === activeSchool.id && !c.archived);
    const created: Student[] = [];
    let workingPool = [...students];

    rows.forEach((row, idx) => {
      const fullName = pickField(row, ['الاسم الكامل', 'الاسم', 'nom complet', 'nom', 'élève', 'name']);
      if (!fullName) return;
      const providedId = pickField(row, ['الرقم التعريفي', 'id élève', 'school id', 'matricule', 'id']);
      const rawGroup = pickField(row, ['الفوج', 'القسم', 'groupe', 'classe', 'class']);
      const matchedClass =
        schoolClasses.find(
          (c) =>
            c.nameAr.includes(rawGroup) ||
            c.nameFr.toLowerCase().includes(rawGroup.toLowerCase())
        ) ?? schoolClasses[0];
      const birthDate = pickField(row, ['تاريخ الميلاد', 'naissance', 'birth', 'dob']);
      const birthYear = Number(birthDate.slice(0, 4));
      const ageYears =
        Number.isFinite(birthYear) && birthYear >= 2012 && birthYear <= 2025
          ? Math.max(2, 2026 - birthYear)
          : 4;
      const parentName = pickField(row, ['اسم ولي الأمر', 'الولي', 'parent', 'tuteur']) || 'ولي الأمر';
      const parentPhone = pickField(row, ['الهاتف', 'رقم الهاتف', 'téléphone', 'phone', 'tel']) || '+213 550 00 00 00';
      const rawStatus = pickField(row, ['حالة الاشتراك', 'الحالة', 'statut', 'status']).toLowerCase();
      const paymentStatus =
        rawStatus.includes('متأخر') || rawStatus.includes('غير') || rawStatus.includes('retard') || rawStatus.includes('overdue')
          ? 'overdue'
          : 'paid';

      const rawLevel = pickField(row, ['المستوى التربوي', 'المستوى', 'niveau', 'level']);
      const matchedLevel =
        (rawLevel ? findLevelByLabel(rawLevel) : undefined) ?? inferLevelFromAge(ageYears);

      const code = providedId || generateNextStudentId(workingPool);
      const st: Student = {
        id: `st-imp-${Date.now()}-${idx}`,
        schoolId: activeSchool.id,
        schoolIdCode: code,
        fullNameAr: fullName,
        fullNameFr: fullName,
        ageYears,
        birthDate: birthDate || undefined,
        classId: matchedClass?.id ?? '',
        educationLevelAr: matchedLevel?.ar,
        educationLevelFr: matchedLevel?.fr,
        parentNameAr: parentName,
        parentNameFr: parentName,
        parentPhone,
        parentEmail: '',
        monthlyFee: matchedClass?.monthlyFee ?? 11000,
        paymentStatus,
        lastPaymentDate: TODAY_ISO,
        attendance: 'present',
        checkInTime: '08:15',
        enrollmentDate: TODAY_ISO,
        wilayaAr: activeSchool.wilayaAr,
        wilayaFr: activeSchool.wilayaFr,
      };
      created.push(st);
      workingPool = [st, ...workingPool];
    });

    if (created.length > 0) {
      setStudents((prev) => [...created, ...prev]);
      created.forEach((st) => ensurePrimaryEvalForStudent(st, st.classId));
      void dbUpsertStudentsBatch(created).then(({ error }) => {
        if (error) reportDbError('importStudents', error);
      });
      showToast(
        lang === 'ar'
          ? `تم استيراد ${created.length} تلميذ بنجاح من ملف Excel`
          : `${created.length} élève(s) importé(s) depuis Excel`
      );
    } else {
      showToast(
        lang === 'ar'
          ? 'لم يتم العثور على صفوف تلاميذ صالحة للاستيراد'
          : 'Aucune ligne élève valide trouvée',
        'info'
      );
    }
  };

  const handleImportStaff = (rows: Record<string, string>[]) => {
    if (!activeSchool || rows.length === 0) return;
    const created: StaffMember[] = [];
    let workingPool = [...staff];

    rows.forEach((row, idx) => {
      const fullName = pickField(row, ['الاسم الكامل', 'الاسم', 'nom complet', 'nom', 'employé', 'name']);
      if (!fullName) return;
      const providedId = pickField(row, ['الرقم المهني', 'matricule', 'employee id', 'id']);
      const rawRole = pickField(row, ['الوظيفة', 'الرتبة', 'poste', 'fonction', 'role']) || 'مربية أطفال';
      const lowerRole = rawRole.toLowerCase();
      const roleKey: StaffMember['roleKey'] =
        lowerRole.includes('سائق') || lowerRole.includes('chauffeur') || lowerRole.includes('driver')
          ? 'driver'
          : lowerRole.includes('أستاذ') || lowerRole.includes('enseign')
          ? 'teacher'
          : lowerRole.includes('محاسب') || lowerRole.includes('comptable')
          ? 'accountant'
          : lowerRole.includes('نظافة') || lowerRole.includes('entretien')
          ? 'cleaner'
          : lowerRole.includes('حارس') || lowerRole.includes('gardien')
          ? 'guard'
          : 'educator';
      const phone = pickField(row, ['الهاتف', 'رقم الهاتف', 'téléphone', 'phone', 'tel']) || '+213 550 00 00 00';
      const nationalId = pickField(row, ['cin', 'بطاقة التعريف', 'national']) || undefined;
      const hireDate = pickField(row, ['تاريخ التوظيف', 'embauche', 'hire']) || TODAY_ISO;
      const rawSalary = pickField(row, ['الراتب', 'الأجر', 'salaire', 'salary']).replace(/[^\d.]/g, '');
      const monthlySalary = Math.max(15000, Number(rawSalary) || 45000);

      const member: StaffMember = {
        id: `sf-imp-${Date.now()}-${idx}`,
        schoolId: activeSchool.id,
        employeeIdCode: providedId || generateNextStaffId(workingPool),
        fullNameAr: fullName,
        fullNameFr: fullName,
        roleAr: rawRole,
        roleFr: rawRole,
        roleKey,
        assignedGroupId: 'all',
        assignedGroupIds: [],
        phone,
        email: 'equipe@scolify.dz',
        nationalId,
        hireDate,
        contractType: 'permanent',
        hrStatus: 'active',
        monthlySalary,
        salaryStatus: 'pending',
        lastPaidDate: TODAY_ISO,
        experienceYears: 2,
        tone: 'teal',
      };
      created.push(member);
      workingPool = [member, ...workingPool];
    });

    if (created.length > 0) {
      setStaff((prev) => [...created, ...prev]);
      void dbUpsertStaffBatch(created).then(({ error }) => {
        if (error) reportDbError('importStaff', error);
      });
      showToast(
        lang === 'ar'
          ? `تم استيراد ${created.length} موظف بنجاح من ملف Excel`
          : `${created.length} employé(s) importé(s) depuis Excel`
      );
    } else {
      showToast(
        lang === 'ar'
          ? 'لم يتم العثور على صفوف موظفين صالحة'
          : 'Aucune ligne employé valide trouvée',
        'info'
      );
    }
  };

  const handleImportGrades = (classId: string, rows: Record<string, string>[]) => {
    const classSubjects = curriculumSubjects.filter((s) => s.classId === classId);
    const classStudents = students.filter((s) => s.classId === classId);
    let updatedCells = 0;

    const applyImport = (prev: Record<string, Record<string, GradeEntry>>) => {
      const next = { ...prev };
      rows.forEach((row) => {
        const rawId = pickField(row, ['الرقم التعريفي', 'id élève', 'matricule', 'id']);
        const rawName = pickField(row, ['اسم التلميذ', 'التلميذ', 'élève', 'nom']);
        const matchedStudent = classStudents.find(
          (st) =>
            (rawId && getStudentOfficialId(st).toLowerCase() === rawId.toLowerCase()) ||
            (rawName &&
              (st.fullNameAr.includes(rawName) ||
                st.fullNameFr.toLowerCase().includes(rawName.toLowerCase())))
        );
        if (!matchedStudent) return;
        const stGrades = { ...(next[matchedStudent.id] ?? {}) };
        classSubjects.forEach((subj) => {
          const val = pickField(row, [subj.nameAr, subj.nameFr]);
          if (!val) return;
          if (subj.evaluationMode === 'qualitative') {
            const lower = val.toLowerCase();
            const q =
              lower.includes('ممتاز') || lower.includes('excel')
                ? 'excellent'
                : lower.includes('جيد') || lower.includes('très bien') || lower.includes('very_good')
                ? 'very_good'
                : lower.includes('طور') || lower.includes('cours') || lower.includes('develop')
                ? 'developing'
                : undefined;
            if (q) {
              stGrades[subj.id] = { ...(stGrades[subj.id] ?? {}), qualitative: q };
              updatedCells += 1;
            }
          } else {
            const num = parseFloat(val.replace(',', '.'));
            if (Number.isFinite(num)) {
              const maxScore = subj.evaluationMode === 'numeric10' ? 10 : 20;
              stGrades[subj.id] = {
                ...(stGrades[subj.id] ?? {}),
                score: Math.max(0, Math.min(maxScore, num)),
              };
              updatedCells += 1;
            }
          }
        });
        next[matchedStudent.id] = stGrades;
      });
      return next;
    };

    setTermGradebook((prev) => ({
      ...prev,
      [activeTerm]: applyImport(prev[activeTerm] ?? {}),
    }));
    if (activeTerm === 't1') {
      setGradebook(applyImport);
    }

    showToast(
      lang === 'ar'
        ? `تم استيراد وتحديث ${updatedCells} علامة في ${TERM_META[activeTerm].ar}`
        : `${updatedCells} note(s) importée(s) (${TERM_META[activeTerm].shortFr})`
    );
  };

  const handleImportTransfers = (rows: Record<string, string>[]) => {
    if (!activeSchool || rows.length === 0) return;
    const created: TransferRecord[] = [];
    rows.forEach((row, idx) => {
      const rawId = pickField(row, ['الرقم التعريفي', 'id élève', 'matricule', 'id']);
      const rawName = pickField(row, ['اسم التلميذ', 'التلميذ', 'élève', 'nom']);
      const matched = students.find(
        (st) =>
          (rawId && getStudentOfficialId(st).toLowerCase() === rawId.toLowerCase()) ||
          (rawName &&
            (st.fullNameAr.includes(rawName) ||
              st.fullNameFr.toLowerCase().includes(rawName.toLowerCase())))
      );
      const rawType = pickField(row, ['نوع التحويل', 'type']).toLowerCase();
      const isInter =
        rawType.includes('خارج') || rawType.includes('مؤسس') || rawType.includes('inter');
      const origin = pickField(row, ['من فوج', 'من', 'origine', 'from']) || 'فوج سابق';
      const dest = pickField(row, ['إلى فوج', 'إلى', 'destination', 'to']) || 'فوج جديد';
      const date = pickField(row, ['تاريخ التحويل', 'التاريخ', 'date']) || TODAY_ISO;
      const reason = pickField(row, ['السبب', 'motif', 'reason']) || 'سجل مستورد من Excel';
      const cert = pickField(row, ['رقم الشهادة', 'certificat', 'n°']) || `TR-IMP-${String(idx + 1).padStart(3, '0')}`;

      created.push({
        id: `tr-imp-${Date.now()}-${idx}`,
        studentId: matched?.id ?? rawId ?? `ext-${idx}`,
        type: isInter ? 'inter' : 'intra',
        fromSchoolId: activeSchool.id,
        fromSchoolNameAr: isInter ? origin : activeSchool.nameAr,
        fromSchoolNameFr: isInter ? origin : activeSchool.nameFr,
        fromClassId: matched?.classId ?? origin,
        fromClassNameAr: origin,
        fromClassNameFr: origin,
        toSchoolId: activeSchool.id,
        toSchoolNameAr: isInter ? dest : activeSchool.nameAr,
        toSchoolNameFr: isInter ? dest : activeSchool.nameFr,
        toClassNameAr: dest,
        toClassNameFr: dest,
        reasonAr: reason,
        reasonFr: reason,
        date,
        certificateNumber: cert,
      });
    });

    if (created.length > 0) {
      setTransfers((prev) => [...created, ...prev]);
      showToast(
        lang === 'ar'
          ? `تم استيراد ${created.length} سجل تحويل إلى الأرشيف`
          : `${created.length} transfert(s) importé(s)`
      );
    }
  };

  const handleSaveReport = (report: DailyReport, studentName: string) => {
    setReports((prev) => ({
      ...prev,
      [report.studentId]: report,
    }));
    const st = students.find((s) => s.id === report.studentId);
    if (st) {
      void dbUpsertDailyReport(report, st.schoolId, st.classId).then(({ error }) => {
        if (error) reportDbError('saveReport', error);
      });
    }
    showToast(TRANSLATIONS[lang].teacher.sentToast.replace('{name}', studentName));
  };

  const handleAcknowledgeReport = (studentId: string) => {
    setReports((prev) => {
      const existing = prev[studentId];
      if (!existing) return prev;
      const updatedRep = { ...existing, acknowledgedByParent: true };
      const st = students.find((s) => s.id === studentId);
      if (st) {
        void dbUpsertDailyReport(updatedRep, st.schoolId, st.classId).then(({ error }) => {
          if (error) reportDbError('ackReport', error);
        });
      }
      return {
        ...prev,
        [studentId]: updatedRep,
      };
    });
    showToast(TRANSLATIONS[lang].parent.ackToast);
  };

  const handlePayInvoice = async (
    studentId: string,
    methodAr: string,
    methodFr: string,
    transactionRef?: string
  ) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;

    const isOnline = Boolean(transactionRef);
    const ref = transactionRef ?? `SCL-2026-12${String(Math.floor(10 + Math.random() * 89))}`;

    const updatedTarget: Student = {
      ...target,
      paymentStatus: 'paid',
      lastPaymentDate: TODAY_ISO,
      paidOnline: isOnline ? true : target.paidOnline,
      paymentMethodAr: methodAr,
      paymentMethodFr: methodFr,
      paymentRef: ref,
    };
    const { error } = await dbUpdateStudent(studentId, updatedTarget);
    if (error) {
      reportDbError('payInvoice', error);
      return;
    }
    setStudents((prev) =>
      prev.map((st) => (st.id === studentId ? updatedTarget : st))
    );
    setRemindedIds((ids) => ids.filter((id) => id !== studentId));

    const record: InvoiceRecord = {
      id: `inv-${Date.now()}`,
      studentId,
      invoiceNumber: ref,
      monthLabelAr: 'ديسمبر 2026',
      monthLabelFr: 'Décembre 2026',
      amount: target.monthlyFee,
      dueDate: '2026-12-05',
      paidDate: TODAY_ISO,
      status: 'paid',
      methodAr,
      methodFr,
      paidOnline: isOnline,
      transactionRef: ref,
    };

    setInvoiceHistory((prev) => ({
      ...prev,
      [studentId]: [record, ...(prev[studentId] ?? [])],
    }));

    setAdminNotifications((prev) => [
      {
        id: `notif-${Date.now()}`,
        schoolId: target.schoolId,
        type: 'epayment',
        titleAr: 'دفعة إلكترونية جديدة مستلمة',
        titleFr: 'Nouveau paiement en ligne reçu',
        titleEn: 'New Online Payment Received',
        bodyAr: `تم استلام دفعة إلكترونية جديدة من ولي التلميذ ${target.fullNameAr} بقيمة ${formatDZD(target.monthlyFee, 'ar')}.`,
        bodyFr: `Paiement en ligne reçu du parent de ${target.fullNameFr} d’un montant de ${formatDZD(target.monthlyFee, 'fr')}.`,
        bodyEn: `Online payment received from ${target.fullNameFr}’s parent for ${formatDZD(target.monthlyFee, 'en')}.`,
        amount: target.monthlyFee,
        reference: ref,
        createdAt: new Date().toISOString(),
        read: false,
      },
      ...prev,
    ]);

    showToast(TRANSLATIONS[lang].parent.paymentSuccessToast);
  };

  const handleCloseFinancialMonth = async (monthKey: string) => {
    if (!activeSchool) return;
    if (
      financialSnapshots.some(
        (s) => s.schoolId === activeSchool.id && s.monthKey === monthKey
      )
    ) {
      return;
    }
    const paidTuition = activeSchoolStudents
      .filter((s) => s.paymentStatus === 'paid')
      .reduce((sum, s) => sum + s.monthlyFee, 0);
    const schoolOpExpenses = activeSchoolExpenses.filter((e) => e.category !== 'salaries');
    const totalExpenses = schoolOpExpenses.reduce((sum, e) => sum + e.amount, 0);
    const staffPayroll = activeSchoolStaff.map((member) => {
      const dedDays = member.absenceDeduction?.days ?? 0;
      const dedAmt = member.absenceDeduction?.amount ?? 0;
      const netSalary = Math.max(0, member.monthlySalary - dedAmt);
      return {
        staffId: member.id,
        employeeIdCode: getStaffOfficialId(member),
        fullNameAr: member.fullNameAr,
        fullNameFr: member.fullNameFr,
        roleAr: member.roleAr,
        roleFr: member.roleFr,
        baseSalary: member.monthlySalary,
        deductionDays: dedDays,
        deductionAmount: dedAmt,
        netSalary,
        salaryStatus: member.salaryStatus,
        paidDate: TODAY_ISO,
      };
    });
    const totalNetPayroll = staffPayroll.reduce((sum, row) => sum + row.netSalary, 0);
    const snapshot: MonthlyFinancialSnapshot = {
      id: `fin-${activeSchool.id}-${monthKey}`,
      schoolId: activeSchool.id,
      monthKey,
      labelAr: getFinanceMonthLabel(monthKey, 'ar').replace(' (الشهر الحالي)', ''),
      labelFr: getFinanceMonthLabel(monthKey, 'fr').replace(' (Mois en cours)', ''),
      closedAt: TODAY_ISO,
      locked: true,
      paidTuition,
      totalExpenses,
      totalNetPayroll,
      netProfit: paidTuition - (totalExpenses + totalNetPayroll),
      studentCount: activeSchoolStudents.length,
      expensesBreakdown: schoolOpExpenses.map((e) => ({
        id: e.id,
        category: e.category,
        titleAr: e.titleAr,
        titleFr: e.titleFr,
        amount: e.amount,
        date: e.date,
      })),
      staffPayroll,
    };
    const { error } = await dbUpsertFinancialSnapshot(snapshot);
    if (error) {
      reportDbError('closeFinancialMonth', error);
      return;
    }
    setFinancialSnapshots((prev) => [...prev, snapshot]);
    showToast(
      lang === 'ar'
        ? `تم إغلاق وأرشفة الشهر المالي ${monthKey} بشكل دائم وثابت.`
        : `Mois financier ${monthKey} clôturé et archivé de façon immuable.`
    );
  };

  const handleCloseSuperAdminMonth = (monthKey: string) => {
    if (superAdminSnapshots.some((s) => s.monthKey === monthKey)) return;
    const breakdown = schools.map((sch) => ({
      schoolId: sch.id,
      nameAr: sch.shortNameAr,
      nameFr: sch.shortNameFr,
      wilayaAr: sch.wilayaAr,
      wilayaFr: sch.wilayaFr,
      plan: sch.plan,
      status: sch.status,
      monthlySaaSFee: sch.status === 'active' ? sch.monthlySaaSFee : 0,
      studentCount: students.filter((s) => s.schoolId === sch.id).length,
    }));
    const snap: SuperAdminMonthlySnapshot = {
      id: `sa-${monthKey}`,
      monthKey,
      labelAr: getFinanceMonthLabel(monthKey, 'ar').replace(' (الشهر الحالي)', ''),
      labelFr: getFinanceMonthLabel(monthKey, 'fr').replace(' (Mois en cours)', ''),
      closedAt: TODAY_ISO,
      locked: true,
      totalSchools: schools.length,
      totalStudents: breakdown.reduce((s, b) => s + b.studentCount, 0),
      totalMRR: breakdown.reduce((s, b) => s + b.monthlySaaSFee, 0),
      schoolBreakdown: breakdown,
    };
    setSuperAdminSnapshots((prev) => [...prev, snap]);
    showToast(
      lang === 'ar'
        ? `تم حفظ وأرشفة إيرادات المنصة (MRR) لشهر ${monthKey}.`
        : `MRR plateforme archivé pour ${monthKey}.`
    );
  };

  const value: ScolifyContextValue = {
    isLoading,
    dbConnected,
    lang,
    darkMode,
    role,
    setRole,
    authSession,
    welcomeSession,
    setWelcomeSession,
    activeCredentialCard,
    setActiveCredentialCard,
    parentPreRegSchoolId,
    setParentPreRegSchoolId,
    toast,
    dismissToast,
    showToast,
    handleToggleLang,
    handleChangeLang,
    handleToggleDarkMode,
    handleAuthenticate,
    handleLogout,

    schools,
    classes,
    activeSchoolId,
    setActiveSchoolId,
    students,
    staff,
    transfers,
    staffTransfers,
    reports,
    announcements,
    invoiceHistory,
    remindedIds,
    busRoutes,
    transportAssignments,
    canteenMenu,
    expenses,
    preRegistrations,
    pickupPersons,
    pickupLogs,
    absenceRequests,
    homework,
    curriculumSubjects,
    exemptions,
    gradebook,
    termGradebook,
    publishedClasses,
    publishedStudentReports,
    submittedClasses,
    gradesByStudent,
    portfolioItems,
    studentLogs,
    staffLogs,
    archivedMonths,
    credentials,
    docRequests,
    gradeLockConfig,
    financialSnapshots,
    superAdminSnapshots,
    tuitionPackages,
    adminNotifications,
    primaryEvals,
    tamazightEnabled,
    setTamazightEnabled,
    parentNotifications,
    activeTerm,
    setActiveTerm,
    revenueSeries: INITIAL_REVENUE_SERIES,

    activeSchool,
    activeSchoolClasses,
    activeSchoolStudents,
    activeSchoolStaff,
    activeSchoolAnnouncements,
    activeSchoolBusRoutes,
    activeSchoolTransport,
    activeSchoolCanteen,
    activeSchoolExpenses,
    activeSchoolPreRegs,
    activeSchoolAbsences,
    activeSchoolHomework,
    activeSchoolSubjects,
    activeSchoolPickupLogs,
    activeSchoolArchivedMonths,
    activeSchoolDocRequests,

    handleUpdateTuitionPackage,
    handleMarkAllNotificationsRead,
    handleUpdatePrimaryEval,
    handleTogglePrimaryStudentPublish,
    handlePublishPrimaryLevelResults,
    handleSaveRemedialResults,
    handleSubmitClassGradesForReview,
    handleToggleStudentReportPublish,
    handlePublishClassGrades,
    handleAddSchool,
    handleUpdateSchool,
    handleApproveSchool,
    handleSuspendSchool,
    handleDeleteSchool,
    handleOpenSchool,
    handleChangeSchoolPlan,
    handleRequestSchoolPlan,
    handleAddBusRoute,
    handleAssignStudentRoute,
    handleUpdateTransportStatus,
    handleAddExpense,
    handleDeleteExpense,
    handleSubmitPublicPreReg,
    handleApprovePreReg,
    handleRejectPreReg,
    handleSubmitAbsence,
    handleApproveAbsence,
    handleVerifyPickup,
    handleAddHomework,
    handleDeleteHomework,
    handleWhatsAppSent,
    handleSaveStudent,
    handleDeleteStudent,
    handleTogglePayment,
    handleSendReminder,
    handleReceiptOpened,
    handleUpdateAttendance,
    handleMarkAllPresent,
    handleSaveAttendance,
    handleUpdateStudentDayStatus,
    handleLogStaffAttendance,
    handleArchiveMonth,
    handleToggleSalaryStatus,
    handleSaveClass,
    handleToggleArchiveClass,
    handleDeleteClass,
    handleExecuteTransfer,
    handleAddStaff,
    handleUpdateStaff,
    handleDeleteStaff,
    handleExecuteStaffTransfer,
    handleAssignStaffGroups,
    handleUpdateHrStatus,
    handleAddAnnouncement,
    handleDeleteAnnouncement,
    handleSaveSubject,
    handleReorderSubject,
    handleDeleteSubject,
    handleAddExemption,
    handleRemoveExemption,
    handleUpdateGradeEntry,
    handleUpdateGradeLock,
    handleCreateDocRequest,
    handleFulfillDocRequest,
    handleImportStudents,
    handleImportStaff,
    handleImportGrades,
    handleImportTransfers,
    handleSaveReport,
    handleAcknowledgeReport,
    handlePayInvoice,
    handleCloseFinancialMonth,
    handleCloseSuperAdminMonth,
  };

  return (
    <ScolifyContext.Provider value={value}>{children}</ScolifyContext.Provider>
  );
}

export function useScolify(): ScolifyContextValue {
  const ctx = useContext(ScolifyContext);
  if (!ctx) {
    throw new Error('useScolify must be used inside <ScolifyProvider>');
  }
  return ctx;
}
