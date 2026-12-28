import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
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
} from './types';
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
} from './data/initialData';
import type { StaffTransferPayload } from './components/admin/StaffTransferModal';
import {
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
} from './data/saasData';
import {
  buildInitialArchivedMonths,
  buildInitialStaffLogs,
  buildInitialStudentLogs,
  generateStaffMonthEntries,
  generateStudentMonthEntries,
  getStaffMonthLogKey,
  getStudentMonthLogKey,
} from './data/attendanceArchiveData';
import {
  buildInitialFinancialSnapshots,
  buildInitialSuperAdminSnapshots,
  getFinanceMonthLabel,
} from './data/financialArchiveData';
import {
  buildInitialTuitionPackages,
  INITIAL_ADMIN_NOTIFICATIONS,
} from './data/tuitionPackages';
import {
  buildEmptyPrimaryEval,
  buildInitialPrimaryEvals,
  computePrimaryAnnualOutcome,
  computePrimaryTermResult,
  DECISION_META,
  PRIMARY_LEVEL_META,
} from './data/algerianPrimaryRules';
import { findLevelByLabel, inferLevelFromAge } from './data/educationLevels';
import { hasFeature, SAAS_PLANS } from './data/plans';
import { formatDZD, tr, TRANSLATIONS } from './i18n';
import { useLocalStorage } from './hooks/useLocalStorage';
import { TopBar } from './components/TopBar';
import { SuperAdminDashboard } from './components/superadmin/SuperAdminDashboard';
import { AdminDashboard } from './components/admin/AdminDashboard';
import { TeacherView } from './components/teacher/TeacherView';
import { ParentView } from './components/parent/ParentView';
import { PublicRegistrationModal } from './components/PublicRegistrationModal';
import { Toast, type ToastMessage } from './components/Toast';
import { OfflineIndicator } from './components/OfflineIndicator';
import { AmbientRoleBackground } from './components/AmbientRoleBackground';
import { LoginPage } from './components/LoginPage';
import { CredentialsCardModal } from './components/CredentialsCardModal';
import { SuspendedSchoolScreen } from './components/SuspendedSchoolScreen';
import { WelcomeModal } from './components/WelcomeModal';
import {
  buildParentCredential,
  buildStaffCredential,
} from './utils/credentials';
import {
  generateNextStaffId,
  generateNextStudentId,
  getStaffOfficialId,
  getStudentOfficialId,
} from './utils/officialIds';
import { TERM_META } from './utils/pedagogy';
import { pickField } from './utils/excel';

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
const DEFAULT_GRADE_LOCK: GradeLockConfig = {
  locked: false,
  deadlineDate: '2027-01-15',
};

export default function App() {
  const [lang, setLang] = useLocalStorage<Language>('scolify_lang_v1', 'ar');
  const [darkMode, setDarkMode] = useLocalStorage<boolean>('scolify_dark_v1', false);
  const [role, setRole] = useLocalStorage<UserRole>('scolify_role_v2', 'superadmin');
  const [schools, setSchools] = useLocalStorage<School[]>(
    'scolify_schools_v3',
    INITIAL_SCHOOLS
  );
  const [classes, setClasses] = useLocalStorage<ClassGroup[]>(
    'scolify_classes_v3',
    INITIAL_CLASSES
  );
  const [activeSchoolId, setActiveSchoolId] = useLocalStorage<string>(
    'scolify_active_school_v3',
    INITIAL_SCHOOLS[0].id
  );
  const [students, setStudents] = useLocalStorage<Student[]>(
    'scolify_students_v3',
    INITIAL_STUDENTS
  );
  const [staff, setStaff] = useLocalStorage<StaffMember[]>(
    'scolify_staff_v4',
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
    'scolify_curriculum_v4',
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
  >('scolify_published_classes_v4', INITIAL_PUBLISHED_CLASSES);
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
  >('scolify_primary_evals_v1', () => buildInitialPrimaryEvals(students));
  const [tamazightEnabled, setTamazightEnabled] = useLocalStorage<boolean>(
    'scolify_tamazight_v1',
    true
  );
  const [parentNotifications, setParentNotifications] = useLocalStorage<
    ParentNotification[]
  >('scolify_parent_notifications_v1', []);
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

  // Synchronize HTML dir & lang for seamless AR RTL / FR LTR / EN LTR switching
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

  // Synchronize HTML dark class for sleek Deep Slate Dark Mode
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Synchronize HTML data-role attribute for dynamic role-based glass & glow themes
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
    }, 3500);
  }, []);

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
      lang === 'ar'
        ? 'تم تسجيل الخروج بنجاح'
        : 'Vous êtes déconnecté',
      'info'
    );
  };

  const handleToggleLang = () => {
    setLang((prev) => (prev === 'ar' ? 'fr' : prev === 'fr' ? 'en' : 'ar'));
  };

  const handleChangeLang = (next: Language) => {
    setLang(next);
  };

  const handleUpdateTuitionPackage = (
    pkgId: string,
    updates: Partial<TuitionPackage>
  ) => {
    setTuitionPackages((prev) =>
      prev.map((p) => (p.id === pkgId ? { ...p, ...updates } : p))
    );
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
    setPrimaryEvals((prev) => {
      const existing = prev[studentId] ?? buildEmptyPrimaryEval(st, '2ap');
      return {
        ...prev,
        [studentId]: updater(existing),
      };
    });
  };

  const handlePublishPrimaryLevelResults = (
    level: PrimaryLevelCode,
    term: TermKey
  ) => {
    if (!activeSchool) return;
    const levelMeta = PRIMARY_LEVEL_META[level];
    const nowIso = new Date().toISOString();
    const targetRecords = Object.values(primaryEvals).filter(
      (rec) => rec.schoolId === activeSchool.id && rec.level === level
    );
    if (targetRecords.length === 0) {
      showToast(
        tr(
          lang,
          'لا يوجد تلاميذ مسجلون في هذا المستوى حالياً.',
          'Aucun élève enregistré dans ce niveau.',
          'No students registered in this level.'
        ),
        'info'
      );
      return;
    }

    const updatedMap: Record<string, PrimaryStudentEval> = {};
    const newParentNotifs: ParentNotification[] = [];

    targetRecords.forEach((rec) => {
      const st = students.find((s) => s.id === rec.studentId);
      const updatedRec: PrimaryStudentEval = {
        ...rec,
        publishedTerms: { ...rec.publishedTerms, [term]: true },
        publishedFinal: term === 't3' ? true : rec.publishedFinal,
      };
      updatedMap[rec.studentId] = updatedRec;

      const outcome = computePrimaryAnnualOutcome(
        level,
        updatedRec,
        tamazightEnabled
      );
      const termRes = computePrimaryTermResult(
        level,
        term,
        updatedRec,
        tamazightEnabled
      );
      const decMeta = DECISION_META[outcome.finalDecision];
      const studentNameAr = st?.fullNameAr ?? '';
      const studentNameFr = st?.fullNameFr ?? '';

      if (level === '1ap') {
        newParentNotifs.push({
          id: `pnotif-${Date.now()}-${rec.studentId}`,
          schoolId: rec.schoolId,
          studentId: rec.studentId,
          type: 'term_result',
          titleAr: `نشر كشف ${TERM_META[term].ar} — ${levelMeta.labelAr}`,
          titleFr: `Bulletin ${TERM_META[term].shortFr} publié — ${levelMeta.labelFr}`,
          titleEn: `${TERM_META[term].en} Report Published — ${levelMeta.labelEn}`,
          bodyAr: `تم نشر تقييم ${studentNameAr} بمستويات التملّك (أ، ب، ج، د — بدون معدل) مع تسجيل ${updatedRec.absenceHoursByTerm[term] ?? 0} سا غياب.`,
          bodyFr: `L’évaluation par niveaux de maîtrise (sans moyenne) de ${studentNameFr} est disponible (${updatedRec.absenceHoursByTerm[term] ?? 0} h d’absence).`,
          bodyEn: `${studentNameFr}’s mastery-level assessment (no numeric average) is now available (${updatedRec.absenceHoursByTerm[term] ?? 0} absence hours).`,
          term,
          decision: 'mastery_only',
          createdAt: nowIso,
          read: false,
        });
      } else if (term === 't3') {
        const isRemedial = outcome.initialDecision === 'remedial' && !outcome.hasRemedialScores;
        const remedialNamesAr = outcome.remedialSubjects.map((s) => s.nameAr);
        const remedialNamesFr = outcome.remedialSubjects.map((s) => s.nameFr);
        const remedialNamesEn = outcome.remedialSubjects.map((s) => s.nameEn);
        const finalAvg = outcome.postRemedialAverage ?? outcome.annualAverage ?? 0;

        newParentNotifs.push({
          id: `pnotif-${Date.now()}-${rec.studentId}`,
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
        });
      } else {
        const avg = termRes.average ?? 0;
        newParentNotifs.push({
          id: `pnotif-${Date.now()}-${rec.studentId}`,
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
        });
      }
    });

    setPrimaryEvals((prev) => ({ ...prev, ...updatedMap }));
    setParentNotifications((prev) => [...newParentNotifs, ...prev]);

    setAdminNotifications((prev) => [
      {
        id: `notif-res-${Date.now()}`,
        schoolId: activeSchool.id,
        type: 'academic_result',
        titleAr: `تم نشر نتائج ${levelMeta.labelAr} (${TERM_META[term].ar})`,
        titleFr: `Résultats ${levelMeta.labelFr} publiés (${TERM_META[term].shortFr})`,
        titleEn: `${levelMeta.labelEn} Results Published (${TERM_META[term].en})`,
        bodyAr: `تم إرسال ${newParentNotifs.length} إشعاراً فورياً لأولياء الأمور بكشوف النقاط والقرارات.`,
        bodyFr: `${newParentNotifs.length} notification(s) envoyée(s) instantanément aux parents.`,
        bodyEn: `${newParentNotifs.length} instant notification(s) sent to parents.`,
        createdAt: nowIso,
        read: false,
      },
      ...prev,
    ]);

    showToast(
      tr(
        lang,
        `تم نشر نتائج ${levelMeta.labelAr} (${TERM_META[term].ar}) وإشعار ${newParentNotifs.length} ولي أمر فورياً.`,
        `Résultats ${levelMeta.labelFr} publiés et ${newParentNotifs.length} parent(s) notifié(s).`,
        `${levelMeta.labelEn} results published and ${newParentNotifs.length} parent(s) notified.`
      )
    );
  };

  const handleSaveRemedialResults = (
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

  const handleToggleDarkMode = () => {
    setDarkMode((prev) => !prev);
  };

  const handleAddSchool = (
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
    const newId = `sch-${Date.now()}`;
    const newSchool: School = {
      ...data,
      id: newId,
      baselineOtherStudents: 0,
      baselineOtherGroups: 0,
      baselineOtherPresent: 0,
      baselineOtherRevenue: 0,
      revenueMultiplier: 0.18,
    };
    const starterClass: ClassGroup = {
      id: `grp-${Date.now()}`,
      schoolId: newId,
      nameAr: 'فوج البراعم',
      nameFr: 'Groupe Bourgeons',
      ageRangeAr: '3 - 5 سنوات',
      ageRangeFr: '3 - 5 ans',
      teacherAr: data.directorAr,
      teacherFr: data.directorFr,
      room: 'قاعة 01',
      capacity: 18,
      monthlyFee: data.plan === 'pro' ? 12000 : 9500,
      accentColor: data.accentColor,
    };
    setSchools((prev) => [newSchool, ...prev]);
    setClasses((prev) => [...prev, starterClass]);
    const name = lang === 'ar' ? data.nameAr : data.nameFr;
    showToast(TRANSLATIONS[lang].superadmin.table.addedToast.replace('{name}', name));
  };

  const handleApproveSchool = (schoolId: string) => {
    const target = schools.find((s) => s.id === schoolId);
    if (!target) return;
    const nextPlan = target.pendingPlan ?? target.plan;
    const planDef = SAAS_PLANS[nextPlan];
    const nextYear = '2027-12-27';
    setSchools((prev) =>
      prev.map((sch) =>
        sch.id === schoolId
          ? {
              ...sch,
              status: 'active',
              plan: nextPlan,
              monthlySaaSFee: planDef.priceDZD,
              pendingPlan: undefined,
              requestedPlanAt: undefined,
              renewalDate: nextYear,
            }
          : sch
      )
    );
    const name = lang === 'ar' ? target.nameAr : target.nameFr;
    const planName = lang === 'ar' ? planDef.nameAr : planDef.nameFr;
    showToast(
      lang === 'ar'
        ? `تمت الموافقة وتفعيل اشتراك ${name} (${planName})`
        : `${name} approuvée et activée (${planName})`
    );
  };

  const handleSuspendSchool = (schoolId: string) => {
    const target = schools.find((s) => s.id === schoolId);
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

  const handleDeleteSchool = (schoolId: string) => {
    const target = schools.find((s) => s.id === schoolId);
    const remaining = schools.filter((s) => s.id !== schoolId);
    setSchools(remaining);
    setStudents((prev) => prev.filter((s) => s.schoolId !== schoolId));
    setClasses((prev) => prev.filter((c) => c.schoolId !== schoolId));
    setStaff((prev) => prev.filter((m) => m.schoolId !== schoolId));
    setStaffTransfers((prev) =>
      prev.filter((tr) => tr.fromSchoolId !== schoolId && tr.toSchoolId !== schoolId)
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

  const handleChangeSchoolPlan = (schoolId: string, plan: PlanType) => {
    const planDef = SAAS_PLANS[plan];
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
    const target = schools.find((s) => s.id === schoolId);
    const schName = target ? (lang === 'ar' ? target.shortNameAr : target.shortNameFr) : '';
    const planName = lang === 'ar' ? planDef.nameAr : planDef.nameFr;
    showToast(
      lang === 'ar'
        ? `تم تحديث باقة ${schName} إلى ${planName}`
        : `Forfait de ${schName} mis à jour vers ${planName}`
    );
  };

  const handleRequestSchoolPlan = (schoolId: string, plan: PlanType) => {
    const target = schools.find((s) => s.id === schoolId);
    if (!target || (target.plan === plan && !target.pendingPlan)) return;
    const planDef = SAAS_PLANS[plan];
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
    setBusRoutes((prev) => [
      { ...route, id: `bus-${Date.now()}`, schoolId: activeSchool.id },
      ...prev,
    ]);
    showToast(lang === 'ar' ? 'تمت إضافة خط النقل المدرسي' : 'Ligne de transport ajoutée');
  };

  const handleAssignStudentRoute = (studentId: string, routeId: string | null) => {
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

  const handleSubmitPublicPreReg = (
    req: Omit<PreRegistrationRequest, 'id' | 'schoolId' | 'submittedAt' | 'status'>,
    schoolIdOverride?: string
  ) => {
    const targetSchoolId = schoolIdOverride ?? activeSchool.id;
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
      const newStudentId = `st-${Date.now()}`;
      const newStudent: Student = {
        id: newStudentId,
        schoolId: targetSchoolId,
        schoolIdCode: generateNextStudentId(students),
        fullNameAr: req.childNameAr,
        fullNameFr: req.childNameFr,
        ageYears: req.ageYears,
        classId: req.preferredGroupId || classes.find((c) => c.schoolId === targetSchoolId)?.id || '',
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
        wilayaAr: targetSchool.wilayaAr,
        wilayaFr: targetSchool.wilayaFr,
      };
      setStudents((prev) => [newStudent, ...prev]);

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

  const handleApprovePreReg = (req: PreRegistrationRequest) => {
    setPreRegistrations((prev) =>
      prev.map((r) => (r.id === req.id ? { ...r, status: 'approved' } : r))
    );
    const cls = classes.find((c) => c.id === req.preferredGroupId);
    const sch = schools.find((s) => s.id === req.schoolId) ?? activeSchool;
    const newStudent: Student = {
      id: `st-${Date.now()}`,
      schoolId: req.schoolId,
      schoolIdCode: generateNextStudentId(students),
      fullNameAr: req.childNameAr,
      fullNameFr: req.childNameFr,
      ageYears: req.ageYears,
      classId: req.preferredGroupId || classes.find((c) => c.schoolId === req.schoolId)?.id || '',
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
    setStudents((prev) => [newStudent, ...prev]);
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

  const handleAddHomework = (item: Omit<HomeworkItem, 'id' | 'schoolId' | 'createdAt'>) => {
    setHomework((prev) => [
      {
        ...item,
        id: `hw-${Date.now()}`,
        schoolId: activeSchool.id,
        createdAt: TODAY_ISO,
      },
      ...prev,
    ]);
    showToast(lang === 'ar' ? 'تم نشر الواجب المنزلي بنجاح' : 'Devoir publié aux parents');
  };

  const handleDeleteHomework = (id: string) => {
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

  const handleSaveStudent = (
    data: Omit<Student, 'id' | 'schoolId' | 'attendance' | 'checkInTime' | 'enrollmentDate'>,
    editingId?: string
  ) => {
    const t = TRANSLATIONS[lang].admin.students.modal;
    if (editingId) {
      setStudents((prev) =>
        prev.map((st) => (st.id === editingId ? { ...st, ...data } : st))
      );
      showToast(t.savedToast);
    } else {
      const now = new Date();
      const newStudent: Student = {
        ...data,
        schoolId: activeSchool.id,
        schoolIdCode: data.schoolIdCode || generateNextStudentId(students),
        id: `st-${Date.now()}`,
        attendance: 'present',
        checkInTime: `${String(now.getHours()).padStart(2, '0')}:${String(
          now.getMinutes()
        ).padStart(2, '0')}`,
        enrollmentDate: TODAY_ISO,
      };
      setStudents((prev) => [newStudent, ...prev]);
      if (activeSchool) {
        const cls = classes.find((c) => c.id === newStudent.classId);
        const cred = buildParentCredential(newStudent, activeSchool, cls);
        setCredentials((prev) => [cred, ...prev]);
        setActiveCredentialCard(cred);
      }
      showToast(t.addedToast);
    }
  };

  const handleDeleteStudent = (studentId: string) => {
    setStudents((prev) => prev.filter((st) => st.id !== studentId));
    showToast(TRANSLATIONS[lang].admin.students.modal.deletedToast, 'info');
  };

  const handleTogglePayment = (studentId: string) => {
    setStudents((prev) =>
      prev.map((st) => {
        if (st.id !== studentId) return st;
        const nextStatus = st.paymentStatus === 'paid' ? 'overdue' : 'paid';
        if (nextStatus === 'paid') {
          setRemindedIds((ids) => ids.filter((id) => id !== studentId));
        }
        return {
          ...st,
          paymentStatus: nextStatus,
          lastPaymentDate: nextStatus === 'paid' ? TODAY_ISO : st.lastPaymentDate,
        };
      })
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

  const handleSaveClass = (
    data: Omit<ClassGroup, 'id' | 'schoolId'>,
    editingId?: string
  ) => {
    if (editingId) {
      setClasses((prev) =>
        prev.map((cls) => (cls.id === editingId ? { ...cls, ...data } : cls))
      );
      showToast(
        lang === 'ar' ? 'تم تحديث بيانات الفوج بنجاح' : 'Groupe mis à jour avec succès'
      );
    } else {
      const newClass: ClassGroup = {
        ...data,
        id: `grp-${Date.now()}`,
        schoolId: activeSchool.id,
        archived: false,
      };
      setClasses((prev) => [newClass, ...prev]);
      showToast(
        lang === 'ar' ? 'تم إنشاء الفوج الجديد بنجاح' : 'Nouveau groupe créé avec succès'
      );
    }
  };

  const handleToggleArchiveClass = (classId: string) => {
    const target = classes.find((c) => c.id === classId);
    const willArchive = !target?.archived;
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

  const handleDeleteClass = (classId: string) => {
    setClasses((prev) => prev.filter((cls) => cls.id !== classId));
    setStaff((prev) =>
      prev.map((m) => {
        const nextIds = (m.assignedGroupIds ?? (m.assignedGroupId !== 'all' ? [m.assignedGroupId] : [])).filter(
          (id) => id !== classId
        );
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
      ? `TR-${activeSchool.code}-26-${String(Date.now()).slice(-4)}`
      : undefined;
    const record: TransferRecord = {
      ...payload,
      id,
      certificateNumber: certNum,
    };
    setTransfers((prev) => [record, ...prev]);

    if (payload.type === 'intra' && payload.toClassId) {
      setStudents((prev) =>
        prev.map((st) =>
          st.id === payload.studentId ? { ...st, classId: payload.toClassId! } : st
        )
      );
      showToast(
        lang === 'ar'
          ? 'تم تحويل التلميذ إلى الفوج الجديد بنجاح'
          : 'Élève transféré vers le nouveau groupe'
      );
    } else if (payload.type === 'inter' && payload.toSchoolId && payload.toClassId) {
      const targetSchool = schools.find((s) => s.id === payload.toSchoolId);
      setStudents((prev) =>
        prev.map((st) =>
          st.id === payload.studentId
            ? {
                ...st,
                schoolId: payload.toSchoolId!,
                classId: payload.toClassId!,
                wilayaAr: targetSchool?.wilayaAr ?? st.wilayaAr,
                wilayaFr: targetSchool?.wilayaFr ?? st.wilayaFr,
              }
            : st
        )
      );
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

  const handleAddStaff = (member: Omit<StaffMember, 'id' | 'schoolId' | 'lastPaidDate'>) => {
    const groupIds =
      member.assignedGroupIds && member.assignedGroupIds.length > 0
        ? member.assignedGroupIds
        : member.assignedGroupId && member.assignedGroupId !== 'all'
        ? [member.assignedGroupId]
        : [];
    const newMember: StaffMember = {
      ...member,
      schoolId: activeSchool.id,
      employeeIdCode: member.employeeIdCode || generateNextStaffId(staff),
      id: `sf-${Date.now()}`,
      lastPaidDate: TODAY_ISO,
      assignedGroupIds: groupIds,
      assignedGroupId: groupIds[0] ?? 'all',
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
    if (activeSchool) {
      const assignedCls = classes.find((c) => c.id === newMember.assignedGroupId);
      const cred = buildStaffCredential(newMember, activeSchool, assignedCls);
      setCredentials((prev) => [cred, ...prev]);
      setActiveCredentialCard(cred);
    }
    showToast(TRANSLATIONS[lang].admin.staff.addedToast);
  };

  const handleUpdateStaff = (
    staffId: string,
    updates: Partial<Omit<StaffMember, 'id' | 'schoolId' | 'employeeIdCode'>>
  ) => {
    const existing = staff.find((m) => m.id === staffId);
    if (!existing) return;
    const nextGroupIds =
      updates.assignedGroupIds !== undefined
        ? updates.assignedGroupIds
        : existing.assignedGroupIds ?? (existing.assignedGroupId !== 'all' ? [existing.assignedGroupId] : []);
    const nextNameAr = updates.fullNameAr ?? existing.fullNameAr;
    const nextNameFr = updates.fullNameFr ?? existing.fullNameFr;

    setStaff((prev) =>
      prev.map((m) =>
        m.id === staffId
          ? {
              ...m,
              ...updates,
              employeeIdCode: m.employeeIdCode,
              assignedGroupIds: nextGroupIds,
              assignedGroupId: nextGroupIds[0] ?? 'all',
            }
          : m
      )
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
      fromSchoolId: activeSchool.id,
      fromSchoolNameAr: activeSchool.nameAr,
      fromSchoolNameFr: activeSchool.nameFr,
      fromRoleAr: member?.roleAr ?? '',
      fromRoleFr: member?.roleFr ?? '',
      fromGroupNamesAr: oldGroupNamesAr,
      fromGroupNamesFr: oldGroupNamesFr,
      toSchoolId:
        payload.type === 'intra'
          ? activeSchool.id
          : payload.isExternal
          ? undefined
          : destSchool?.id,
      toSchoolNameAr:
        payload.type === 'intra'
          ? activeSchool.nameAr
          : payload.isExternal
          ? payload.externalSchoolNameAr ?? 'مؤسسة خارجية'
          : destSchool?.nameAr ?? 'مؤسسة أخرى',
      toSchoolNameFr:
        payload.type === 'intra'
          ? activeSchool.nameFr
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
      decisionNumber: `DT-${activeSchool.code}-26-${decisionSeq}`,
    };

    setStaffTransfers((prev) => [record, ...prev]);

    if (member) {
      if (payload.type === 'intra') {
        setStaff((prev) =>
          prev.map((m) =>
            m.id === member.id
              ? {
                  ...m,
                  roleKey: payload.newRoleKey ?? m.roleKey,
                  roleAr: payload.newRoleAr ?? m.roleAr,
                  roleFr: payload.newRoleFr ?? m.roleFr,
                  assignedGroupIds: newGroupIds,
                  assignedGroupId: newGroupIds[0] ?? 'all',
                }
              : m
          )
        );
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
        setStaff((prev) =>
          prev.map((m) =>
            m.id === member.id
              ? {
                  ...m,
                  schoolId: destSchool.id,
                  assignedGroupIds: [],
                  assignedGroupId: 'all',
                  substituteStaffId: undefined,
                }
              : m.substituteStaffId === member.id
              ? { ...m, substituteStaffId: undefined }
              : m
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

  const handleAssignStaffGroups = (staffId: string, groupIds: string[]) => {
    const targetMember = staff.find((m) => m.id === staffId);
    setStaff((prev) =>
      prev.map((m) =>
        m.id === staffId
          ? {
              ...m,
              assignedGroupIds: groupIds,
              assignedGroupId: groupIds[0] ?? 'all',
            }
          : m
      )
    );
    if (targetMember && groupIds.length > 0) {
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
    showToast(
      lang === 'ar'
        ? 'تم تحديث إسناد الأفواج ومزامنة فضاء المربيات'
        : 'Groupes assignés et synchronisés avec les éducatrices'
    );
  };

  const handleUpdateHrStatus = (
    staffId: string,
    status: StaffAttendanceStatus,
    substituteStaffId?: string
  ) => {
    setStaff((prev) =>
      prev.map((m) =>
        m.id === staffId
          ? {
              ...m,
              hrStatus: status,
              substituteStaffId: status === 'active' ? undefined : substituteStaffId,
            }
          : m
      )
    );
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

  const handleAddAnnouncement = (ann: Omit<Announcement, 'id' | 'schoolId' | 'date'>) => {
    const newAnn: Announcement = {
      ...ann,
      schoolId: activeSchool.id,
      id: `ann-${Date.now()}`,
      date: TODAY_ISO,
    };
    setAnnouncements((prev) => [newAnn, ...prev]);
    showToast(TRANSLATIONS[lang].admin.announcements.publishedToast);
  };

  const handleDeleteAnnouncement = (id: string) => {
    setAnnouncements((prev) => prev.filter((a) => a.id !== id));
    showToast(TRANSLATIONS[lang].admin.announcements.deletedToast, 'info');
  };

  const handleSaveSubject = (
    data: Omit<CurriculumSubject, 'id' | 'schoolId' | 'order'>,
    editingId?: string
  ) => {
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
      return {
        ...prev,
        [activeTerm]: {
          ...termData,
          [studentId]: {
            ...(termData[studentId] ?? {}),
            [subjectId]: {
              ...(termData[studentId]?.[subjectId] ?? {}),
              ...patch,
            },
          },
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

  const handleUpdateGradeLock = (next: GradeLockConfig) => {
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

  const handleCreateDocRequest = (payload: {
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
    const schoolId = student?.schoolId ?? member?.schoolId ?? activeSchool.id;
    const req: DocumentRequest = {
      id: `dr-${Date.now()}`,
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
    setDocRequests((prev) => [req, ...prev]);
    showToast(
      lang === 'ar'
        ? 'تم إرسال طلب الوثيقة إلى إدارة المؤسسة بنجاح'
        : 'Demande envoyée à la direction avec succès'
    );
  };

  const handleFulfillDocRequest = (request: DocumentRequest) => {
    const member = request.staffId
      ? staff.find((m) => m.id === request.staffId)
      : undefined;
    const deductionAmount = member?.absenceDeduction?.amount ?? 0;
    const netSalary = member
      ? Math.max(0, member.monthlySalary - deductionAmount)
      : undefined;
    const sch = schools.find((s) => s.id === request.schoolId) ?? activeSchool;
    const refNumber = `DOC-${sch.code}-26-${String(Date.now()).slice(-4)}`;

    setDocRequests((prev) =>
      prev.map((r) =>
        r.id === request.id
          ? {
              ...r,
              status: 'fulfilled',
              fulfilledAt: TODAY_ISO,
              referenceNumber: refNumber,
              deductionAmount: member ? deductionAmount : undefined,
              netSalary,
            }
          : r
      )
    );
    showToast(
      lang === 'ar'
        ? `تم إنجاز وإرسال الوثيقة (${refNumber}) إلى حساب ${request.requesterNameAr}`
        : `Document (${refNumber}) envoyé à ${request.requesterNameFr}`
    );
  };

  const handlePublishClassGrades = (classId: string) => {
    const cls = classes.find((c) => c.id === classId);
    setPublishedClasses((prev) => ({
      ...prev,
      [classId]: {
        classId,
        publishedAt: TODAY_ISO,
        termLabelAr: `${TERM_META[activeTerm].ar} 2026/2027`,
        termLabelFr: `${TERM_META[activeTerm].fr} (2026/2027)`,
      },
    }));
    const clsName = cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : '';
    showToast(
      lang === 'ar'
        ? `تم حفظ ونشر كشوف ${TERM_META[activeTerm].ar} لأولياء أمور ${clsName} بنجاح`
        : `Bulletins (${TERM_META[activeTerm].shortFr}) publiés aux parents (${clsName})`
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
    showToast(TRANSLATIONS[lang].teacher.sentToast.replace('{name}', studentName));
  };

  const handleAcknowledgeReport = (studentId: string) => {
    setReports((prev) => {
      const existing = prev[studentId];
      if (!existing) return prev;
      return {
        ...prev,
        [studentId]: { ...existing, acknowledgedByParent: true },
      };
    });
    showToast(TRANSLATIONS[lang].parent.ackToast);
  };

  const handlePayInvoice = (
    studentId: string,
    methodAr: string,
    methodFr: string,
    transactionRef?: string
  ) => {
    const target = students.find((s) => s.id === studentId);
    if (!target) return;

    const isOnline = Boolean(transactionRef);
    const ref = transactionRef ?? `SCL-2026-12${String(Math.floor(10 + Math.random() * 89))}`;

    setStudents((prev) =>
      prev.map((st) =>
        st.id === studentId
          ? {
              ...st,
              paymentStatus: 'paid',
              lastPaymentDate: TODAY_ISO,
              paidOnline: isOnline ? true : st.paidOnline,
              paymentMethodAr: methodAr,
              paymentMethodFr: methodFr,
              paymentRef: ref,
            }
          : st
      )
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

  if (!authSession) {
    return (
      <>
        <LoginPage
          lang={lang}
          darkMode={darkMode}
          schools={schools}
          students={students}
          staff={staff}
          credentials={credentials}
          onToggleLang={handleToggleLang}
          onChangeLang={handleChangeLang}
          onToggleDarkMode={handleToggleDarkMode}
          onAuthenticate={handleAuthenticate}
        />
        <Toast toast={toast} onDismiss={() => setToast(null)} />
        <OfflineIndicator lang={lang} />
      </>
    );
  }

  const handleCloseFinancialMonth = (monthKey: string) => {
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

  return (
    <div className="relative isolate min-h-screen flex flex-col">
      <AmbientRoleBackground
        role={role}
        schoolId={activeSchool?.id}
        schoolAccent={activeSchool?.accentColor}
      />
      <TopBar
        role={role}
        onRoleChange={setRole}
        lang={lang}
        onToggleLang={handleToggleLang}
        onChangeLang={handleChangeLang}
        darkMode={darkMode}
        onToggleDarkMode={handleToggleDarkMode}
        onLogout={handleLogout}
        userName={
          lang === 'ar'
            ? authSession.displayNameAr
            : authSession.displayNameFr
        }
      />

      <main className="flex-1">
        {role !== 'superadmin' && (() => {
          const parentChildSchool =
            role === 'parent'
              ? schools.find(
                  (s) =>
                    s.id ===
                    students.find((st) => st.id === authSession.studentId)?.schoolId
                )
              : undefined;
          const userSchool = role === 'parent' ? (parentChildSchool ?? activeSchool) : activeSchool;
          if (userSchool?.status === 'suspended') {
            return (
              <SuspendedSchoolScreen
                school={userSchool}
                lang={lang}
                onLogout={handleLogout}
              />
            );
          }
          return null;
        })()}

        {role === 'superadmin' && (
          <SuperAdminDashboard
            schools={schools}
            students={students}
            superAdminSnapshots={superAdminSnapshots}
            lang={lang}
            onAddSchool={handleAddSchool}
            onApproveSchool={handleApproveSchool}
            onSuspendSchool={handleSuspendSchool}
            onDeleteSchool={handleDeleteSchool}
            onChangeSchoolPlan={handleChangeSchoolPlan}
            onOpenSchool={handleOpenSchool}
            onCloseSuperAdminMonth={handleCloseSuperAdminMonth}
          />
        )}

        {role === 'admin' && activeSchool && activeSchool.status !== 'suspended' && (
          <AdminDashboard
            schools={schools}
            activeSchool={activeSchool}
            onChangeSchool={setActiveSchoolId}
            onChangeSchoolPlan={handleRequestSchoolPlan}
            students={activeSchoolStudents}
            allStudents={students}
            classes={activeSchoolClasses}
            allClasses={classes}
            transfers={transfers}
            staffTransfers={staffTransfers}
            staff={activeSchoolStaff}
            announcements={activeSchoolAnnouncements}
            revenueSeries={INITIAL_REVENUE_SERIES}
            remindedIds={remindedIds}
            busRoutes={activeSchoolBusRoutes}
            transportAssignments={activeSchoolTransport}
            canteenMenu={activeSchoolCanteen}
            expenses={activeSchoolExpenses}
            preRegistrations={activeSchoolPreRegs}
            absenceRequests={activeSchoolAbsences}
            homework={activeSchoolHomework}
            gradesByStudent={gradesByStudent}
            curriculumSubjects={activeSchoolSubjects}
            exemptions={exemptions}
            gradebook={gradebook}
            publishedClasses={publishedClasses}
            lang={lang}
            onSaveStudent={handleSaveStudent}
            onDeleteStudent={handleDeleteStudent}
            onTogglePayment={handleTogglePayment}
            onSendReminder={handleSendReminder}
            onWhatsAppSent={handleWhatsAppSent}
            onReceiptOpened={handleReceiptOpened}
            onUpdateAttendance={handleUpdateAttendance}
            onMarkAllPresent={handleMarkAllPresent}
            onSaveAttendance={handleSaveAttendance}
            onSaveClass={handleSaveClass}
            onToggleArchiveClass={handleToggleArchiveClass}
            onDeleteClass={handleDeleteClass}
            onExecuteTransfer={handleExecuteTransfer}
            onToggleSalaryStatus={handleToggleSalaryStatus}
            onAddStaff={handleAddStaff}
            onUpdateStaff={handleUpdateStaff}
            onDeleteStaff={handleDeleteStaff}
            onExecuteStaffTransfer={handleExecuteStaffTransfer}
            onAssignStaffGroups={handleAssignStaffGroups}
            onUpdateHrStatus={handleUpdateHrStatus}
            onAddAnnouncement={handleAddAnnouncement}
            onDeleteAnnouncement={handleDeleteAnnouncement}
            onAddBusRoute={handleAddBusRoute}
            onAssignStudentRoute={handleAssignStudentRoute}
            onUpdateTransportStatus={handleUpdateTransportStatus}
            onAddExpense={handleAddExpense}
            onDeleteExpense={handleDeleteExpense}
            onApprovePreReg={handleApprovePreReg}
            onRejectPreReg={handleRejectPreReg}
            onSubmitPublicPreReg={(req) => handleSubmitPublicPreReg(req)}
            onApproveAbsence={handleApproveAbsence}
            onAddHomework={handleAddHomework}
            onDeleteHomework={handleDeleteHomework}
            onSaveSubject={handleSaveSubject}
            onReorderSubject={handleReorderSubject}
            onDeleteSubject={handleDeleteSubject}
            onAddExemption={handleAddExemption}
            onRemoveExemption={handleRemoveExemption}
            studentLogs={studentLogs}
            staffLogs={staffLogs}
            archivedMonths={activeSchoolArchivedMonths}
            onUpdateStudentDayStatus={handleUpdateStudentDayStatus}
            onLogStaffAttendance={handleLogStaffAttendance}
            onArchiveMonth={handleArchiveMonth}
            onImportStudents={handleImportStudents}
            onImportStaff={handleImportStaff}
            onImportGrades={handleImportGrades}
            onImportTransfers={handleImportTransfers}
            docRequests={activeSchoolDocRequests}
            onFulfillDocRequest={handleFulfillDocRequest}
            termGradebook={termGradebook}
            activeTerm={activeTerm}
            onChangeTerm={setActiveTerm}
            gradeLockConfig={gradeLockConfig}
            onUpdateGradeLock={handleUpdateGradeLock}
            financialSnapshots={financialSnapshots.filter(
              (s) => s.schoolId === activeSchool.id
            )}
            onCloseFinancialMonth={handleCloseFinancialMonth}
            tuitionPackages={tuitionPackages.filter(
              (p) => p.schoolId === activeSchool.id
            )}
            onUpdateTuitionPackage={handleUpdateTuitionPackage}
            adminNotifications={adminNotifications.filter(
              (n) => n.schoolId === activeSchool.id
            )}
            onMarkAllNotificationsRead={handleMarkAllNotificationsRead}
            primaryEvals={primaryEvals}
            tamazightEnabled={tamazightEnabled}
            onToggleTamazight={() => setTamazightEnabled((v) => !v)}
            onUpdatePrimaryEval={handleUpdatePrimaryEval}
            onPublishPrimaryLevelResults={handlePublishPrimaryLevelResults}
            onSaveRemedialResults={handleSaveRemedialResults}
          />
        )}

        {role === 'teacher' && activeSchool && activeSchool.status !== 'suspended' && (
          <TeacherView
            key={authSession.assignedClassId ?? activeSchool.id}
            schools={schools}
            activeSchool={activeSchool}
            onChangeSchool={setActiveSchoolId}
            classes={activeSchoolClasses.filter((c) => !c.archived)}
            students={activeSchoolStudents}
            staff={activeSchoolStaff}
            reports={reports}
            pickupPersons={pickupPersons}
            pickupLogs={activeSchoolPickupLogs}
            homework={activeSchoolHomework}
            curriculumSubjects={activeSchoolSubjects}
            exemptions={exemptions}
            gradebook={gradebook}
            publishedClasses={publishedClasses}
            hasQrPickup={hasFeature(activeSchool.plan, 'qrPickup')}
            hasGrades={hasFeature(activeSchool.plan, 'grades')}
            lang={lang}
            onSaveReport={handleSaveReport}
            onUpdateAttendance={handleUpdateAttendance}
            onVerifyPickup={handleVerifyPickup}
            onAddHomework={handleAddHomework}
            onDeleteHomework={handleDeleteHomework}
            onUpdateGradeEntry={handleUpdateGradeEntry}
            onPublishClassGrades={handlePublishClassGrades}
            initialClassId={authSession.assignedClassId}
            activeStaffId={activeSchoolStaff[0]?.id}
            docRequests={activeSchoolDocRequests}
            onRequestDocument={handleCreateDocRequest}
            termGradebook={termGradebook}
            activeTerm={activeTerm}
            onChangeTerm={setActiveTerm}
            gradeLockConfig={gradeLockConfig}
          />
        )}

        {role === 'parent' && (() => {
          const parentChildSchool = schools.find(
            (s) =>
              s.id ===
              students.find((st) => st.id === authSession.studentId)?.schoolId
          );
          return (parentChildSchool ?? activeSchool)?.status !== 'suspended';
        })() && (
          <ParentView
            key={authSession.studentId ?? 'parent-default'}
            schools={schools}
            students={students}
            classes={classes}
            reports={reports}
            announcements={announcements}
            invoiceHistory={invoiceHistory}
            busRoutes={busRoutes}
            transportAssignments={transportAssignments}
            pickupPersons={pickupPersons}
            absenceRequests={absenceRequests}
            homework={homework}
            gradesByStudent={gradesByStudent}
            curriculumSubjects={curriculumSubjects}
            exemptions={exemptions}
            gradebook={gradebook}
            publishedClasses={publishedClasses}
            portfolioItems={portfolioItems}
            lang={lang}
            onAcknowledgeReport={handleAcknowledgeReport}
            onPayInvoice={handlePayInvoice}
            onSubmitAbsence={handleSubmitAbsence}
            onReceiptOpened={handleReceiptOpened}
            onOpenPreReg={(schoolId) => setParentPreRegSchoolId(schoolId)}
            initialChildId={authSession.studentId}
            docRequests={docRequests}
            onRequestDocument={handleCreateDocRequest}
            termGradebook={termGradebook}
            activeTerm={activeTerm}
            onChangeTerm={setActiveTerm}
            primaryEvals={primaryEvals}
            tamazightEnabled={tamazightEnabled}
            parentNotifications={parentNotifications}
          />
        )}
      </main>

      <footer className="hidden md:block border-t border-indigo-200/50 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-md py-5 px-6 mt-8 no-print">
        <div className="max-w-[1440px] mx-auto flex items-center justify-between text-xs text-slate-500 font-medium">
          <span>
            © 2026 Scolify ·{' '}
            {role === 'superadmin'
              ? lang === 'ar'
                ? 'منصة متعددة المؤسسات'
                : 'Plateforme Multi-Écoles'
              : activeSchool
              ? lang === 'ar'
                ? activeSchool.nameAr
                : activeSchool.nameFr
              : ''}
          </span>
          <span>
            {lang === 'ar'
              ? 'منصة إدارة رياض الأطفال والمدارس الخاصة في الجزائر'
              : 'Plateforme SaaS pour crèches & écoles privées en Algérie'}
          </span>
        </div>
      </footer>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
      <OfflineIndicator lang={lang} />

      {parentPreRegSchoolId && (() => {
        const targetSchool = schools.find((s) => s.id === parentPreRegSchoolId) ?? activeSchool;
        return targetSchool ? (
          <PublicRegistrationModal
            open={true}
            onClose={() => setParentPreRegSchoolId(null)}
            school={targetSchool}
            classes={classes.filter((c) => c.schoolId === targetSchool.id)}
            tuitionPackages={tuitionPackages}
            lang={lang}
            onSubmit={(req) => handleSubmitPublicPreReg(req, targetSchool.id)}
          />
        ) : null;
      })()}

      <CredentialsCardModal
        credential={activeCredentialCard}
        lang={lang}
        onClose={() => setActiveCredentialCard(null)}
        onCopied={(msg) => showToast(msg)}
      />

      <WelcomeModal
        session={welcomeSession}
        school={activeSchool}
        lang={lang}
        onDismiss={() => setWelcomeSession(null)}
      />
    </div>
  );
}
