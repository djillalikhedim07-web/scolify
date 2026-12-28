import { supabase, isSupabaseConfigured } from './supabase';
import type {
  Announcement,
  ClassGroup,
  DailyReport,
  DocumentRequest,
  DocumentRequestType,
  EducationalStageScope,
  GradeEntry,
  GradeLockConfig,
  HomeworkItem,
  MonthlyFinancialSnapshot,
  PlanType,
  PrimaryDecision,
  PrimaryLevelCode,
  PrimaryStudentEval,
  School,
  SchoolStatus,
  StaffAttendanceStatus,
  StaffDayLogEntry,
  StaffMember,
  StaffTransferRecord,
  Student,
  StudentDayLogEntry,
  StudentDayStatus,
  TermKey,
  TransferRecord,
  TuitionPackage,
  UserCredentialRecord,
  UserRole,
} from '../types';
import {
  computePrimaryAnnualOutcome,
  computePrimaryTermResult,
} from '../data/algerianPrimaryRules';
import { getStaffOfficialId, getStudentOfficialId } from '../utils/officialIds';
import { getFinanceMonthLabel } from '../data/financialArchiveData';

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const ACADEMIC_YEAR = '2026/2027';

export interface DbResult<T = null> {
  data: T | null;
  error: string | null;
}

// Deterministic 128-bit UUID generator (pure JS, sync, RFC-4122 formatted)
export function toStableUuid(rawId: string | undefined | null): string {
  const input = `scolify:${rawId ?? 'default'}`;
  if (rawId && UUID_REGEX.test(rawId)) return rawId.toLowerCase();

  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  let h3 = 0x9e3779b9;
  let h4 = 0x85ebca6b;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193);
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b);
    h3 = Math.imul(h3 ^ (ch * 31 + i), 0xc2b2ae35);
    h4 = Math.imul(h4 ^ ((ch << 3) ^ i), 0x27d4eb2f);
  }

  h1 = (h1 ^ (h1 >>> 16)) >>> 0;
  h2 = (h2 ^ (h2 >>> 13)) >>> 0;
  h3 = (h3 ^ (h3 >>> 16)) >>> 0;
  h4 = (h4 ^ (h4 >>> 15)) >>> 0;

  const p1 = h1.toString(16).padStart(8, '0');
  const p2 = ((h2 >>> 16) & 0xffff).toString(16).padStart(4, '0');
  const p3 = (0x4000 | (h2 & 0x0fff)).toString(16).padStart(4, '0');
  const p4 = (0x8000 | ((h3 >>> 16) & 0x3fff)).toString(16).padStart(4, '0');
  const p5 = (h3 & 0xffff).toString(16).padStart(4, '0') + h4.toString(16).padStart(8, '0');

  return `${p1}-${p2}-${p3}-${p4}-${p5}`;
}

// ---------------------------------------------------------------------------
// Enum Converters (100% verified against live Supabase CHECK constraints)
// ---------------------------------------------------------------------------

function toDbStageScope(scope?: EducationalStageScope): 'kindergarten' | 'primary' | 'both' {
  if (scope === 'kindergarten_only') return 'kindergarten';
  if (scope === 'primary_only') return 'primary';
  return 'both';
}

function fromDbStageScope(dbScope?: string | null): EducationalStageScope {
  if (dbScope === 'kindergarten' || dbScope === 'kindergarten_only') return 'kindergarten_only';
  if (dbScope === 'primary' || dbScope === 'primary_only') return 'primary_only';
  return 'both';
}

function toDbSchoolStatus(status?: SchoolStatus): 'active' | 'pending' | 'suspended' {
  if (status === 'pending_approval') return 'pending';
  if (status === 'suspended' || status === 'expired') return 'suspended';
  return 'active';
}

function fromDbSchoolStatus(dbStatus?: string | null, fallback?: SchoolStatus): SchoolStatus {
  if (dbStatus === 'pending') return 'pending_approval';
  if (dbStatus === 'suspended') return fallback === 'expired' ? 'expired' : 'suspended';
  return 'active';
}

function toDbRole(role: UserRole): 'super_admin' | 'school_admin' | 'educator' | 'parent' {
  if (role === 'superadmin') return 'super_admin';
  if (role === 'admin') return 'school_admin';
  if (role === 'teacher') return 'educator';
  return 'parent';
}

// Verified CHECK constraint: staff_status_check allows ('active', 'on_leave', 'absent')
function toDbStaffStatus(status?: StaffAttendanceStatus | string): 'active' | 'on_leave' | 'absent' {
  if (status === 'leave' || status === 'on_leave') return 'on_leave';
  if (status === 'absent') return 'absent';
  return 'active';
}

function fromDbStaffStatus(dbStatus?: string | null): StaffAttendanceStatus {
  if (dbStatus === 'on_leave' || dbStatus === 'leave') return 'leave';
  if (dbStatus === 'absent') return 'absent';
  return 'active';
}

function toDbPaymentStatus(status?: string): 'paid' | 'pending' | 'overdue' {
  if (status === 'paid') return 'paid';
  if (status === 'pending') return 'pending';
  return 'overdue';
}

function toDbAttendanceStatus(
  status?: string
): 'present' | 'late' | 'leave' | 'absent_excused' | 'absent_unexcused' {
  if (status === 'present') return 'present';
  if (status === 'late') return 'late';
  if (status === 'leave') return 'leave';
  if (status === 'excused' || status === 'absent_excused') return 'absent_excused';
  return 'absent_unexcused';
}

function fromDbStudentAttendanceStatus(dbStatus?: string | null): StudentDayStatus {
  if (dbStatus === 'present') return 'present';
  if (dbStatus === 'late') return 'late';
  if (dbStatus === 'absent_excused') return 'excused';
  return 'unexcused';
}

function fromDbStaffAttendanceStatus(
  dbStatus?: string | null
): StaffDayLogEntry['status'] {
  if (dbStatus === 'present') return 'present';
  if (dbStatus === 'late') return 'late';
  if (dbStatus === 'leave') return 'leave';
  return 'absent';
}

function toDbDocRequesterRole(role: string): 'educator' | 'parent' {
  return role === 'parent' ? 'parent' : 'educator';
}

function toDbDocStatus(status: string): 'pending' | 'approved' | 'rejected' {
  if (status === 'fulfilled' || status === 'approved') return 'approved';
  if (status === 'rejected') return 'rejected';
  return 'pending';
}

function fromDbDocStatus(status?: string | null): DocumentRequest['status'] {
  return status === 'approved' || status === 'fulfilled' ? 'fulfilled' : 'pending';
}

function termToTrimester(term: TermKey): 1 | 2 | 3 {
  if (term === 't2') return 2;
  if (term === 't3') return 3;
  return 1;
}

function trimesterToTerm(tri?: number | null): TermKey {
  if (tri === 2) return 't2';
  if (tri === 3) return 't3';
  return 't1';
}

function safeIsoDate(input?: string | null): string | null {
  if (!input) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(input)) return input;
  const parsed = new Date(input);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString().slice(0, 10);
}

function inferAgeFromBirthDate(birthDate?: string | null, fallback = 6): number {
  if (!birthDate) return fallback;
  const year = Number(birthDate.slice(0, 4));
  if (!Number.isFinite(year) || year < 2005 || year > 2026) return fallback;
  return Math.max(1, 2026 - year);
}

function inferClassLevelCode(cls: ClassGroup): string {
  if (cls.primaryLevel) return cls.primaryLevel;
  const hay = `${cls.educationLevelAr ?? ''} ${cls.educationLevelFr ?? ''} ${cls.nameAr} ${cls.nameFr}`.toLowerCase();
  if (hay.includes('1ap') || hay.includes('الأولى ابتدائي')) return '1ap';
  if (hay.includes('2ap') || hay.includes('الثانية ابتدائي')) return '2ap';
  if (hay.includes('3ap') || hay.includes('الثالثة ابتدائي')) return '3ap';
  if (hay.includes('4ap') || hay.includes('الرابعة ابتدائي')) return '4ap';
  if (hay.includes('5ap') || hay.includes('الخامسة ابتدائي')) return '5ap';
  if (hay.includes('رضّع') || hay.includes('crèche') || hay.includes('creche')) return 'creche';
  if (hay.includes('الصغير') || hay.includes('petite')) return 'ps';
  if (hay.includes('الكبير') || hay.includes('تحضيري') || hay.includes('grande') || hay.includes('préscolaire')) return 'gs';
  return 'ms';
}

function ensureUniqueMatricules<T>(
  items: T[],
  getCode: (item: T) => string,
  getId: (item: T) => string
): Map<string, string> {
  const used = new Set<string>();
  const map = new Map<string, string>();
  items.forEach((item, idx) => {
    const id = getId(item);
    let code = (getCode(item) || `ID-${idx + 1}`).trim();
    if (used.has(code)) {
      const suffix = id.replace(/[^a-zA-Z0-9]/g, '').slice(-3).toUpperCase() || String(idx + 1);
      code = `${code}-${suffix}`;
      let bump = 2;
      while (used.has(code)) {
        code = `${code}${bump}`;
        bump += 1;
      }
    }
    used.add(code);
    map.set(id, code);
  });
  return map;
}

// ---------------------------------------------------------------------------
// Row Serializers (App Model -> Verified Supabase Table Row)
// ---------------------------------------------------------------------------

function buildTuitionPackagesJson(packages?: TuitionPackage[]) {
  const findPrice = (code: 'basic' | 'canteen' | 'all_inclusive', fallback: number) =>
    packages?.find((p) => p.code === code)?.monthlyPrice ?? fallback;
  return {
    basic: findPrice('basic', 6000),
    canteen: findPrice('canteen', 9500),
    all_inclusive: findPrice('all_inclusive', 12000),
  };
}

export function serializeSchool(
  school: School,
  opts?: {
    hasTamazight?: boolean;
    gradeLock?: GradeLockConfig;
    tuitionPackages?: TuitionPackage[];
    includeId?: boolean;
  }
) {
  const row = {
    name: school.nameAr || school.nameFr || 'مدرسة',
    wilaya: school.wilayaAr || school.wilayaFr || 'الجزائر',
    stage_scope: toDbStageScope(school.educationalStage),
    package_tier: (['starter', 'pro', 'enterprise'].includes(school.plan)
      ? school.plan
      : 'pro') as PlanType,
    subscription_status: toDbSchoolStatus(school.status),
    monthly_fee_dzd: Number(school.monthlySaaSFee) || 0,
    theme_color: school.accentColor || 'navy',
    has_tamazight: opts?.hasTamazight ?? false,
    grade_entry_locked: opts?.gradeLock?.locked ?? false,
    grade_deadline: safeIsoDate(opts?.gradeLock?.deadlineDate),
    tuition_packages: buildTuitionPackagesJson(opts?.tuitionPackages),
  };
  if (opts?.includeId === false) return row;
  return { id: toStableUuid(school.id), ...row };
}

export function serializeClass(cls: ClassGroup) {
  return {
    id: toStableUuid(cls.id),
    school_id: toStableUuid(cls.schoolId),
    name: cls.nameAr || cls.nameFr,
    level_code: inferClassLevelCode(cls),
    room_number: cls.room || null,
    max_capacity: Number(cls.capacity) || 20,
    arabic_teacher_id: cls.arabicTeacherId ? toStableUuid(cls.arabicTeacherId) : null,
    pe_teacher_id: cls.peTeacherId ? toStableUuid(cls.peTeacherId) : null,
    foreign_teacher_id: cls.foreignLangTeacherId ? toStableUuid(cls.foreignLangTeacherId) : null,
    is_archived: Boolean(cls.archived),
  };
}

export function serializeStaff(member: StaffMember, matriculeOverride?: string) {
  return {
    id: toStableUuid(member.id),
    school_id: toStableUuid(member.schoolId),
    employee_matricule: matriculeOverride ?? getStaffOfficialId(member),
    full_name: member.fullNameAr || member.fullNameFr,
    role_rank: member.roleKey || member.roleAr || 'educator',
    phone: member.phone || null,
    cin: member.nationalId || null,
    hire_date: safeIsoDate(member.hireDate) || new Date().toISOString().slice(0, 10),
    contract_type: member.contractType || 'محدد المدة',
    base_salary_dzd: Number(member.monthlySalary) || 30000,
    assigned_class_id:
      member.assignedGroupId && member.assignedGroupId !== 'all'
        ? toStableUuid(member.assignedGroupId)
        : null,
    status: toDbStaffStatus(member.hrStatus),
    substitute_staff_id: member.substituteStaffId ? toStableUuid(member.substituteStaffId) : null,
    transfer_history: [],
  };
}

export function serializeStudent(
  student: Student,
  opts?: {
    matriculeOverride?: string;
    exemptSubjectIds?: string[];
    transferHistory?: TransferRecord[];
  }
) {
  return {
    id: toStableUuid(student.id),
    school_id: toStableUuid(student.schoolId),
    class_id: student.classId ? toStableUuid(student.classId) : null,
    student_matricule: opts?.matriculeOverride ?? getStudentOfficialId(student),
    full_name: student.fullNameAr || student.fullNameFr,
    birth_date: safeIsoDate(student.birthDate),
    parent_name: student.parentNameAr || student.parentNameFr || 'ولي الأمر',
    parent_phone: student.parentPhone || '0550000000',
    tuition_package: student.tuitionPackageId || 'basic',
    monthly_amount_dzd: Number(student.monthlyFee) || 0,
    payment_status: toDbPaymentStatus(student.paymentStatus),
    food_allergies: student.allergiesAr || student.allergiesFr || null,
    bus_line: null,
    bus_status: 'waiting',
    exempt_subjects: opts?.exemptSubjectIds ?? [],
    transfer_history: opts?.transferHistory ?? [],
  };
}

export function serializeProfile(cred: UserCredentialRecord) {
  return {
    id: toStableUuid(cred.id),
    school_id: cred.schoolId ? toStableUuid(cred.schoolId) : null,
    full_name: cred.displayNameAr || cred.displayNameFr,
    role: toDbRole(cred.role),
    username: cred.username || cred.id,
    phone: cred.phone || null,
    temp_password: cred.tempPassword || null,
    is_active: true,
  };
}

export function serializePrimaryGradeTermRow(
  evalRec: PrimaryStudentEval,
  classId: string,
  term: TermKey,
  tamazightEnabled: boolean
) {
  const trimester = termToTrimester(term);
  const termResult = computePrimaryTermResult(evalRec.level, term, evalRec, tamazightEnabled);
  const annual =
    evalRec.level === '1ap'
      ? null
      : computePrimaryAnnualOutcome(evalRec.level, evalRec, tamazightEnabled);

  return {
    id: toStableUuid(`pgrade:${evalRec.studentId}:${term}:${ACADEMIC_YEAR}`),
    school_id: toStableUuid(evalRec.schoolId),
    student_id: toStableUuid(evalRec.studentId),
    class_id: toStableUuid(classId),
    academic_year: ACADEMIC_YEAR,
    trimester,
    scores_data: {
      kind: 'primary',
      level: evalRec.level,
      scores: evalRec.scoresByTerm?.[term] ?? {},
      caScores: evalRec.caScoresByTerm?.[term] ?? {},
      caDomainScores: evalRec.caDomainScoresByTerm?.[term] ?? {},
      examScores: evalRec.examScoresByTerm?.[term] ?? {},
      mastery: evalRec.masteryByTerm?.[term] ?? {},
      englishT1Remark: term === 't1' ? evalRec.englishT1Remark : undefined,
      generalRemarkManual: evalRec.generalRemarkManualByTerm?.[term] ?? false,
      teacherSubmitted: evalRec.teacherSubmittedTerms?.[term] ?? null,
      publishedMeta: evalRec.publishedMetaByTerm?.[term] ?? null,
      publishedFinal: Boolean(evalRec.publishedFinal),
      competency5ap: evalRec.competency5ap ?? null,
      exemptSubjectIds: evalRec.exemptSubjectIds ?? [],
    },
    remedial_scores: evalRec.remedialScores ?? {},
    term_average: evalRec.level === '1ap' ? null : termResult.average ?? null,
    annual_average: annual?.postRemedialAverage ?? annual?.annualAverage ?? null,
    promotion_decision:
      evalRec.level === '1ap' ? 'mastery_only' : annual?.finalDecision ?? null,
    general_remark: evalRec.generalRemarkByTerm?.[term] ?? null,
    absence_hours: Number(evalRec.absenceHoursByTerm?.[term] ?? 0),
    is_published_to_parent: Boolean(evalRec.publishedTerms?.[term]),
    updated_at: new Date().toISOString(),
  };
}

export function serializeDocRequest(req: DocumentRequest) {
  const requesterRawId = req.staffId || req.studentId || `${req.schoolId}-${req.requesterRole}`;
  return {
    id: toStableUuid(req.id),
    school_id: toStableUuid(req.schoolId),
    requester_role: toDbDocRequesterRole(req.requesterRole),
    requester_id: toStableUuid(requesterRawId),
    student_id: req.studentId ? toStableUuid(req.studentId) : null,
    doc_type: req.docType,
    status: toDbDocStatus(req.status),
  };
}

export function serializeFinancialSnapshot(snap: MonthlyFinancialSnapshot) {
  return {
    id: toStableUuid(snap.id),
    school_id: toStableUuid(snap.schoolId),
    month_key: snap.monthKey,
    total_income_dzd: Number(snap.paidTuition) || 0,
    total_expenses_dzd: Number(snap.totalExpenses) || 0,
    total_payroll_dzd: Number(snap.totalNetPayroll) || 0,
    net_profit_dzd: Number(snap.netProfit) || 0,
    payroll_details: {
      labelAr: snap.labelAr,
      labelFr: snap.labelFr,
      closedAt: snap.closedAt,
      studentCount: snap.studentCount,
      staffPayroll: snap.staffPayroll,
      expensesBreakdown: snap.expensesBreakdown,
    },
    is_closed: true,
  };
}

export function serializeDailyReportActivity(
  report: DailyReport,
  schoolId: string,
  classId?: string
) {
  return {
    id: toStableUuid(`drep:${report.studentId}:${report.date}`),
    school_id: toStableUuid(schoolId),
    student_id: toStableUuid(report.studentId),
    class_id: classId ? toStableUuid(classId) : null,
    activity_type: 'daily_report',
    title: `التقرير اليومي — ${report.date}`,
    details: report,
    attachments: report.activityPhotoUrl
      ? [{ url: report.activityPhotoUrl, captionAr: report.activityPhotoCaptionAr ?? '' }]
      : [],
  };
}

export function serializeHomeworkActivity(hw: HomeworkItem) {
  return {
    id: toStableUuid(hw.id),
    school_id: toStableUuid(hw.schoolId),
    student_id: null,
    class_id: hw.classId ? toStableUuid(hw.classId) : null,
    activity_type: 'homework',
    title: hw.titleAr || hw.titleFr,
    details: hw,
    attachments: hw.attachments ?? [],
  };
}

export function serializeAnnouncementActivity(ann: Announcement) {
  return {
    id: toStableUuid(ann.id),
    school_id: toStableUuid(ann.schoolId),
    student_id: null,
    class_id:
      ann.targetGroupId && ann.targetGroupId !== 'all'
        ? toStableUuid(ann.targetGroupId)
        : null,
    activity_type: 'announcement',
    title: ann.titleAr || ann.titleFr,
    details: ann,
    attachments: [],
  };
}

// ---------------------------------------------------------------------------
// Direct CRUD Operations returning { data, error } for UI feedback & state sync
// ---------------------------------------------------------------------------

async function runQuery<T = Record<string, unknown>>(
  label: string,
  fn: () => PromiseLike<{ data: T | null; error: { message: string; code?: string } | null }>
): Promise<DbResult<T>> {
  if (!isSupabaseConfigured) {
    return { data: null, error: 'Supabase is not configured' };
  }
  try {
    const { data, error } = await fn();
    if (error) {
      console.error(`DB Error [${label}]:`, error);
      return { data: null, error: error.message };
    }
    return { data, error: null };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`DB Error [${label}]:`, err);
    return { data: null, error: msg };
  }
}

// --- Schools (STRICT snake_case columns, NEVER send id on insert) ---
export async function dbInsertSchool(
  school: Omit<School, 'id'>
): Promise<DbResult<Record<string, unknown>>> {
  const payload = {
    name: school.nameAr || school.nameFr || 'مدرسة',
    wilaya: school.wilayaAr || school.wilayaFr || 'الجزائر',
    stage_scope: toDbStageScope(school.educationalStage),
    package_tier: (['starter', 'pro', 'enterprise'].includes(school.plan)
      ? school.plan
      : 'pro') as PlanType,
    subscription_status: toDbSchoolStatus(school.status),
    monthly_fee_dzd: Number(school.monthlySaaSFee) || 0,
    theme_color: school.accentColor || 'navy',
  };
  return runQuery('insertSchool', () =>
    supabase.from('schools').insert([payload]).select().single()
  );
}

export async function dbUpdateSchool(
  schoolId: string,
  patch: Partial<School>,
  opts?: {
    hasTamazight?: boolean;
    gradeLock?: GradeLockConfig;
    tuitionPackages?: TuitionPackage[];
  }
): Promise<DbResult<Record<string, unknown>>> {
  const dbPatch: Record<string, unknown> = {};
  if (patch.nameAr !== undefined || patch.nameFr !== undefined) {
    dbPatch.name = patch.nameAr || patch.nameFr;
  }
  if (patch.wilayaAr !== undefined || patch.wilayaFr !== undefined) {
    dbPatch.wilaya = patch.wilayaAr || patch.wilayaFr;
  }
  if (patch.educationalStage !== undefined) {
    dbPatch.stage_scope = toDbStageScope(patch.educationalStage);
  }
  if (patch.plan !== undefined) {
    dbPatch.package_tier = ['starter', 'pro', 'enterprise'].includes(patch.plan)
      ? patch.plan
      : 'pro';
  }
  if (patch.status !== undefined) {
    dbPatch.subscription_status = toDbSchoolStatus(patch.status);
  }
  if (patch.monthlySaaSFee !== undefined) {
    dbPatch.monthly_fee_dzd = Number(patch.monthlySaaSFee) || 0;
  }
  if (patch.accentColor !== undefined) {
    dbPatch.theme_color = patch.accentColor;
  }
  if (opts?.hasTamazight !== undefined) {
    dbPatch.has_tamazight = opts.hasTamazight;
  }
  if (opts?.gradeLock !== undefined) {
    dbPatch.grade_entry_locked = opts.gradeLock.locked;
    dbPatch.grade_deadline = safeIsoDate(opts.gradeLock.deadlineDate);
  }
  if (opts?.tuitionPackages !== undefined) {
    dbPatch.tuition_packages = buildTuitionPackagesJson(opts.tuitionPackages);
  }

  return runQuery('updateSchool', () =>
    supabase
      .from('schools')
      .update(dbPatch)
      .eq('id', toStableUuid(schoolId))
      .select()
      .single()
  );
}

export async function dbUpsertSchool(
  school: School,
  opts?: {
    hasTamazight?: boolean;
    gradeLock?: GradeLockConfig;
    tuitionPackages?: TuitionPackage[];
  }
): Promise<DbResult<Record<string, unknown>>> {
  return runQuery('upsertSchool', () =>
    supabase
      .from('schools')
      .upsert(serializeSchool(school, opts), { onConflict: 'id' })
      .select()
      .single()
  );
}

export async function dbDeleteSchool(schoolId: string): Promise<DbResult<null>> {
  const uid = toStableUuid(schoolId);
  return runQuery('deleteSchool', async () => {
    await supabase.from('document_requests').delete().eq('school_id', uid);
    await supabase.from('daily_activities').delete().eq('school_id', uid);
    await supabase.from('monthly_financial_snapshots').delete().eq('school_id', uid);
    await supabase.from('attendance_logs').delete().eq('school_id', uid);
    await supabase.from('student_grades').delete().eq('school_id', uid);
    await supabase.from('students').delete().eq('school_id', uid);
    await supabase.from('staff').delete().eq('school_id', uid);
    await supabase.from('classes').delete().eq('school_id', uid);
    await supabase.from('profiles').delete().eq('school_id', uid);
    const { error } = await supabase.from('schools').delete().eq('id', uid);
    return { data: null, error };
  });
}

export function dbUpdateGradeLock(schoolId: string, config: GradeLockConfig) {
  return runQuery('updateGradeLock', () =>
    supabase
      .from('schools')
      .update({
        grade_entry_locked: config.locked,
        grade_deadline: safeIsoDate(config.deadlineDate),
      })
      .eq('id', toStableUuid(schoolId))
      .select()
      .single()
  );
}

export function dbUpdateSchoolTamazight(schoolId: string, hasTamazight: boolean) {
  return runQuery('updateTamazight', () =>
    supabase
      .from('schools')
      .update({ has_tamazight: hasTamazight })
      .eq('id', toStableUuid(schoolId))
      .select()
      .single()
  );
}

export function dbUpdateSchoolTuitionPackages(schoolId: string, packages: TuitionPackage[]) {
  return runQuery('updateTuitionPackages', () =>
    supabase
      .from('schools')
      .update({ tuition_packages: buildTuitionPackagesJson(packages) })
      .eq('id', toStableUuid(schoolId))
      .select()
      .single()
  );
}

// --- Classes (STRICT snake_case columns, NEVER send id on insert) ---
function buildStrictClassPayload(cls: Omit<ClassGroup, 'id'>) {
  return {
    school_id: toStableUuid(cls.schoolId),
    name: cls.nameAr || cls.nameFr,
    level_code: inferClassLevelCode({ ...cls, id: '' }),
    room_number: cls.room || null,
    max_capacity: Number(cls.capacity) || 20,
  };
}

export function dbInsertClass(
  cls: Omit<ClassGroup, 'id'>
): Promise<DbResult<Record<string, unknown>>> {
  return runQuery('insertClass', () =>
    supabase.from('classes').insert([buildStrictClassPayload(cls)]).select().single()
  );
}

export function dbUpdateClass(
  classId: string,
  cls: Omit<ClassGroup, 'id'>,
  opts?: { isArchived?: boolean }
): Promise<DbResult<Record<string, unknown>>> {
  const patch: Record<string, unknown> = buildStrictClassPayload(cls);
  if (opts?.isArchived !== undefined) {
    patch.is_archived = opts.isArchived;
  }
  return runQuery('updateClass', () =>
    supabase.from('classes').update(patch).eq('id', toStableUuid(classId)).select().single()
  );
}

export function dbUpsertClass(cls: ClassGroup): Promise<DbResult<Record<string, unknown>>> {
  return runQuery('upsertClass', () =>
    supabase.from('classes').upsert(serializeClass(cls), { onConflict: 'id' }).select().single()
  );
}

export function dbDeleteClass(classId: string): Promise<DbResult<null>> {
  const uid = toStableUuid(classId);
  return runQuery('deleteClass', async () => {
    const { error } = await supabase.from('classes').delete().eq('id', uid);
    return { data: null, error };
  });
}

// --- Students (STRICT snake_case columns, NEVER send id on insert) ---
function buildStrictStudentPayload(
  student: Omit<Student, 'id'>,
  matriculeOverride?: string
) {
  return {
    school_id: toStableUuid(student.schoolId),
    class_id: student.classId ? toStableUuid(student.classId) : null,
    student_matricule: matriculeOverride ?? getStudentOfficialId({ ...student, id: 'new' }),
    full_name: student.fullNameAr || student.fullNameFr,
    birth_date: safeIsoDate(student.birthDate),
    parent_name: student.parentNameAr || student.parentNameFr || 'ولي الأمر',
    parent_phone: student.parentPhone || '0550000000',
    tuition_package: student.tuitionPackageId || 'basic',
    monthly_amount_dzd: Number(student.monthlyFee) || 0,
    payment_status: toDbPaymentStatus(student.paymentStatus),
    food_allergies: student.allergiesAr || student.allergiesFr || null,
    bus_line: null,
  };
}

export async function dbInsertStudent(
  student: Omit<Student, 'id'>
): Promise<DbResult<Record<string, unknown>>> {
  const payload = buildStrictStudentPayload(student);
  const first = await runQuery<Record<string, unknown>>('insertStudent', () =>
    supabase.from('students').insert([payload]).select().single()
  );
  if (first.error && first.error.includes('student_matricule')) {
    const retryMat = `${payload.student_matricule}-${Date.now().toString().slice(-4)}`;
    return runQuery<Record<string, unknown>>('insertStudent.retry', () =>
      supabase
        .from('students')
        .insert([{ ...payload, student_matricule: retryMat }])
        .select()
        .single()
    );
  }
  return first;
}

export async function dbUpdateStudent(
  studentId: string,
  student: Student,
  opts?: { transferHistory?: TransferRecord[] }
): Promise<DbResult<Record<string, unknown>>> {
  const patch: Record<string, unknown> = buildStrictStudentPayload(
    student,
    getStudentOfficialId(student)
  );
  if (opts?.transferHistory) {
    patch.transfer_history = opts.transferHistory;
  }
  const first = await runQuery<Record<string, unknown>>('updateStudent', () =>
    supabase.from('students').update(patch).eq('id', toStableUuid(studentId)).select().single()
  );
  if (first.error && first.error.includes('student_matricule')) {
    const retryMat = `${String(patch.student_matricule)}-${Date.now().toString().slice(-4)}`;
    return runQuery<Record<string, unknown>>('updateStudent.retry', () =>
      supabase
        .from('students')
        .update({ ...patch, student_matricule: retryMat })
        .eq('id', toStableUuid(studentId))
        .select()
        .single()
    );
  }
  return first;
}

export async function dbUpsertStudent(
  student: Student,
  opts?: { exemptSubjectIds?: string[]; transferHistory?: TransferRecord[] }
): Promise<DbResult<Record<string, unknown>>> {
  const firstRow = serializeStudent(student, opts);
  const first = await runQuery<Record<string, unknown>>('upsertStudent', () =>
    supabase.from('students').upsert(firstRow, { onConflict: 'id' }).select().single()
  );
  // If UNIQUE student_matricule constraint collided, retry once with a unique suffix
  if (first.error && first.error.includes('student_matricule')) {
    const retryMat = `${firstRow.student_matricule}-${Date.now().toString().slice(-4)}`;
    return runQuery('upsertStudent.retry', () =>
      supabase
        .from('students')
        .upsert({ ...firstRow, student_matricule: retryMat }, { onConflict: 'id' })
        .select()
        .single()
    );
  }
  return first;
}

export function dbUpsertStudentsBatch(students: Student[]): Promise<DbResult<Record<string, unknown>[]>> {
  if (students.length === 0) return Promise.resolve({ data: [], error: null });
  const matMap = ensureUniqueMatricules(students, getStudentOfficialId, (s) => s.id);
  const rows = students.map((st) =>
    serializeStudent(st, { matriculeOverride: matMap.get(st.id) })
  );
  return runQuery('upsertStudentsBatch', () =>
    supabase.from('students').upsert(rows, { onConflict: 'id' }).select()
  );
}

export function dbDeleteStudent(studentId: string): Promise<DbResult<null>> {
  const uid = toStableUuid(studentId);
  return runQuery('deleteStudent', async () => {
    await supabase.from('document_requests').delete().eq('student_id', uid);
    await supabase.from('daily_activities').delete().eq('student_id', uid);
    await supabase
      .from('attendance_logs')
      .delete()
      .eq('target_type', 'student')
      .eq('target_id', uid);
    await supabase.from('student_grades').delete().eq('student_id', uid);
    const { error } = await supabase.from('students').delete().eq('id', uid);
    return { data: null, error };
  });
}

// --- Staff (STRICT snake_case columns, NEVER send id on insert) ---
function buildStrictStaffPayload(
  member: Omit<StaffMember, 'id'>,
  matriculeOverride?: string
) {
  return {
    school_id: toStableUuid(member.schoolId),
    employee_matricule: matriculeOverride ?? getStaffOfficialId({ ...member, id: 'new' }),
    full_name: member.fullNameAr || member.fullNameFr,
    role_rank: member.roleKey || member.roleAr || 'educator',
    phone: member.phone || null,
    cin: member.nationalId || null,
    hire_date: safeIsoDate(member.hireDate) || new Date().toISOString().slice(0, 10),
    contract_type: member.contractType || 'permanent',
    base_salary_dzd: Number(member.monthlySalary) || 30000,
    assigned_class_id:
      member.assignedGroupId && member.assignedGroupId !== 'all'
        ? toStableUuid(member.assignedGroupId)
        : null,
    status: toDbStaffStatus(member.hrStatus),
  };
}

export async function dbInsertStaff(
  member: Omit<StaffMember, 'id'>
): Promise<DbResult<Record<string, unknown>>> {
  const payload = buildStrictStaffPayload(member);
  const first = await runQuery<Record<string, unknown>>('insertStaff', () =>
    supabase.from('staff').insert([payload]).select().single()
  );
  if (first.error && first.error.includes('employee_matricule')) {
    const retryMat = `${payload.employee_matricule}-${Date.now().toString().slice(-4)}`;
    return runQuery<Record<string, unknown>>('insertStaff.retry', () =>
      supabase
        .from('staff')
        .insert([{ ...payload, employee_matricule: retryMat }])
        .select()
        .single()
    );
  }
  return first;
}

export async function dbUpdateStaff(
  staffId: string,
  member: StaffMember
): Promise<DbResult<Record<string, unknown>>> {
  const patch = buildStrictStaffPayload(member, getStaffOfficialId(member));
  const first = await runQuery<Record<string, unknown>>('updateStaff', () =>
    supabase.from('staff').update(patch).eq('id', toStableUuid(staffId)).select().single()
  );
  if (first.error && first.error.includes('employee_matricule')) {
    const retryMat = `${patch.employee_matricule}-${Date.now().toString().slice(-4)}`;
    return runQuery<Record<string, unknown>>('updateStaff.retry', () =>
      supabase
        .from('staff')
        .update({ ...patch, employee_matricule: retryMat })
        .eq('id', toStableUuid(staffId))
        .select()
        .single()
    );
  }
  return first;
}

export async function dbUpsertStaff(member: StaffMember): Promise<DbResult<Record<string, unknown>>> {
  const firstRow = serializeStaff(member);
  const first = await runQuery<Record<string, unknown>>('upsertStaff', () =>
    supabase.from('staff').upsert(firstRow, { onConflict: 'id' }).select().single()
  );
  if (first.error && first.error.includes('employee_matricule')) {
    const retryMat = `${firstRow.employee_matricule}-${Date.now().toString().slice(-4)}`;
    return runQuery('upsertStaff.retry', () =>
      supabase
        .from('staff')
        .upsert({ ...firstRow, employee_matricule: retryMat }, { onConflict: 'id' })
        .select()
        .single()
    );
  }
  return first;
}

export function dbUpsertStaffBatch(members: StaffMember[]): Promise<DbResult<Record<string, unknown>[]>> {
  if (members.length === 0) return Promise.resolve({ data: [], error: null });
  const matMap = ensureUniqueMatricules(members, getStaffOfficialId, (m) => m.id);
  const rows = members.map((m) => serializeStaff(m, matMap.get(m.id)));
  return runQuery('upsertStaffBatch', () =>
    supabase.from('staff').upsert(rows, { onConflict: 'id' }).select()
  );
}

export function dbDeleteStaff(staffId: string): Promise<DbResult<null>> {
  const uid = toStableUuid(staffId);
  return runQuery('deleteStaff', async () => {
    const { error } = await supabase.from('staff').delete().eq('id', uid);
    return { data: null, error };
  });
}

export function dbAppendStaffTransfer(staffId: string, record: StaffTransferRecord) {
  return runQuery('appendStaffTransfer', async () => {
    const uid = toStableUuid(staffId);
    const { data } = await supabase
      .from('staff')
      .select('transfer_history')
      .eq('id', uid)
      .maybeSingle();
    const prev = Array.isArray(data?.transfer_history) ? data.transfer_history : [];
    return supabase
      .from('staff')
      .update({ transfer_history: [record, ...prev] })
      .eq('id', uid)
      .select()
      .single();
  });
}

// --- Profiles (omit custom id on insert) ---
export function dbUpsertProfile(cred: UserCredentialRecord): Promise<DbResult<Record<string, unknown>>> {
  const payload = {
    school_id: cred.schoolId ? toStableUuid(cred.schoolId) : null,
    full_name: cred.displayNameAr || cred.displayNameFr,
    role: toDbRole(cred.role),
    username: cred.username || cred.id,
    phone: cred.phone || null,
    temp_password: cred.tempPassword || null,
    is_active: true,
  };
  return runQuery('upsertProfile', async () => {
    const { data: existing } = await supabase
      .from('profiles')
      .select('id')
      .eq('username', payload.username)
      .maybeSingle();
    if (existing?.id) {
      return supabase
        .from('profiles')
        .update(payload)
        .eq('id', existing.id)
        .select()
        .single();
    }
    return supabase.from('profiles').insert([payload]).select().single();
  });
}

// --- Student Grades (NEVER send custom id on insert) ---
export function dbUpsertPrimaryEval(
  evalRec: PrimaryStudentEval,
  classId: string,
  tamazightEnabled: boolean,
  terms: TermKey[] = ['t1', 't2', 't3']
) {
  return runQuery<Record<string, unknown>[]>('upsertPrimaryEval', async () => {
    const saved: Record<string, unknown>[] = [];
    for (const term of terms) {
      const fullRow = serializePrimaryGradeTermRow(evalRec, classId, term, tamazightEnabled);
      const { id: _omitted, ...rowWithoutId } = fullRow;
      void _omitted;
      const { data: existing } = await supabase
        .from('student_grades')
        .select('id')
        .eq('student_id', rowWithoutId.student_id)
        .eq('academic_year', rowWithoutId.academic_year)
        .eq('trimester', rowWithoutId.trimester)
        .maybeSingle();
      if (existing?.id) {
        const { data, error } = await supabase
          .from('student_grades')
          .update(rowWithoutId)
          .eq('id', existing.id)
          .select()
          .single();
        if (error) return { data: null, error };
        if (data) saved.push(data);
      } else {
        const { data, error } = await supabase
          .from('student_grades')
          .insert([rowWithoutId])
          .select()
          .single();
        if (error) return { data: null, error };
        if (data) saved.push(data);
      }
    }
    return { data: saved, error: null };
  });
}

export function dbUpsertGeneralGradeEntry(params: {
  schoolId: string;
  studentId: string;
  classId: string;
  term: TermKey;
  entries: Record<string, GradeEntry>;
  published: boolean;
}) {
  const rowWithoutId = {
    school_id: toStableUuid(params.schoolId),
    student_id: toStableUuid(params.studentId),
    class_id: toStableUuid(params.classId),
    academic_year: ACADEMIC_YEAR,
    trimester: termToTrimester(params.term),
    scores_data: {
      kind: 'general',
      entries: params.entries,
    },
    remedial_scores: {},
    term_average: null,
    annual_average: null,
    promotion_decision: null,
    general_remark: null,
    absence_hours: 0,
    is_published_to_parent: params.published,
    updated_at: new Date().toISOString(),
  };
  return runQuery<Record<string, unknown>>('upsertGeneralGradeEntry', async () => {
    const { data: existing } = await supabase
      .from('student_grades')
      .select('id')
      .eq('student_id', rowWithoutId.student_id)
      .eq('academic_year', rowWithoutId.academic_year)
      .eq('trimester', rowWithoutId.trimester)
      .maybeSingle();
    if (existing?.id) {
      return supabase
        .from('student_grades')
        .update(rowWithoutId)
        .eq('id', existing.id)
        .select()
        .single();
    }
    return supabase.from('student_grades').insert([rowWithoutId]).select().single();
  });
}

// --- Attendance Logs (NEVER send custom id on insert) ---
export function dbUpsertAttendanceLog(params: {
  schoolId: string;
  classId?: string | null;
  targetType: 'student' | 'staff';
  targetId: string;
  date: string;
  status: string;
  deductionDzd?: number;
  note?: string;
}) {
  const dateStr = safeIsoDate(params.date) ?? new Date().toISOString().slice(0, 10);
  const rowWithoutId = {
    school_id: toStableUuid(params.schoolId),
    class_id: params.classId ? toStableUuid(params.classId) : null,
    target_type: params.targetType,
    target_id: toStableUuid(params.targetId),
    attendance_date: dateStr,
    status: toDbAttendanceStatus(params.status),
    deduction_dzd: Number(params.deductionDzd) || 0,
    note: params.note || null,
  };
  return runQuery<Record<string, unknown>>('upsertAttendanceLog', async () => {
    const { data: existing } = await supabase
      .from('attendance_logs')
      .select('id')
      .eq('target_type', rowWithoutId.target_type)
      .eq('target_id', rowWithoutId.target_id)
      .eq('attendance_date', rowWithoutId.attendance_date)
      .maybeSingle();
    if (existing?.id) {
      return supabase
        .from('attendance_logs')
        .update(rowWithoutId)
        .eq('id', existing.id)
        .select()
        .single();
    }
    return supabase.from('attendance_logs').insert([rowWithoutId]).select().single();
  });
}

// --- Monthly Financial Snapshots ---
export function dbUpsertFinancialSnapshot(snap: MonthlyFinancialSnapshot) {
  return runQuery('upsertFinancialSnapshot', () =>
    supabase
      .from('monthly_financial_snapshots')
      .upsert(serializeFinancialSnapshot(snap), { onConflict: 'id' })
      .select()
      .single()
  );
}

// --- Daily Activities (Reports / Homework / Announcements) ---
export function dbUpsertDailyReport(
  report: DailyReport,
  schoolId: string,
  classId?: string
) {
  return runQuery('upsertDailyReport', () =>
    supabase
      .from('daily_activities')
      .upsert(serializeDailyReportActivity(report, schoolId, classId), { onConflict: 'id' })
      .select()
      .single()
  );
}

export function dbUpsertHomework(hw: HomeworkItem) {
  return runQuery('upsertHomework', () =>
    supabase
      .from('daily_activities')
      .upsert(serializeHomeworkActivity(hw), { onConflict: 'id' })
      .select()
      .single()
  );
}

export function dbUpsertAnnouncement(ann: Announcement) {
  return runQuery('upsertAnnouncement', () =>
    supabase
      .from('daily_activities')
      .upsert(serializeAnnouncementActivity(ann), { onConflict: 'id' })
      .select()
      .single()
  );
}

export function dbDeleteActivity(id: string): Promise<DbResult<null>> {
  return runQuery('deleteActivity', async () => {
    const { error } = await supabase
      .from('daily_activities')
      .delete()
      .eq('id', toStableUuid(id));
    return { data: null, error };
  });
}

// --- Document Requests (NEVER send custom id on insert) ---
export function dbInsertDocRequest(
  req: Omit<DocumentRequest, 'id'>
): Promise<DbResult<Record<string, unknown>>> {
  const requesterRawId = req.staffId || req.studentId || `${req.schoolId}-${req.requesterRole}`;
  const payload = {
    school_id: toStableUuid(req.schoolId),
    requester_role: toDbDocRequesterRole(req.requesterRole),
    requester_id: toStableUuid(requesterRawId),
    student_id: req.studentId ? toStableUuid(req.studentId) : null,
    doc_type: req.docType,
    status: toDbDocStatus(req.status),
  };
  return runQuery('insertDocRequest', () =>
    supabase.from('document_requests').insert([payload]).select().single()
  );
}

export function dbUpdateDocRequestStatus(
  reqId: string,
  status: DocumentRequest['status']
): Promise<DbResult<Record<string, unknown>>> {
  return runQuery('updateDocRequest', () =>
    supabase
      .from('document_requests')
      .update({ status: toDbDocStatus(status) })
      .eq('id', toStableUuid(reqId))
      .select()
      .single()
  );
}

export function dbUpsertDocRequest(req: DocumentRequest) {
  return runQuery('upsertDocRequest', () =>
    supabase
      .from('document_requests')
      .upsert(serializeDocRequest(req), { onConflict: 'id' })
      .select()
      .single()
  );
}

// ---------------------------------------------------------------------------
// Auto-Seed Demo Records (Full OR Partial repair when tables are empty)
// ---------------------------------------------------------------------------

export interface DemoSeedPayload {
  schools: School[];
  classes: ClassGroup[];
  staff: StaffMember[];
  students: Student[];
  primaryEvals: Record<string, PrimaryStudentEval>;
  financialSnapshots: MonthlyFinancialSnapshot[];
  reports: Record<string, DailyReport>;
  homework: HomeworkItem[];
  announcements: Announcement[];
  docRequests: DocumentRequest[];
  tamazightEnabled: boolean;
  gradeLockConfig: GradeLockConfig;
  tuitionPackages: TuitionPackage[];
}

export async function seedDemoDataToSupabase(
  payload: DemoSeedPayload,
  missingOnly?: {
    schools?: boolean;
    classes?: boolean;
    staff?: boolean;
    students?: boolean;
    grades?: boolean;
    snapshots?: boolean;
    activities?: boolean;
    docRequests?: boolean;
  }
): Promise<boolean> {
  if (!isSupabaseConfigured) return false;
  const seedAll = !missingOnly;
  try {
    // 1. Schools
    if (seedAll || missingOnly.schools) {
      const schoolRows = payload.schools.map((sch) =>
        serializeSchool(sch, {
          hasTamazight: payload.tamazightEnabled,
          gradeLock: payload.gradeLockConfig,
          tuitionPackages: payload.tuitionPackages.filter((p) => p.schoolId === sch.id),
        })
      );
      if (schoolRows.length > 0) {
        const { error } = await supabase
          .from('schools')
          .upsert(schoolRows, { onConflict: 'id' });
        if (error) {
          console.warn('[Scolify Supabase Seed] schools:', error.message);
          return false;
        }
      }

      const primarySchoolId = payload.schools[0]?.id ?? 'sch-baraem';
      const demoProfiles = [
        {
          id: toStableUuid('demo-superadmin'),
          school_id: null,
          full_name: 'الإدارة العليا — Scolify',
          role: 'super_admin' as const,
          username: 'superadmin',
          phone: '0550000001',
          temp_password: null,
          is_active: true,
        },
        {
          id: toStableUuid('demo-admin'),
          school_id: toStableUuid(primarySchoolId),
          full_name: payload.schools[0]?.directorAr ?? 'مدير المؤسسة',
          role: 'school_admin' as const,
          username: 'admin',
          phone: payload.schools[0]?.phone ?? '0550000002',
          temp_password: null,
          is_active: true,
        },
        {
          id: toStableUuid('demo-educator'),
          school_id: toStableUuid(primarySchoolId),
          full_name: payload.staff[0]?.fullNameAr ?? 'أستاذ(ة) الفوج',
          role: 'educator' as const,
          username: 'educator',
          phone: payload.staff[0]?.phone ?? '0550000003',
          temp_password: null,
          is_active: true,
        },
        {
          id: toStableUuid('demo-parent'),
          school_id: toStableUuid(primarySchoolId),
          full_name: payload.students[0]?.parentNameAr ?? 'ولي الأمر',
          role: 'parent' as const,
          username: 'parent',
          phone: payload.students[0]?.parentPhone ?? '0550000004',
          temp_password: null,
          is_active: true,
        },
      ];
      await supabase.from('profiles').upsert(demoProfiles, { onConflict: 'id' });
    }

    // 2. Classes
    if ((seedAll || missingOnly.classes) && payload.classes.length > 0) {
      const { error } = await supabase
        .from('classes')
        .upsert(payload.classes.map(serializeClass), { onConflict: 'id' });
      if (error) console.warn('[Scolify Supabase Seed] classes:', error.message);
    }

    // 3. Staff (with verified status='on_leave' & unique matricules)
    if ((seedAll || missingOnly.staff) && payload.staff.length > 0) {
      const matMap = ensureUniqueMatricules(
        payload.staff,
        getStaffOfficialId,
        (m) => m.id
      );
      const { error } = await supabase
        .from('staff')
        .upsert(
          payload.staff.map((m) => serializeStaff(m, matMap.get(m.id))),
          { onConflict: 'id' }
        );
      if (error) console.warn('[Scolify Supabase Seed] staff:', error.message);
    }

    // 4. Students (with deduplicated matricules so UNIQUE constraint never fails)
    if ((seedAll || missingOnly.students) && payload.students.length > 0) {
      const matMap = ensureUniqueMatricules(
        payload.students,
        getStudentOfficialId,
        (s) => s.id
      );
      const { error } = await supabase
        .from('students')
        .upsert(
          payload.students.map((st) =>
            serializeStudent(st, { matriculeOverride: matMap.get(st.id) })
          ),
          { onConflict: 'id' }
        );
      if (error) console.warn('[Scolify Supabase Seed] students:', error.message);
    }

    // 5. Primary Student Grades (all 3 trimesters)
    if (seedAll || missingOnly.grades) {
      const studentById = new Map(payload.students.map((s) => [s.id, s]));
      const gradeRows: ReturnType<typeof serializePrimaryGradeTermRow>[] = [];
      Object.values(payload.primaryEvals).forEach((ev) => {
        const st = studentById.get(ev.studentId);
        if (!st || !st.classId) return;
        (['t1', 't2', 't3'] as TermKey[]).forEach((term) => {
          gradeRows.push(
            serializePrimaryGradeTermRow(ev, st.classId, term, payload.tamazightEnabled)
          );
        });
      });
      if (gradeRows.length > 0) {
        for (let i = 0; i < gradeRows.length; i += 50) {
          const { error } = await supabase
            .from('student_grades')
            .upsert(gradeRows.slice(i, i + 50), { onConflict: 'id' });
          if (error) console.warn('[Scolify Supabase Seed] grades:', error.message);
        }
      }
    }

    // 6. Monthly Financial Snapshots
    if ((seedAll || missingOnly.snapshots) && payload.financialSnapshots.length > 0) {
      const { error } = await supabase
        .from('monthly_financial_snapshots')
        .upsert(payload.financialSnapshots.map(serializeFinancialSnapshot), {
          onConflict: 'id',
        });
      if (error) console.warn('[Scolify Supabase Seed] snapshots:', error.message);
    }

    // 7. Daily Activities (Reports + Homework + Announcements)
    if (seedAll || missingOnly.activities) {
      const studentById = new Map(payload.students.map((s) => [s.id, s]));
      const activityRows: Record<string, unknown>[] = [];
      Object.values(payload.reports).forEach((rep) => {
        const st = studentById.get(rep.studentId);
        if (!st) return;
        activityRows.push(serializeDailyReportActivity(rep, st.schoolId, st.classId));
      });
      payload.homework.forEach((hw) => activityRows.push(serializeHomeworkActivity(hw)));
      payload.announcements.forEach((ann) =>
        activityRows.push(serializeAnnouncementActivity(ann))
      );
      if (activityRows.length > 0) {
        for (let i = 0; i < activityRows.length; i += 40) {
          const { error } = await supabase
            .from('daily_activities')
            .upsert(activityRows.slice(i, i + 40), { onConflict: 'id' });
          if (error) console.warn('[Scolify Supabase Seed] activities:', error.message);
        }
      }
    }

    // 8. Document Requests
    if ((seedAll || missingOnly.docRequests) && payload.docRequests.length > 0) {
      const { error } = await supabase
        .from('document_requests')
        .upsert(payload.docRequests.map(serializeDocRequest), { onConflict: 'id' });
      if (error) console.warn('[Scolify Supabase Seed] doc_requests:', error.message);
    }

    return true;
  } catch (err) {
    console.warn('[Scolify Supabase Seed] error:', err);
    return false;
  }
}

// ---------------------------------------------------------------------------
// Hydration from Supabase -> Merge cleanly with rich local bilingual state
// ---------------------------------------------------------------------------

export interface HydratedSupabaseResult {
  seeded: boolean;
  connected: boolean;
  schools?: School[];
  classes?: ClassGroup[];
  students?: Student[];
  staff?: StaffMember[];
  primaryEvals?: Record<string, PrimaryStudentEval>;
  financialSnapshots?: MonthlyFinancialSnapshot[];
  reports?: Record<string, DailyReport>;
  homework?: HomeworkItem[];
  announcements?: Announcement[];
  docRequests?: DocumentRequest[];
  gradeLockConfig?: GradeLockConfig;
  tamazightEnabled?: boolean;
}

export async function hydrateFromSupabase(
  fallback: DemoSeedPayload
): Promise<HydratedSupabaseResult> {
  if (!isSupabaseConfigured) return { seeded: false, connected: false };

  try {
    const { data: schoolRows, error: schoolErr } = await supabase
      .from('schools')
      .select('*')
      .order('created_at', { ascending: true });

    if (schoolErr) {
      console.warn('[Scolify Supabase] hydrate schools error:', schoolErr.message);
      return { seeded: false, connected: false };
    }

    // First run auto-seed when `schools` table is empty
    if (!schoolRows || schoolRows.length === 0) {
      const ok = await seedDemoDataToSupabase(fallback);
      return { seeded: ok, connected: ok };
    }

    // Fetch remaining tables in parallel
    let [
      classesRes,
      studentsRes,
      staffRes,
      gradesRes,
      snapshotsRes,
      activitiesRes,
      docReqRes,
    ] = await Promise.all([
      supabase.from('classes').select('*'),
      supabase.from('students').select('*'),
      supabase.from('staff').select('*'),
      supabase.from('student_grades').select('*'),
      supabase.from('monthly_financial_snapshots').select('*'),
      supabase.from('daily_activities').select('*'),
      supabase.from('document_requests').select('*'),
    ]);

    // Repair any empty tables left over from a partial earlier seed
    const missingFlags = {
      classes: !classesRes.data || classesRes.data.length === 0,
      staff: !staffRes.data || staffRes.data.length === 0,
      students: !studentsRes.data || studentsRes.data.length === 0,
      grades: !gradesRes.data || gradesRes.data.length === 0,
      snapshots: !snapshotsRes.data || snapshotsRes.data.length === 0,
      activities: !activitiesRes.data || activitiesRes.data.length === 0,
      docRequests: !docReqRes.data || docReqRes.data.length === 0,
    };
    const hasMissing = Object.values(missingFlags).some(Boolean);
    if (hasMissing) {
      await seedDemoDataToSupabase(fallback, missingFlags);
      [
        classesRes,
        studentsRes,
        staffRes,
        gradesRes,
        snapshotsRes,
        activitiesRes,
        docReqRes,
      ] = await Promise.all([
        missingFlags.classes ? supabase.from('classes').select('*') : classesRes,
        missingFlags.students ? supabase.from('students').select('*') : studentsRes,
        missingFlags.staff ? supabase.from('staff').select('*') : staffRes,
        missingFlags.grades ? supabase.from('student_grades').select('*') : gradesRes,
        missingFlags.snapshots
          ? supabase.from('monthly_financial_snapshots').select('*')
          : snapshotsRes,
        missingFlags.activities ? supabase.from('daily_activities').select('*') : activitiesRes,
        missingFlags.docRequests ? supabase.from('document_requests').select('*') : docReqRes,
      ]);
    }

    // Build reverse UUID -> localId maps so existing demo IDs stay 100% stable in React state
    const schoolUuidToLocal = new Map<string, School>();
    const schoolIdMap = new Map<string, string>();
    fallback.schools.forEach((s) => {
      const uid = toStableUuid(s.id);
      schoolUuidToLocal.set(uid, s);
      schoolIdMap.set(uid, s.id);
    });

    const classUuidToLocal = new Map<string, ClassGroup>();
    const classIdMap = new Map<string, string>();
    fallback.classes.forEach((c) => {
      const uid = toStableUuid(c.id);
      classUuidToLocal.set(uid, c);
      classIdMap.set(uid, c.id);
    });

    const staffUuidToLocal = new Map<string, StaffMember>();
    const staffIdMap = new Map<string, string>();
    fallback.staff.forEach((m) => {
      const uid = toStableUuid(m.id);
      staffUuidToLocal.set(uid, m);
      staffIdMap.set(uid, m.id);
    });

    const studentUuidToLocal = new Map<string, Student>();
    const studentIdMap = new Map<string, string>();
    fallback.students.forEach((st) => {
      const uid = toStableUuid(st.id);
      studentUuidToLocal.set(uid, st);
      studentIdMap.set(uid, st.id);
    });

    const resolveSchoolId = (uid?: string | null) =>
      uid ? schoolIdMap.get(uid) ?? uid : fallback.schools[0]?.id ?? 'sch-baraem';
    const resolveClassId = (uid?: string | null) =>
      uid ? classIdMap.get(uid) ?? uid : '';
    const resolveStaffId = (uid?: string | null) =>
      uid ? staffIdMap.get(uid) ?? uid : undefined;
    const resolveStudentId = (uid?: string | null) =>
      uid ? studentIdMap.get(uid) ?? uid : '';

    // 1. Schools
    const mappedSchools: School[] = schoolRows.map((row) => {
      const existing = schoolUuidToLocal.get(row.id);
      const localId = existing?.id ?? row.id;
      const accentRaw = String(row.theme_color ?? existing?.accentColor ?? 'navy');
      const accentColor: School['accentColor'] =
        accentRaw === 'teal' || accentRaw === 'amber' || accentRaw === 'slate' || accentRaw === 'navy'
          ? accentRaw
          : 'navy';
      const planRaw = String(row.package_tier ?? existing?.plan ?? 'pro');
      const plan: PlanType =
        planRaw === 'starter' || planRaw === 'enterprise' || planRaw === 'pro'
          ? planRaw
          : 'pro';
      return {
        id: localId,
        nameAr: row.name || existing?.nameAr || 'مؤسسة تعليمية',
        nameFr: existing?.nameFr || row.name || 'Établissement scolaire',
        shortNameAr: existing?.shortNameAr || row.name || 'مؤسسة',
        shortNameFr: existing?.shortNameFr || row.name || 'École',
        code: existing?.code || `SC-${localId.slice(0, 4).toUpperCase()}`,
        wilayaAr: row.wilaya || existing?.wilayaAr || 'الجزائر',
        wilayaFr: existing?.wilayaFr || row.wilaya || 'Alger',
        addressAr: existing?.addressAr || row.wilaya || 'الجزائر',
        addressFr: existing?.addressFr || row.wilaya || 'Alger',
        phone: existing?.phone || '+213 550 00 00 00',
        directorAr: existing?.directorAr || 'المدير(ة)',
        directorFr: existing?.directorFr || 'Direction',
        plan,
        pendingPlan: existing?.pendingPlan,
        requestedPlanAt: existing?.requestedPlanAt,
        monthlySaaSFee: Number(row.monthly_fee_dzd ?? existing?.monthlySaaSFee ?? 15000),
        status: fromDbSchoolStatus(row.subscription_status, existing?.status),
        renewalDate: existing?.renewalDate || '2027-12-31',
        accentColor,
        educationalStage: fromDbStageScope(row.stage_scope),
        baselineOtherStudents: existing?.baselineOtherStudents ?? 0,
        baselineOtherGroups: existing?.baselineOtherGroups ?? 0,
        baselineOtherPresent: existing?.baselineOtherPresent ?? 0,
        baselineOtherRevenue: existing?.baselineOtherRevenue ?? 0,
        revenueMultiplier: existing?.revenueMultiplier ?? 0.2,
      };
    });

    const firstSchoolRow = schoolRows[0];
    const gradeLockConfig: GradeLockConfig | undefined = firstSchoolRow
      ? {
          locked: Boolean(firstSchoolRow.grade_entry_locked),
          deadlineDate:
            safeIsoDate(firstSchoolRow.grade_deadline) ?? fallback.gradeLockConfig.deadlineDate,
        }
      : undefined;
    const tamazightEnabled =
      typeof firstSchoolRow?.has_tamazight === 'boolean'
        ? firstSchoolRow.has_tamazight
        : undefined;

    // 2. Classes
    const mappedClasses: ClassGroup[] | undefined =
      Array.isArray(classesRes.data) && classesRes.data.length > 0
        ? classesRes.data.map((row) => {
            const existing = classUuidToLocal.get(row.id);
            const lvl = String(row.level_code ?? '').toLowerCase();
            const isPrimary = ['1ap', '2ap', '3ap', '4ap', '5ap'].includes(lvl);
            return {
              id: existing?.id ?? row.id,
              schoolId: resolveSchoolId(row.school_id),
              nameAr: row.name || existing?.nameAr || 'فوج',
              nameFr: existing?.nameFr || row.name || 'Groupe',
              ageRangeAr: existing?.ageRangeAr || '',
              ageRangeFr: existing?.ageRangeFr || '',
              teacherAr: existing?.teacherAr || 'الأستاذ(ة)',
              teacherFr: existing?.teacherFr || 'Enseignant(e)',
              room: row.room_number || existing?.room || 'قاعة 01',
              capacity: Number(row.max_capacity ?? existing?.capacity ?? 20),
              monthlyFee: existing?.monthlyFee ?? 12000,
              accentColor: existing?.accentColor ?? 'navy',
              archived: Boolean(row.is_archived),
              educationLevelAr: existing?.educationLevelAr,
              educationLevelFr: existing?.educationLevelFr,
              primaryLevel: isPrimary
                ? (lvl as PrimaryLevelCode)
                : existing?.primaryLevel,
              hasTamazight: existing?.hasTamazight,
              arabicTeacherId: resolveStaffId(row.arabic_teacher_id) ?? existing?.arabicTeacherId,
              arabicTeacherAr: existing?.arabicTeacherAr,
              arabicTeacherFr: existing?.arabicTeacherFr,
              peTeacherId: resolveStaffId(row.pe_teacher_id) ?? existing?.peTeacherId,
              peTeacherAr: existing?.peTeacherAr,
              peTeacherFr: existing?.peTeacherFr,
              foreignLangTeacherId:
                resolveStaffId(row.foreign_teacher_id) ?? existing?.foreignLangTeacherId,
              foreignLangTeacherAr: existing?.foreignLangTeacherAr,
              foreignLangTeacherFr: existing?.foreignLangTeacherFr,
            };
          })
        : undefined;

    // 3. Staff
    const mappedStaff: StaffMember[] | undefined =
      Array.isArray(staffRes.data) && staffRes.data.length > 0
        ? staffRes.data.map((row) => {
            const existing = staffUuidToLocal.get(row.id);
            const assignedClass = resolveClassId(row.assigned_class_id);
            return {
              id: existing?.id ?? row.id,
              employeeIdCode: row.employee_matricule || existing?.employeeIdCode,
              schoolId: resolveSchoolId(row.school_id),
              fullNameAr: row.full_name || existing?.fullNameAr || 'موظف',
              fullNameFr: existing?.fullNameFr || row.full_name || 'Personnel',
              roleAr: existing?.roleAr || row.role_rank || 'مربية',
              roleFr: existing?.roleFr || row.role_rank || 'Éducatrice',
              roleKey: existing?.roleKey,
              assignedGroupId: assignedClass || existing?.assignedGroupId || 'all',
              assignedGroupIds: existing?.assignedGroupIds ?? (assignedClass ? [assignedClass] : []),
              phone: row.phone || existing?.phone || '',
              email: existing?.email || 'equipe@scolify.dz',
              nationalId: row.cin || existing?.nationalId,
              hireDate: row.hire_date || existing?.hireDate,
              contractType: existing?.contractType ?? 'permanent',
              hrStatus: fromDbStaffStatus(row.status),
              substituteStaffId:
                resolveStaffId(row.substitute_staff_id) ?? existing?.substituteStaffId,
              monthlySalary: Number(row.base_salary_dzd ?? existing?.monthlySalary ?? 35000),
              absenceDeduction: existing?.absenceDeduction,
              salaryStatus: existing?.salaryStatus ?? 'paid',
              lastPaidDate: existing?.lastPaidDate ?? new Date().toISOString().slice(0, 10),
              experienceYears: existing?.experienceYears ?? 2,
              tone: existing?.tone ?? 'navy',
            };
          })
        : undefined;

    // 4. Students
    const mappedStudents: Student[] | undefined =
      Array.isArray(studentsRes.data) && studentsRes.data.length > 0
        ? studentsRes.data.map((row) => {
            const existing = studentUuidToLocal.get(row.id);
            const resolvedClass = resolveClassId(row.class_id) || existing?.classId || '';
            const payRaw = String(row.payment_status ?? existing?.paymentStatus ?? 'overdue');
            return {
              id: existing?.id ?? row.id,
              schoolIdCode: row.student_matricule || existing?.schoolIdCode,
              schoolId: resolveSchoolId(row.school_id),
              fullNameAr: row.full_name || existing?.fullNameAr || 'تلميذ',
              fullNameFr: existing?.fullNameFr || row.full_name || 'Élève',
              ageYears: existing?.ageYears ?? inferAgeFromBirthDate(row.birth_date),
              birthDate: row.birth_date || existing?.birthDate,
              classId: resolvedClass,
              parentNameAr: row.parent_name || existing?.parentNameAr || 'ولي الأمر',
              parentNameFr: existing?.parentNameFr || row.parent_name || 'Parent',
              parentPhone: row.parent_phone || existing?.parentPhone || '',
              parentEmail: existing?.parentEmail || '',
              monthlyFee: Number(row.monthly_amount_dzd ?? existing?.monthlyFee ?? 10000),
              paymentStatus: payRaw === 'paid' ? 'paid' : 'overdue',
              lastPaymentDate: existing?.lastPaymentDate ?? new Date().toISOString().slice(0, 10),
              enrollmentDate: existing?.enrollmentDate ?? new Date().toISOString().slice(0, 10),
              attendance: existing?.attendance ?? 'present',
              checkInTime: existing?.checkInTime ?? '08:10',
              avatarUrl: existing?.avatarUrl,
              allergiesAr: row.food_allergies || existing?.allergiesAr,
              allergiesFr: existing?.allergiesFr || row.food_allergies || undefined,
              wilayaAr: existing?.wilayaAr || 'الجزائر',
              wilayaFr: existing?.wilayaFr || 'Alger',
              educationLevelAr: existing?.educationLevelAr,
              educationLevelFr: existing?.educationLevelFr,
              tuitionPackageId: row.tuition_package || existing?.tuitionPackageId,
              paidOnline: existing?.paidOnline,
              paymentMethodAr: existing?.paymentMethodAr,
              paymentMethodFr: existing?.paymentMethodFr,
              paymentRef: existing?.paymentRef,
            };
          })
        : undefined;

    // 5. Primary Student Grades
    let mergedPrimaryEvals: Record<string, PrimaryStudentEval> | undefined;
    if (Array.isArray(gradesRes.data) && gradesRes.data.length > 0) {
      mergedPrimaryEvals = { ...fallback.primaryEvals };
      gradesRes.data.forEach((row) => {
        const sData = (row.scores_data ?? {}) as Record<string, unknown>;
        if (sData.kind !== 'primary') return;
        const localStudentId = resolveStudentId(row.student_id);
        const localSchoolId = resolveSchoolId(row.school_id);
        if (!localStudentId) return;
        const term = trimesterToTerm(row.trimester);
        const level = String(
          sData.level ?? mergedPrimaryEvals?.[localStudentId]?.level ?? '2ap'
        ) as PrimaryLevelCode;
        const existing: PrimaryStudentEval = mergedPrimaryEvals?.[localStudentId] ?? {
          studentId: localStudentId,
          schoolId: localSchoolId,
          level,
          masteryByTerm: { t1: {}, t2: {}, t3: {} },
          scoresByTerm: { t1: {}, t2: {}, t3: {} },
          caScoresByTerm: { t1: {}, t2: {}, t3: {} },
          caDomainScoresByTerm: { t1: {}, t2: {}, t3: {} },
          examScoresByTerm: { t1: {}, t2: {}, t3: {} },
          absenceHoursByTerm: { t1: 0, t2: 0, t3: 0 },
          generalRemarkByTerm: { t1: '', t2: '', t3: '' },
          exemptSubjectIds: [],
          remedialScores: {},
          publishedTerms: {},
        };

        mergedPrimaryEvals![localStudentId] = {
          ...existing,
          schoolId: localSchoolId,
          level,
          masteryByTerm: {
            ...existing.masteryByTerm,
            [term]:
              (sData.mastery as Record<string, 'أ' | 'ب' | 'ج' | 'د'>) ??
              existing.masteryByTerm[term] ??
              {},
          },
          scoresByTerm: {
            ...existing.scoresByTerm,
            [term]: (sData.scores as Record<string, number>) ?? existing.scoresByTerm[term] ?? {},
          },
          caScoresByTerm: {
            ...(existing.caScoresByTerm ?? { t1: {}, t2: {}, t3: {} }),
            [term]:
              (sData.caScores as Record<string, number>) ?? existing.caScoresByTerm?.[term] ?? {},
          },
          caDomainScoresByTerm: {
            ...(existing.caDomainScoresByTerm ?? { t1: {}, t2: {}, t3: {} }),
            [term]:
              (sData.caDomainScores as Record<string, Record<string, number>>) ??
              existing.caDomainScoresByTerm?.[term] ??
              {},
          },
          examScoresByTerm: {
            ...(existing.examScoresByTerm ?? { t1: {}, t2: {}, t3: {} }),
            [term]:
              (sData.examScores as Record<string, number>) ??
              existing.examScoresByTerm?.[term] ??
              {},
          },
          englishT1Remark:
            term === 't1' && typeof sData.englishT1Remark === 'string'
              ? sData.englishT1Remark
              : existing.englishT1Remark,
          absenceHoursByTerm: {
            ...existing.absenceHoursByTerm,
            [term]: Number(row.absence_hours ?? existing.absenceHoursByTerm[term] ?? 0),
          },
          generalRemarkByTerm: {
            ...existing.generalRemarkByTerm,
            [term]:
              typeof row.general_remark === 'string'
                ? row.general_remark
                : existing.generalRemarkByTerm[term] ?? '',
          },
          generalRemarkManualByTerm: {
            ...(existing.generalRemarkManualByTerm ?? {}),
            [term]: Boolean(sData.generalRemarkManual),
          },
          remedialScores:
            (row.remedial_scores as Record<string, number>) ?? existing.remedialScores ?? {},
          exemptSubjectIds: Array.isArray(sData.exemptSubjectIds)
            ? (sData.exemptSubjectIds as string[])
            : existing.exemptSubjectIds,
          competency5ap:
            (sData.competency5ap as PrimaryStudentEval['competency5ap']) ??
            existing.competency5ap,
          teacherSubmittedTerms: {
            ...(existing.teacherSubmittedTerms ?? {}),
            ...(sData.teacherSubmitted
              ? {
                  [term]: sData.teacherSubmitted as {
                    submittedAt: string;
                    submittedByAr?: string;
                    submittedByFr?: string;
                  },
                }
              : {}),
          },
          publishedMetaByTerm: {
            ...(existing.publishedMetaByTerm ?? {}),
            ...(sData.publishedMeta
              ? {
                  [term]: sData.publishedMeta as {
                    publishedAt: string;
                    publishedByAr?: string;
                    publishedByFr?: string;
                  },
                }
              : {}),
          },
          publishedTerms: {
            ...existing.publishedTerms,
            [term]: Boolean(row.is_published_to_parent),
          },
          publishedFinal:
            Boolean(sData.publishedFinal) ||
            (term === 't3' && Boolean(row.is_published_to_parent)) ||
            existing.publishedFinal,
        };
      });
    }

    // 6. Monthly Financial Snapshots
    const mappedSnapshots: MonthlyFinancialSnapshot[] | undefined =
      Array.isArray(snapshotsRes.data) && snapshotsRes.data.length > 0
        ? snapshotsRes.data.map((row) => {
            const details = (row.payroll_details ?? {}) as Record<string, unknown>;
            const localSchoolId = resolveSchoolId(row.school_id);
            const monthKey = String(row.month_key ?? '');
            return {
              id: row.id,
              schoolId: localSchoolId,
              monthKey,
              labelAr:
                (details.labelAr as string) ||
                getFinanceMonthLabel(monthKey, 'ar').replace(' (الشهر الحالي)', ''),
              labelFr:
                (details.labelFr as string) ||
                getFinanceMonthLabel(monthKey, 'fr').replace(' (Mois en cours)', ''),
              closedAt:
                (details.closedAt as string) || String(row.created_at ?? '').slice(0, 10),
              locked: true,
              paidTuition: Number(row.total_income_dzd ?? 0),
              totalExpenses: Number(row.total_expenses_dzd ?? 0),
              totalNetPayroll: Number(row.total_payroll_dzd ?? 0),
              netProfit: Number(row.net_profit_dzd ?? 0),
              studentCount: Number(details.studentCount ?? 0),
              expensesBreakdown: Array.isArray(details.expensesBreakdown)
                ? (details.expensesBreakdown as MonthlyFinancialSnapshot['expensesBreakdown'])
                : [],
              staffPayroll: Array.isArray(details.staffPayroll)
                ? (details.staffPayroll as MonthlyFinancialSnapshot['staffPayroll'])
                : [],
            };
          })
        : undefined;

    // 7. Daily Activities (Reports / Homework / Announcements)
    let mappedReports: Record<string, DailyReport> | undefined;
    let mappedHomework: HomeworkItem[] | undefined;
    let mappedAnnouncements: Announcement[] | undefined;
    if (Array.isArray(activitiesRes.data) && activitiesRes.data.length > 0) {
      const nextReports: Record<string, DailyReport> = { ...fallback.reports };
      const nextHw: HomeworkItem[] = [];
      const nextAnn: Announcement[] = [];
      activitiesRes.data.forEach((row) => {
        const d = (row.details ?? {}) as Record<string, unknown>;
        if (row.activity_type === 'daily_report' && d.studentId) {
          const rep = d as unknown as DailyReport;
          nextReports[rep.studentId] = rep;
        } else if (row.activity_type === 'homework' && d.id) {
          nextHw.push(d as unknown as HomeworkItem);
        } else if (row.activity_type === 'announcement' && d.id) {
          nextAnn.push(d as unknown as Announcement);
        }
      });
      if (Object.keys(nextReports).length > 0) mappedReports = nextReports;
      if (nextHw.length > 0) mappedHomework = nextHw;
      if (nextAnn.length > 0) mappedAnnouncements = nextAnn;
    }

    // 8. Document Requests
    const docUuidToLocal = new Map(fallback.docRequests.map((r) => [toStableUuid(r.id), r]));
    const mappedDocRequests: DocumentRequest[] | undefined =
      Array.isArray(docReqRes.data) && docReqRes.data.length > 0
        ? docReqRes.data.map((row) => {
            const existing = docUuidToLocal.get(row.id);
            const studentId = resolveStudentId(row.student_id) || existing?.studentId;
            return {
              id: existing?.id ?? row.id,
              schoolId: resolveSchoolId(row.school_id),
              requesterRole: row.requester_role === 'parent' ? 'parent' : 'teacher',
              requesterNameAr:
                existing?.requesterNameAr ??
                (row.requester_role === 'parent' ? 'ولي الأمر' : 'المربية'),
              requesterNameFr:
                existing?.requesterNameFr ??
                (row.requester_role === 'parent' ? 'Parent' : 'Éducatrice'),
              docType:
                (row.doc_type as DocumentRequestType) ??
                existing?.docType ??
                'school_certificate',
              staffId: existing?.staffId,
              studentId,
              monthKey: existing?.monthKey,
              note: existing?.note,
              status: fromDbDocStatus(row.status),
              createdAt: existing?.createdAt ?? String(row.created_at ?? '').slice(0, 10),
              fulfilledAt: existing?.fulfilledAt,
              referenceNumber: existing?.referenceNumber,
              deductionAmount: existing?.deductionAmount,
              netSalary: existing?.netSalary,
            };
          })
        : undefined;

    return {
      seeded: hasMissing,
      connected: true,
      schools: mappedSchools,
      classes: mappedClasses,
      students: mappedStudents,
      staff: mappedStaff,
      primaryEvals: mergedPrimaryEvals,
      financialSnapshots: mappedSnapshots,
      reports: mappedReports,
      homework: mappedHomework,
      announcements: mappedAnnouncements,
      docRequests: mappedDocRequests,
      gradeLockConfig,
      tamazightEnabled,
    };
  } catch (err) {
    console.warn('[Scolify Supabase] hydrate exception:', err);
    return { seeded: false, connected: false };
  }
}

export { fromDbStudentAttendanceStatus, fromDbStaffAttendanceStatus };
export type { PrimaryDecision };
