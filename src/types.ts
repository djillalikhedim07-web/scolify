export type Language = 'ar' | 'fr' | 'en';

export type UserRole = 'superadmin' | 'admin' | 'teacher' | 'parent';

export type PlanType = 'starter' | 'pro' | 'enterprise';

export type SchoolStatus = 'active' | 'expired' | 'pending_approval' | 'suspended';

export type PaymentStatus = 'paid' | 'overdue';

export type SalaryStatus = 'paid' | 'pending';

export type AttendanceStatus = 'present' | 'late' | 'absent';

export type MealConsumption = 'all' | 'half' | 'little' | 'none';

export type NapDuration = 'none' | '30m' | '1h' | '1h30' | '2h';

export type NapQuality = 'calm' | 'restless';

export type MoodType = 'happy' | 'energetic' | 'calm' | 'tired';

export type EducationalStageScope = 'kindergarten_only' | 'primary_only' | 'both';

export interface School {
  id: string;
  nameAr: string;
  nameFr: string;
  shortNameAr: string;
  shortNameFr: string;
  code: string;
  wilayaAr: string;
  wilayaFr: string;
  addressAr: string;
  addressFr: string;
  phone: string;
  directorAr: string;
  directorFr: string;
  plan: PlanType;
  pendingPlan?: PlanType;
  requestedPlanAt?: string;
  monthlySaaSFee: number;
  status: SchoolStatus;
  renewalDate: string;
  accentColor: 'navy' | 'teal' | 'amber' | 'slate';
  educationalStage?: EducationalStageScope;
  baselineOtherStudents: number;
  baselineOtherGroups: number;
  baselineOtherPresent: number;
  baselineOtherRevenue: number;
  revenueMultiplier: number;
}

export type ContractType = 'permanent' | 'fixed' | 'intern';

export type StaffAttendanceStatus = 'active' | 'leave' | 'absent';

export type StaffRoleKey =
  | 'educator'
  | 'teacher'
  | 'accountant'
  | 'driver'
  | 'cleaner'
  | 'guard'
  | 'pedagogical_director'
  | 'admin_staff';

export type TransferType = 'intra' | 'inter';

export interface TransferRecord {
  id: string;
  studentId: string;
  type: TransferType;
  date: string;
  fromSchoolId: string;
  fromSchoolNameAr: string;
  fromSchoolNameFr: string;
  fromClassId: string;
  fromClassNameAr: string;
  fromClassNameFr: string;
  toSchoolId?: string;
  toSchoolNameAr: string;
  toSchoolNameFr: string;
  toClassId?: string;
  toClassNameAr?: string;
  toClassNameFr?: string;
  isExternal?: boolean;
  reasonAr: string;
  reasonFr: string;
  certificateNumber?: string;
}

export interface StaffTransferRecord {
  id: string;
  staffId: string;
  employeeIdCode: string;
  staffNameAr: string;
  staffNameFr: string;
  type: TransferType;
  date: string;
  fromSchoolId: string;
  fromSchoolNameAr: string;
  fromSchoolNameFr: string;
  fromRoleAr: string;
  fromRoleFr: string;
  fromGroupNamesAr: string;
  fromGroupNamesFr: string;
  toSchoolId?: string;
  toSchoolNameAr: string;
  toSchoolNameFr: string;
  toRoleAr?: string;
  toRoleFr?: string;
  toGroupNamesAr?: string;
  toGroupNamesFr?: string;
  isExternal?: boolean;
  reasonAr: string;
  reasonFr: string;
  decisionNumber: string;
}

export interface ClassGroup {
  id: string;
  schoolId: string;
  nameAr: string;
  nameFr: string;
  ageRangeAr: string;
  ageRangeFr: string;
  teacherAr: string;
  teacherFr: string;
  room: string;
  capacity: number;
  monthlyFee: number;
  accentColor: 'navy' | 'teal' | 'amber' | 'slate';
  archived?: boolean;
  educationLevelAr?: string;
  educationLevelFr?: string;
  primaryLevel?: PrimaryLevelCode;
  hasTamazight?: boolean;
  arabicTeacherId?: string;
  arabicTeacherAr?: string;
  arabicTeacherFr?: string;
  peTeacherId?: string;
  peTeacherAr?: string;
  peTeacherFr?: string;
  foreignLangTeacherId?: string;
  foreignLangTeacherAr?: string;
  foreignLangTeacherFr?: string;
}

export interface StaffMember {
  id: string;
  employeeIdCode?: string;
  schoolId: string;
  fullNameAr: string;
  fullNameFr: string;
  roleAr: string;
  roleFr: string;
  roleKey?: StaffRoleKey;
  assignedGroupId: string | 'all';
  assignedGroupIds?: string[];
  phone: string;
  email: string;
  nationalId?: string;
  hireDate?: string;
  contractType?: ContractType;
  hrStatus?: StaffAttendanceStatus;
  substituteStaffId?: string;
  monthlySalary: number;
  absenceDeduction?: {
    days: number;
    dailyRate: number;
    amount: number;
    reasonAr?: string;
    reasonFr?: string;
    updatedAt: string;
  };
  salaryStatus: SalaryStatus;
  lastPaidDate: string;
  experienceYears: number;
  tone: 'navy' | 'teal' | 'amber' | 'slate';
}

export interface Student {
  id: string;
  schoolIdCode?: string;
  schoolId: string;
  fullNameAr: string;
  fullNameFr: string;
  ageYears: number;
  birthDate?: string;
  classId: string;
  parentNameAr: string;
  parentNameFr: string;
  parentPhone: string;
  parentEmail: string;
  monthlyFee: number;
  paymentStatus: PaymentStatus;
  lastPaymentDate: string;
  enrollmentDate: string;
  attendance: AttendanceStatus;
  checkInTime: string;
  avatarUrl?: string;
  allergiesAr?: string;
  allergiesFr?: string;
  wilayaAr: string;
  wilayaFr: string;
  educationLevelAr?: string;
  educationLevelFr?: string;
  tuitionPackageId?: string;
  paidOnline?: boolean;
  paymentMethodAr?: string;
  paymentMethodFr?: string;
  paymentRef?: string;
}

export interface DailyReport {
  studentId: string;
  date: string;
  sentAt: string;
  breakfast: MealConsumption;
  lunch: MealConsumption;
  snack: MealConsumption;
  napDuration: NapDuration;
  napQuality: NapQuality;
  activities: string[];
  customActivity?: string;
  mood: MoodType;
  noteAr: string;
  noteFr: string;
  activityPhotoUrl?: string;
  activityPhotoCaptionAr?: string;
  activityPhotoCaptionFr?: string;
  acknowledgedByParent?: boolean;
  sent: boolean;
}

export interface Announcement {
  id: string;
  schoolId: string;
  titleAr: string;
  titleFr: string;
  bodyAr: string;
  bodyFr: string;
  date: string;
  category: 'event' | 'meeting' | 'health' | 'notice';
  targetGroupId: string | 'all';
}

export interface RevenuePoint {
  monthKey: string;
  labelAr: string;
  labelFr: string;
  collected: number;
  pending: number;
  studentsCount: number;
}

export interface InvoiceRecord {
  id: string;
  studentId: string;
  invoiceNumber: string;
  monthLabelAr: string;
  monthLabelFr: string;
  amount: number;
  dueDate: string;
  paidDate?: string;
  status: PaymentStatus;
  methodAr?: string;
  methodFr?: string;
  paidOnline?: boolean;
  transactionRef?: string;
  packageNameAr?: string;
  packageNameFr?: string;
}

export interface ActivityPhotoPreset {
  id: string;
  url: string;
  captionAr: string;
  captionFr: string;
}

export type TransportStatus = 'waiting' | 'boarded' | 'arrived';

export interface BusRoute {
  id: string;
  schoolId: string;
  nameAr: string;
  nameFr: string;
  driverAr: string;
  driverFr: string;
  driverPhone: string;
  plateNumber: string;
  neighborhoodsAr: string;
  neighborhoodsFr: string;
  departureTime: string;
  arrivalTime: string;
}

export interface StudentTransportAssignment {
  studentId: string;
  schoolId: string;
  routeId: string | null;
  status: TransportStatus;
  updatedAt: string;
}

export interface CanteenDayPlan {
  id: string;
  schoolId: string;
  dayKey: 'sun' | 'mon' | 'tue' | 'wed' | 'thu';
  dayAr: string;
  dayFr: string;
  breakfastAr: string;
  breakfastFr: string;
  lunchAr: string;
  lunchFr: string;
  snackAr: string;
  snackFr: string;
  allergens: ('gluten' | 'nuts' | 'lactose' | 'eggs')[];
}

export type ExpenseCategory = 'rent' | 'utilities' | 'salaries' | 'supplies' | 'other';

export interface ExpenseRecord {
  id: string;
  schoolId: string;
  category: ExpenseCategory;
  titleAr: string;
  titleFr: string;
  amount: number;
  date: string;
}

export type PreRegStatus = 'pending' | 'approved' | 'rejected';

export interface PreRegistrationRequest {
  id: string;
  schoolId: string;
  childNameAr: string;
  childNameFr: string;
  ageYears: number;
  preferredGroupId: string;
  parentNameAr: string;
  parentNameFr: string;
  parentPhone: string;
  allergiesAr?: string;
  noteAr?: string;
  submittedAt: string;
  status: PreRegStatus;
  educationLevelAr?: string;
  educationLevelFr?: string;
  tuitionPackageId?: string;
  quotedMonthlyFee?: number;
  paidOnline?: boolean;
  paymentRef?: string;
  paymentMethod?: EPaymentMethod;
}

export interface PickupPerson {
  id: string;
  nameAr: string;
  nameFr: string;
  relationAr: string;
  relationFr: string;
  phone: string;
  nationalIdLast4: string;
}

export interface PickupVerificationLog {
  id: string;
  studentId: string;
  schoolId: string;
  personNameAr: string;
  personNameFr: string;
  relationAr: string;
  relationFr: string;
  verifiedAt: string;
}

export interface AbsenceRequest {
  id: string;
  studentId: string;
  schoolId: string;
  date: string;
  reasonAr: string;
  reasonFr: string;
  status: 'pending' | 'approved';
  createdAt: string;
}

export type AttachmentFormat = 'pdf' | 'image' | 'docx' | 'audio' | 'video';

export interface HomeworkAttachment {
  id: string;
  name: string;
  format: AttachmentFormat;
  sizeLabel: string;
  mimeType: string;
  url: string;
  isDemoPreview?: boolean;
}

export interface HomeworkItem {
  id: string;
  schoolId: string;
  classId: string;
  subjectAr: string;
  subjectFr: string;
  titleAr: string;
  titleFr: string;
  descriptionAr: string;
  descriptionFr: string;
  dueDate: string;
  createdAt: string;
  attachments?: HomeworkAttachment[];
}

export type EvaluationMode = 'numeric10' | 'numeric20' | 'qualitative';

export type QualitativeRating = 'excellent' | 'very_good' | 'developing';

export interface PrimaryDomainDef {
  id: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
}

export interface CurriculumSubject {
  id: string;
  schoolId: string;
  classId: string;
  subjectCode?: string;
  nameAr: string;
  nameFr: string;
  coefficient: number;
  evaluationMode: EvaluationMode;
  assessmentMode?: PrimaryAssessmentMode;
  caDomains?: PrimaryDomainDef[];
  order: number;
}

export interface SubjectExemption {
  id: string;
  studentId: string;
  subjectId: string;
  reasonAr: string;
  reasonFr: string;
}

export interface GradeEntry {
  score?: number; // out of 10 or 20 according to subject.evaluationMode
  qualitative?: QualitativeRating;
  remarkAr?: string;
  remarkFr?: string;
}

export type TermKey = 't1' | 't2' | 't3';

export interface GradeLockConfig {
  locked: boolean;
  deadlineDate: string; // YYYY-MM-DD
}

export type DocumentRequestType =
  | 'work_certificate'
  | 'monthly_payslip'
  | 'annual_payslip'
  | 'school_certificate';

export interface DocumentRequest {
  id: string;
  schoolId: string;
  requesterRole: 'teacher' | 'parent';
  requesterNameAr: string;
  requesterNameFr: string;
  docType: DocumentRequestType;
  staffId?: string;
  studentId?: string;
  monthKey?: string;
  note?: string;
  status: 'pending' | 'fulfilled';
  createdAt: string;
  fulfilledAt?: string;
  referenceNumber?: string;
  deductionAmount?: number;
  netSalary?: number;
}

export interface PublishedClassMeta {
  classId: string;
  publishedAt: string;
  termLabelAr: string;
  termLabelFr: string;
}

export interface PublishedStudentReportMeta {
  studentId: string;
  classId: string;
  term: TermKey;
  publishedAt: string;
  termLabelAr: string;
  termLabelFr: string;
  publishedByAr?: string;
  publishedByFr?: string;
}

export interface GradeSubmissionMeta {
  classId: string;
  term: TermKey;
  submittedAt: string;
  submittedByAr: string;
  submittedByFr: string;
}

export interface GradeSubject {
  id: string;
  subjectAr: string;
  subjectFr: string;
  coefficient: number;
  score: number; // out of 20 (or 10 scaled to 20)
  remarkAr: string;
  remarkFr: string;
}

export interface PortfolioItem {
  id: string;
  studentId: string;
  titleAr: string;
  titleFr: string;
  categoryAr: string;
  categoryFr: string;
  date: string;
  imageUrl: string;
  noteAr: string;
  noteFr: string;
}

export type StudentDayStatus = 'present' | 'late' | 'excused' | 'unexcused';

export type StaffDayStatus = 'present' | 'late' | 'leave' | 'absent';

export interface StudentDayLogEntry {
  date: string; // YYYY-MM-DD
  status: StudentDayStatus;
  checkIn?: string;
  noteAr?: string;
  noteFr?: string;
}

export interface StaffDayLogEntry {
  date: string; // YYYY-MM-DD
  status: StaffDayStatus;
  checkIn?: string;
  checkOut?: string;
  lateMinutes?: number;
  noteAr?: string;
  noteFr?: string;
}

export interface AcademicMonthMeta {
  key: string; // YYYY-MM
  academicYear: string; // e.g., '2026/2027'
  monthNum: number; // 1-12
  labelAr: string;
  labelFr: string;
  shortAr: string;
  shortFr: string;
  workingDays: number;
  isCurrent?: boolean;
}

export interface ArchivedMonthRecord {
  id: string;
  schoolId: string;
  academicYear: string;
  monthKey: string;
  closedAt: string;
  closedByAr: string;
  closedByFr: string;
  noteAr?: string;
  noteFr?: string;
}

export interface AuthSession {
  userId: string;
  role: UserRole;
  displayNameAr: string;
  displayNameFr: string;
  identifier: string; // email, username, or phone
  schoolId?: string;
  assignedClassId?: string;
  studentId?: string;
  rememberMe: boolean;
  loginAt: string;
}

export interface UserCredentialRecord {
  id: string;
  role: UserRole;
  displayNameAr: string;
  displayNameFr: string;
  username: string;
  phone?: string;
  tempPassword: string;
  schoolId: string;
  schoolNameAr: string;
  schoolNameFr: string;
  schoolCode: string;
  subtitleAr: string;
  subtitleFr: string;
  assignedClassId?: string;
  studentId?: string;
  createdAt: string;
}

export interface MonthlyStaffPayrollSnapshot {
  staffId: string;
  employeeIdCode: string;
  fullNameAr: string;
  fullNameFr: string;
  roleAr: string;
  roleFr: string;
  baseSalary: number;
  deductionDays: number;
  deductionAmount: number;
  netSalary: number;
  salaryStatus: SalaryStatus;
  paidDate: string;
}

export interface MonthlyFinancialSnapshot {
  id: string;
  schoolId: string;
  monthKey: string; // YYYY-MM
  labelAr: string;
  labelFr: string;
  closedAt: string;
  locked: true;
  paidTuition: number;
  totalExpenses: number;
  totalNetPayroll: number;
  netProfit: number;
  studentCount: number;
  expensesBreakdown: {
    id: string;
    category: ExpenseCategory;
    titleAr: string;
    titleFr: string;
    amount: number;
    date: string;
  }[];
  staffPayroll: MonthlyStaffPayrollSnapshot[];
}

export interface SuperAdminMonthlySnapshot {
  id: string;
  monthKey: string; // YYYY-MM
  labelAr: string;
  labelFr: string;
  closedAt: string;
  locked: true;
  totalSchools: number;
  totalStudents: number;
  totalMRR: number;
  schoolBreakdown: {
    schoolId: string;
    nameAr: string;
    nameFr: string;
    wilayaAr: string;
    wilayaFr: string;
    plan: PlanType;
    status: SchoolStatus;
    monthlySaaSFee: number;
    studentCount: number;
  }[];
}

export type EPaymentMethod = 'edahabia' | 'cib';

export interface TuitionPackage {
  id: string;
  schoolId: string;
  code: 'basic' | 'canteen' | 'all_inclusive';
  nameAr: string;
  nameFr: string;
  nameEn: string;
  descAr: string;
  descFr: string;
  descEn: string;
  includesTuition: boolean;
  includesCanteen: boolean;
  includesTransport: boolean;
  monthlyPrice: number;
  termPrice: number;
  active: boolean;
}

export interface AdminNotification {
  id: string;
  schoolId: string;
  type: 'epayment' | 'registration' | 'info' | 'academic_result' | 'grade_submission';
  titleAr: string;
  titleFr: string;
  titleEn: string;
  bodyAr: string;
  bodyFr: string;
  bodyEn: string;
  amount?: number;
  reference?: string;
  createdAt: string;
  read: boolean;
}

export type PrimaryLevelCode = '1ap' | '2ap' | '3ap' | '4ap' | '5ap';

export type PrimaryAssessmentMode =
  | 'ca_and_exam'
  | 'exam_only'
  | 'ca_only'
  | 'descriptive_only';

export type MasteryGrade = 'أ' | 'ب' | 'ج' | 'د';

export type PrimaryDecision =
  | 'mastery_only'
  | 'promoted'
  | 'remedial'
  | 'retained'
  | 'promoted_after_remedial';

export interface PrimaryCompetency5AP {
  statusAr: string;
  statusFr: string;
  statusEn: string;
  masteredCount: number;
  totalCount: number;
  noteAr?: string;
}

export interface PrimaryStudentEval {
  studentId: string;
  schoolId: string;
  level: PrimaryLevelCode;
  masteryByTerm: Record<TermKey, Record<string, MasteryGrade>>;
  scoresByTerm: Record<TermKey, Record<string, number>>;
  caScoresByTerm?: Record<TermKey, Record<string, number>>;
  caDomainScoresByTerm?: Record<TermKey, Record<string, Record<string, number>>>;
  examScoresByTerm?: Record<TermKey, Record<string, number>>;
  englishT1Remark?: string;
  absenceHoursByTerm: Record<TermKey, number>;
  generalRemarkByTerm: Record<TermKey, string>;
  generalRemarkManualByTerm?: Partial<Record<TermKey, boolean>>;
  exemptSubjectIds: string[];
  remedialScores: Record<string, number>;
  competency5ap?: PrimaryCompetency5AP;
  teacherSubmittedTerms?: Partial<
    Record<TermKey, { submittedAt: string; submittedByAr?: string; submittedByFr?: string }>
  >;
  publishedMetaByTerm?: Partial<
    Record<TermKey, { publishedAt: string; publishedByAr?: string; publishedByFr?: string }>
  >;
  publishedTerms: Partial<Record<TermKey, boolean>>;
  publishedFinal?: boolean;
}

export interface ParentNotification {
  id: string;
  schoolId: string;
  studentId: string;
  type: 'term_result' | 'annual_result' | 'remedial_alert' | 'post_remedial';
  titleAr: string;
  titleFr: string;
  titleEn: string;
  bodyAr: string;
  bodyFr: string;
  bodyEn: string;
  term?: TermKey;
  annualAverage?: number;
  decision?: PrimaryDecision;
  remedialSubjectsAr?: string[];
  createdAt: string;
  read: boolean;
}
