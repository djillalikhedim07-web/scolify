import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bar,
  CartesianGrid,
  ComposedChart,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  Archive,
  CalendarDays,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck2,
  GraduationCap,
  Lock,
  Plus,
  Printer,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import type {
  ArchivedMonthRecord,
  ClassGroup,
  Language,
  School,
  StaffDayLogEntry,
  StaffDayStatus,
  StaffMember,
  Student,
  StudentDayLogEntry,
  StudentDayStatus,
} from '../../types';
import {
  ACADEMIC_MONTHS,
  ACADEMIC_YEARS,
  computeStaffMonthSummary,
  computeStudentMonthSummary,
  generateStaffMonthEntries,
  generateStudentMonthEntries,
  getMonthSchoolDates,
  getStaffMonthLogKey,
  getStudentMonthLogKey,
} from '../../data/attendanceArchiveData';
import { Avatar } from '../Avatar';
import { getStaffOfficialId, getStudentOfficialId } from '../../utils/officialIds';
import {
  AttendanceLogModal,
  type AttendanceLogTarget,
} from './AttendanceLogModal';
import { AttendanceArchiveDrawer } from './AttendanceArchiveDrawer';
import {
  AttendancePrintModal,
  type AttendancePrintPayload,
} from './AttendancePrintModal';

type ReportSubTab = 'students' | 'staff';
type StaffRoleFilter = 'all' | 'educator' | 'teacher' | 'driver' | 'admin_ops';

interface AttendanceReportsPanelProps {
  school: School;
  students: Student[];
  classes: ClassGroup[];
  staff: StaffMember[];
  studentLogs: Record<string, StudentDayLogEntry[]>;
  staffLogs: Record<string, StaffDayLogEntry[]>;
  archivedMonths: ArchivedMonthRecord[];
  lang: Language;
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
  controlledSubTab?: ReportSubTab;
  hideInternalTabs?: boolean;
}

export const AttendanceReportsPanel: React.FC<AttendanceReportsPanelProps> = ({
  school,
  students,
  classes,
  staff,
  studentLogs,
  staffLogs,
  archivedMonths,
  lang,
  onUpdateStudentDayStatus,
  onLogStaffAttendance,
  onArchiveMonth,
  controlledSubTab,
  hideInternalTabs = false,
}) => {
  const [internalSubTab, setInternalSubTab] = useState<ReportSubTab>('students');
  const subTab = controlledSubTab ?? internalSubTab;
  const setSubTab = (next: ReportSubTab) => setInternalSubTab(next);
  const [academicYear, setAcademicYear] = useState<string>(ACADEMIC_YEARS[0]);
  const [monthKey, setMonthKey] = useState<string>('2026-12');
  const [studentScope, setStudentScope] = useState<string>('all');
  const [staffRoleFilter, setStaffRoleFilter] = useState<StaffRoleFilter>('all');

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [logTarget, setLogTarget] = useState<AttendanceLogTarget | null>(null);
  const [printPayload, setPrintPayload] =
    useState<AttendancePrintPayload | null>(null);

  // Quick Daily Staff Check-in/Out Logger state
  const [loggerOpen, setLoggerOpen] = useState(true);
  const [logStaffId, setLogStaffId] = useState<string>(staff[0]?.id ?? '');
  const [logDate, setLogDate] = useState<string>('2026-12-27');
  const [logStatus, setLogStatus] = useState<StaffDayStatus>('present');
  const [logCheckIn, setLogCheckIn] = useState<string>('07:55');
  const [logCheckOut, setLogCheckOut] = useState<string>('16:15');
  const [logLateMins, setLogLateMins] = useState<number>(15);
  const [logNote, setLogNote] = useState<string>('');

  const monthsInYear = useMemo(
    () => ACADEMIC_MONTHS.filter((m) => m.academicYear === academicYear),
    [academicYear]
  );

  // Keep monthKey synced when changing academicYear
  useEffect(() => {
    if (!monthsInYear.some((m) => m.key === monthKey)) {
      setMonthKey(monthsInYear[monthsInYear.length - 1]?.key ?? '2026-12');
    }
  }, [monthsInYear, monthKey]);

  // Keep logger defaults valid when switching school or month
  useEffect(() => {
    if (!staff.some((m) => m.id === logStaffId)) {
      setLogStaffId(staff[0]?.id ?? '');
    }
  }, [staff, logStaffId]);

  useEffect(() => {
    const dates = getMonthSchoolDates(monthKey);
    if (dates.length > 0 && !logDate.startsWith(monthKey)) {
      setLogDate(dates[dates.length - 1]);
    }
  }, [monthKey, logDate]);

  // Keep class scope valid when switching school
  useEffect(() => {
    if (
      studentScope !== 'all' &&
      !classes.some((c) => c.id === studentScope)
    ) {
      setStudentScope('all');
    }
  }, [classes, studentScope]);

  const currentMonthMeta = useMemo(
    () =>
      ACADEMIC_MONTHS.find((m) => m.key === monthKey) ?? ACADEMIC_MONTHS[3],
    [monthKey]
  );

  const isMonthArchived = useMemo(
    () => archivedMonths.some((r) => r.monthKey === monthKey),
    [archivedMonths, monthKey]
  );

  const getStudentEntries = useCallback(
    (student: Student, targetMonthKey: string): StudentDayLogEntry[] => {
      const key = getStudentMonthLogKey(student.id, targetMonthKey);
      return studentLogs[key] ?? generateStudentMonthEntries(student, targetMonthKey);
    },
    [studentLogs]
  );

  const getStaffEntries = useCallback(
    (member: StaffMember, targetMonthKey: string): StaffDayLogEntry[] => {
      const key = getStaffMonthLogKey(member.id, targetMonthKey);
      return staffLogs[key] ?? generateStaffMonthEntries(member, targetMonthKey);
    },
    [staffLogs]
  );

  // Scoped students
  const scopedStudents = useMemo(() => {
    if (studentScope === 'all') return students;
    return students.filter((s) => s.classId === studentScope);
  }, [students, studentScope]);

  // Student breakdown rows & KPIs
  const studentRows = useMemo(() => {
    return scopedStudents.map((student) => {
      const entries = getStudentEntries(student, monthKey);
      const summary = computeStudentMonthSummary(entries);
      const cls = classes.find((c) => c.id === student.classId);
      return { student, cls, summary };
    });
  }, [scopedStudents, monthKey, classes, getStudentEntries]);

  const studentKpis = useMemo(() => {
    let totalPresent = 0;
    let totalExcused = 0;
    let totalUnexcused = 0;
    let totalLate = 0;
    let totalDays = 0;
    for (const r of studentRows) {
      totalPresent += r.summary.present;
      totalExcused += r.summary.excused;
      totalUnexcused += r.summary.unexcused;
      totalLate += r.summary.late;
      totalDays += r.summary.totalDays;
    }
    const rate =
      totalDays > 0
        ? Math.round(((totalPresent + totalLate) / totalDays) * 1000) / 10
        : 100;
    return { rate, totalPresent, totalExcused, totalUnexcused, totalLate };
  }, [studentRows]);

  // Student monthly trend series across the selected academic year
  const studentTrendData = useMemo(() => {
    return monthsInYear.map((m) => {
      let present = 0;
      let absences = 0;
      let lates = 0;
      let totalDays = 0;
      for (const st of scopedStudents) {
        const sum = computeStudentMonthSummary(getStudentEntries(st, m.key));
        present += sum.present;
        absences += sum.excused + sum.unexcused;
        lates += sum.late;
        totalDays += sum.totalDays;
      }
      const rate =
        totalDays > 0
          ? Math.round(((present + lates) / totalDays) * 1000) / 10
          : 100;
      return {
        monthKey: m.key,
        label: lang === 'ar' ? m.shortAr : m.shortFr,
        fullLabel: lang === 'ar' ? m.labelAr : m.labelFr,
        present,
        absences,
        lates,
        rate,
      };
    });
  }, [monthsInYear, scopedStudents, getStudentEntries, lang]);

  // Staff role filtering
  const filteredStaff = useMemo(() => {
    if (staffRoleFilter === 'all') return staff;
    return staff.filter((m) => {
      const k = m.roleKey;
      if (staffRoleFilter === 'educator') {
        return k === 'educator' || (!k && m.roleAr.includes('مربية'));
      }
      if (staffRoleFilter === 'teacher') {
        return k === 'teacher' || (!k && m.roleAr.includes('أستاذ'));
      }
      if (staffRoleFilter === 'driver') {
        return k === 'driver' || (!k && m.roleAr.includes('سائق'));
      }
      return (
        k === 'accountant' ||
        k === 'pedagogical_director' ||
        k === 'cleaner' ||
        k === 'guard'
      );
    });
  }, [staff, staffRoleFilter]);

  const staffRows = useMemo(() => {
    return filteredStaff.map((member) => {
      const entries = getStaffEntries(member, monthKey);
      const summary = computeStaffMonthSummary(entries);
      return { member, summary };
    });
  }, [filteredStaff, monthKey, getStaffEntries]);

  const staffKpis = useMemo(() => {
    let totalWorking = 0;
    let totalAbsent = 0;
    let totalLateCount = 0;
    let totalLateMinutes = 0;
    let totalLeaves = 0;
    let totalExpected = 0;
    for (const r of staffRows) {
      totalWorking += r.summary.workingDays;
      totalAbsent += r.summary.absentDays;
      totalLateCount += r.summary.lateCount;
      totalLateMinutes += r.summary.lateMinutes;
      totalLeaves += r.summary.leaveDays;
      totalExpected += Math.max(0, r.summary.totalDays - r.summary.leaveDays);
    }
    const rate =
      totalExpected > 0
        ? Math.round((totalWorking / totalExpected) * 1000) / 10
        : 100;
    return {
      rate,
      totalWorking,
      totalAbsent,
      totalLateCount,
      totalLateMinutes,
      totalLeaves,
    };
  }, [staffRows]);

  const selectedScopeLabel = useMemo(() => {
    if (studentScope === 'all') {
      return lang === 'ar' ? 'كامل المؤسسة' : "Tout l'établissement";
    }
    const cls = classes.find((c) => c.id === studentScope);
    return cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : '';
  }, [studentScope, classes, lang]);

  const roleLabels: Record<StaffRoleFilter, string> = {
    all: lang === 'ar' ? 'كل الموظفين' : 'Tout le personnel',
    educator: lang === 'ar' ? 'مربيات' : 'Éducatrices',
    teacher: lang === 'ar' ? 'أساتذة' : 'Enseignants',
    driver: lang === 'ar' ? 'سائقون' : 'Chauffeurs',
    admin_ops: lang === 'ar' ? 'إداريون وخدمات' : 'Admin & Services',
  };

  const handleOpenPrint = () => {
    if (subTab === 'students') {
      setPrintPayload({
        kind: 'students',
        monthMeta: currentMonthMeta,
        scopeLabel: selectedScopeLabel,
        isArchived: isMonthArchived,
        kpis: studentKpis,
        rows: studentRows.map((r) => ({
          id: r.student.id,
          name: lang === 'ar' ? r.student.fullNameAr : r.student.fullNameFr,
          groupName: r.cls
            ? lang === 'ar'
              ? r.cls.nameAr
              : r.cls.nameFr
            : '—',
          present: r.summary.present,
          excused: r.summary.excused,
          unexcused: r.summary.unexcused,
          late: r.summary.late,
          rate: r.summary.attendanceRate,
        })),
      });
    } else {
      setPrintPayload({
        kind: 'staff',
        monthMeta: currentMonthMeta,
        scopeLabel: roleLabels[staffRoleFilter],
        isArchived: isMonthArchived,
        kpis: {
          rate: staffKpis.rate,
          totalWorking: staffKpis.totalWorking,
          totalAbsent: staffKpis.totalAbsent,
          totalLateMinutes: staffKpis.totalLateMinutes,
          totalLeaves: staffKpis.totalLeaves,
        },
        rows: staffRows.map((r) => ({
          id: r.member.id,
          name: lang === 'ar' ? r.member.fullNameAr : r.member.fullNameFr,
          role: lang === 'ar' ? r.member.roleAr : r.member.roleFr,
          workingDays: r.summary.workingDays,
          absentDays: r.summary.absentDays,
          lateCount: r.summary.lateCount,
          lateMinutes: r.summary.lateMinutes,
          leaveDays: r.summary.leaveDays,
          rate: r.summary.attendanceRate,
        })),
      });
    }
  };

  const handleSubmitStaffLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logStaffId || !logDate) return;
    const entryMonthKey = logDate.slice(0, 7);
    const entry: StaffDayLogEntry = {
      date: logDate,
      status: logStatus,
      checkIn:
        logStatus === 'present' || logStatus === 'late' ? logCheckIn : undefined,
      checkOut:
        logStatus === 'present' || logStatus === 'late'
          ? logCheckOut
          : undefined,
      lateMinutes: logStatus === 'late' ? Math.max(1, logLateMins) : 0,
      noteAr:
        logNote.trim() ||
        (logStatus === 'present'
          ? 'تسجيل دخول/خروج منتظم'
          : logStatus === 'late'
          ? 'تأخر مسجل من طرف الإدارة'
          : logStatus === 'leave'
          ? 'عطلة معتمدة'
          : 'غياب مسجل'),
      noteFr:
        logNote.trim() ||
        (logStatus === 'present'
          ? 'Pointage normal'
          : logStatus === 'late'
          ? 'Retard enregistré'
          : logStatus === 'leave'
          ? 'Congé approuvé'
          : 'Absence enregistrée'),
    };
    onLogStaffAttendance(logStaffId, entryMonthKey, entry);
    setLogNote('');
  };

  const rateBadgeClass = (rate: number) =>
    rate >= 90
      ? 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/25'
      : rate >= 80
      ? 'bg-[#F59E0B]/15 text-[#92400E] border-[#F59E0B]/30'
      : 'bg-red-500/12 text-red-700 border-red-300/70';

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Top Header Hub Card */}
      <section className="rounded-2xl card-surface p-5 sm:p-6 space-y-5">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">
                {lang === 'ar'
                  ? 'تقارير وأرشيف الحضور والغياب'
                  : 'Rapports & Archives de Présence'}
              </h2>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${
                  isMonthArchived
                    ? 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20'
                    : 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/25'
                }`}
              >
                {isMonthArchived ? (
                  <Lock className="w-3 h-3" />
                ) : (
                  <CheckCircle2 className="w-3 h-3" />
                )}
                <span>
                  {isMonthArchived
                    ? lang === 'ar'
                      ? 'شهر مؤرشف ومغلق'
                      : 'Mois archivé'
                    : lang === 'ar'
                    ? 'شهر جاري نشط'
                    : 'Mois actif'}
                </span>
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500">
              {lang === 'ar'
                ? 'تحليل شهري متكامل للتلاميذ والموظفين مع أرشيف دائم وإصدار تقارير رسمية للطباعة.'
                : 'Analyses mensuelles élèves & personnel avec archive permanente et rapports officiels imprimables.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setArchiveOpen(true)}
              className="inline-flex items-center gap-2 h-10 px-4 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-800 hover:border-[#1E3A8A] hover:text-[#1E3A8A] transition-colors whitespace-nowrap"
            >
              <Archive className="w-4 h-4 text-[#F59E0B] shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'الأرشيف السنوي والشهري'
                  : 'Archives'}
              </span>
              <span className="px-2 py-0.5 rounded-full bg-slate-100 text-[11px] font-extrabold text-slate-700 tabular-nums">
                {archivedMonths.length}
              </span>
            </button>

            <button
              type="button"
              onClick={handleOpenPrint}
              className="inline-flex items-center gap-2 h-10 px-5 rounded-xl bg-[#1E3A8A] text-white text-sm font-bold hover:bg-[#172554] transition-colors shadow-sm whitespace-nowrap"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'طباعة التقرير الرسمي'
                  : 'Imprimer le rapport'}
              </span>
            </button>
          </div>
        </div>

        {/* Sub-Tabs & Global Period Filters */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pt-4 border-t border-slate-100">
          {!hideInternalTabs ? (
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 self-start">
            <button
              type="button"
              onClick={() => setSubTab('students')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                subTab === 'students'
                  ? 'bg-[#0D9488] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <Users className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar' ? 'تقارير التلاميذ' : 'Rapports Élèves'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('staff')}
              className={`inline-flex items-center gap-2 px-4 py-2 rounded-lg text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
                subTab === 'staff'
                  ? 'bg-[#0D9488] text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <GraduationCap className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar' ? 'تقارير الموظفين' : 'Rapports Personnel'}
              </span>
            </button>
          </div>
          ) : (
            <div className="text-xs font-extrabold text-[#1E3A8A] flex items-center gap-2">
              {subTab === 'students' ? (
                <>
                  <Users className="w-4 h-4 text-[#0D9488]" />
                  <span>{lang === 'ar' ? 'تحليلات حضور التلاميذ' : 'Analyse présences élèves'}</span>
                </>
              ) : (
                <>
                  <GraduationCap className="w-4 h-4 text-[#0D9488]" />
                  <span>{lang === 'ar' ? 'مصفوفة حضور الموظفين والأرشيف' : 'Matrice personnel & archive'}</span>
                </>
              )}
            </div>
          )}

          {/* Period & Scope Controls */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5">
              <CalendarDays className="w-4 h-4 text-[#0D9488] shrink-0" />
              <select
                aria-label={lang === 'ar' ? 'السنة الدراسية' : 'Année scolaire'}
                value={academicYear}
                onChange={(e) => setAcademicYear(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 tabular-nums"
              >
                {ACADEMIC_YEARS.map((yr) => (
                  <option key={yr} value={yr}>
                    {yr}
                  </option>
                ))}
              </select>
            </div>

            <select
              aria-label={lang === 'ar' ? 'الشهر' : 'Mois'}
              value={monthKey}
              onChange={(e) => setMonthKey(e.target.value)}
              className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              {monthsInYear.map((m) => (
                <option key={m.key} value={m.key}>
                  {lang === 'ar' ? m.labelAr : m.labelFr}
                </option>
              ))}
            </select>

            {subTab === 'students' ? (
              <select
                aria-label={lang === 'ar' ? 'نطاق التقرير' : 'Portée'}
                value={studentScope}
                onChange={(e) => setStudentScope(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              >
                <option value="all">
                  {lang === 'ar'
                    ? 'كامل المؤسسة (كل الأفواج)'
                    : "Tout l'établissement"}
                </option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {lang === 'ar' ? cls.nameAr : cls.nameFr}
                  </option>
                ))}
              </select>
            ) : (
              <select
                aria-label={lang === 'ar' ? 'تصفية حسب الوظيفة' : 'Fonction'}
                value={staffRoleFilter}
                onChange={(e) =>
                  setStaffRoleFilter(e.target.value as StaffRoleFilter)
                }
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              >
                {(Object.keys(roleLabels) as StaffRoleFilter[]).map((key) => (
                  <option key={key} value={key}>
                    {roleLabels[key]}
                  </option>
                ))}
              </select>
            )}

            {!isMonthArchived && (
              <button
                type="button"
                onClick={() => onArchiveMonth(academicYear, monthKey)}
                className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#F59E0B]/15 hover:bg-[#F59E0B] text-[#92400E] hover:text-slate-950 border border-[#F59E0B]/40 text-xs font-bold transition-colors whitespace-nowrap"
              >
                <Archive className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {lang === 'ar' ? 'إغلاق وأرشفة الشهر' : 'Clôturer & archiver'}
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* ==================== TAB 1: STUDENT ATTENDANCE ANALYTICS ==================== */}
      {subTab === 'students' && (
        <div className="space-y-5">
          {/* 5 Summary KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {lang === 'ar' ? 'نسبة الحضور الشهرية' : 'Taux mensuel'}
                </p>
                <UserCheck className="w-4 h-4 text-[#0D9488]" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums">
                {studentKpis.rate}%
              </p>
            </div>

            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {lang === 'ar' ? 'إجمالي أيام الحضور' : 'Jours présents'}
                </p>
                <CheckCircle2 className="w-4 h-4 text-[#0D9488]" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0D9488] tabular-nums">
                {studentKpis.totalPresent}
              </p>
            </div>

            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {lang === 'ar' ? 'غياب مبرر' : 'Abs. justifiées'}
                </p>
                <FileCheck2 className="w-4 h-4 text-[#1E3A8A]" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums">
                {studentKpis.totalExcused}
              </p>
            </div>

            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {lang === 'ar' ? 'غياب غير مبرر' : 'Abs. injustifiées'}
                </p>
                <UserX className="w-4 h-4 text-red-600" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-red-600 tabular-nums">
                {studentKpis.totalUnexcused}
              </p>
            </div>

            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2 col-span-2 sm:col-span-1">
              <div className="flex items-center justify-between">
                <p className="text-xs font-semibold text-slate-500">
                  {lang === 'ar' ? 'التأخرات الصباحية' : 'Retards'}
                </p>
                <Clock className="w-4 h-4 text-[#D97706]" />
              </div>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#D97706] tabular-nums">
                {studentKpis.totalLate}
              </p>
            </div>
          </div>

          {/* Monthly Trend Bar + Line Chart */}
          <section className="rounded-2xl card-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'ar'
                    ? `منحنى تطور الحضور والغياب — ${academicYear}`
                    : `Évolution mensuelle de la présence — ${academicYear}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar'
                    ? `النطاق: ${selectedScopeLabel} · انقر على أي شهر أدناه لعرض تفاصيله`
                    : `Portée : ${selectedScopeLabel}`}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-4 text-xs font-semibold text-slate-600">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-xs bg-[#0D9488]" />
                  {lang === 'ar' ? 'أيام الحضور' : 'Présences'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-2.5 rounded-xs bg-[#F59E0B]" />
                  {lang === 'ar' ? 'الغيابات والتأخر' : 'Abs. & Retards'}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3 h-0.5 bg-[#1E3A8A]" />
                  {lang === 'ar' ? 'نسبة الحضور %' : 'Taux %'}
                </span>
              </div>
            </div>

            <div className="h-[250px] sm:h-[280px] w-full" dir="ltr">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart
                  data={studentTrendData.map((d) => ({
                    ...d,
                    issues: d.absences + d.lates,
                  }))}
                  margin={{ top: 10, right: 12, left: 0, bottom: 0 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#E2E8F0"
                    vertical={false}
                  />
                  <XAxis
                    dataKey="label"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fill: '#64748B', fontSize: 12, fontWeight: 600 }}
                  />
                  <YAxis
                    yAxisId="left"
                    axisLine={false}
                    tickLine={false}
                    width={42}
                    tick={{ fill: '#64748B', fontSize: 11 }}
                  />
                  <YAxis
                    yAxisId="right"
                    orientation="right"
                    domain={[60, 100]}
                    axisLine={false}
                    tickLine={false}
                    width={44}
                    tick={{ fill: '#1E3A8A', fontSize: 11 }}
                    tickFormatter={(v: number) => `${v}%`}
                  />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (!active || !payload || payload.length === 0) {
                        return null;
                      }
                      const row = payload[0].payload as {
                        fullLabel: string;
                        present: number;
                        absences: number;
                        lates: number;
                        rate: number;
                      };
                      return (
                        <div
                          dir={lang === 'ar' ? 'rtl' : 'ltr'}
                          className="rounded-xl bg-[#1E3A8A] text-white px-3.5 py-2.5 shadow-xl border border-white/15 text-xs space-y-1.5 min-w-[175px]"
                        >
                          <p className="font-bold border-b border-white/15 pb-1">
                            {row.fullLabel}
                          </p>
                          <div className="flex justify-between tabular-nums">
                            <span className="text-blue-100">
                              {lang === 'ar' ? 'النسبة:' : 'Taux :'}
                            </span>
                            <span className="font-extrabold text-teal-300">
                              {row.rate}%
                            </span>
                          </div>
                          <div className="flex justify-between tabular-nums">
                            <span className="text-blue-100">
                              {lang === 'ar' ? 'حضور:' : 'Présents :'}
                            </span>
                            <span className="font-bold">{row.present}</span>
                          </div>
                          <div className="flex justify-between tabular-nums">
                            <span className="text-blue-100">
                              {lang === 'ar' ? 'غياب:' : 'Absences :'}
                            </span>
                            <span className="font-bold text-red-300">
                              {row.absences}
                            </span>
                          </div>
                          <div className="flex justify-between tabular-nums">
                            <span className="text-blue-100">
                              {lang === 'ar' ? 'تأخر:' : 'Retards :'}
                            </span>
                            <span className="font-bold text-amber-300">
                              {row.lates}
                            </span>
                          </div>
                        </div>
                      );
                    }}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="present"
                    fill="#0D9488"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={28}
                  />
                  <Bar
                    yAxisId="left"
                    dataKey="issues"
                    fill="#F59E0B"
                    radius={[6, 6, 0, 0]}
                    maxBarSize={20}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="rate"
                    stroke="#1E3A8A"
                    strokeWidth={2.5}
                    dot={{ r: 4, fill: '#1E3A8A', stroke: '#fff', strokeWidth: 1.5 }}
                    activeDot={{ r: 6, fill: '#0D9488', stroke: '#fff', strokeWidth: 2 }}
                  />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Detailed Student Breakdown Table */}
          <section className="rounded-2xl card-surface overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'ar'
                    ? `جدول مواظبة التلاميذ — ${currentMonthMeta.labelAr}`
                    : `Détail d'assiduité des élèves — ${currentMonthMeta.labelFr}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {selectedScopeLabel} · {studentRows.length}{' '}
                  {lang === 'ar' ? 'تلميذ' : 'élèves'} ·{' '}
                  {currentMonthMeta.workingDays}{' '}
                  {lang === 'ar' ? 'يوم دراسي' : 'jours ouvrés'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50/80 text-xs text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-5 text-start font-bold">
                      {lang === 'ar' ? 'التلميذ(ة)' : 'Élève'}
                    </th>
                    <th className="py-3 px-3 text-start font-bold">
                      {lang === 'ar' ? 'الفوج' : 'Groupe'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'أيام الحضور' : 'Présent'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'غياب مبرر' : 'Justifié'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'غياب غير مبرر' : 'Injustifié'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'تأخرات' : 'Retards'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'النسبة' : 'Taux'}
                    </th>
                    <th className="py-3 px-5 text-end font-bold">
                      {lang === 'ar' ? 'السجل المؤرشف' : 'Historique'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {studentRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-sm text-slate-500"
                      >
                        {lang === 'ar'
                          ? 'لا يوجد تلاميذ في هذا النطاق.'
                          : 'Aucun élève dans cette sélection.'}
                      </td>
                    </tr>
                  ) : (
                    studentRows.map(({ student, cls, summary }) => {
                      const sName =
                        lang === 'ar' ? student.fullNameAr : student.fullNameFr;
                      return (
                        <tr
                          key={student.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3 min-w-[180px]">
                              <Avatar
                                name={sName}
                                src={student.avatarUrl}
                                size="sm"
                                tone={cls?.accentColor ?? 'teal'}
                              />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate">
                                  {sName}
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span
                                    dir="ltr"
                                    className="font-mono text-[10px] font-bold text-[#1E3A8A] bg-[#1E3A8A]/8 px-1.5 py-0.2 rounded"
                                  >
                                    {getStudentOfficialId(student)}
                                  </span>
                                  <span className="text-[11px] text-slate-500 truncate">
                                    {lang === 'ar'
                                      ? student.parentNameAr
                                      : student.parentNameFr}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-xs font-semibold text-slate-600 whitespace-nowrap">
                            {cls
                              ? lang === 'ar'
                                ? cls.nameAr
                                : cls.nameFr
                              : '—'}
                          </td>
                          <td className="py-3.5 px-3 text-center font-extrabold text-[#0D9488] tabular-nums">
                            {summary.present}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-[#1E3A8A] tabular-nums">
                            {summary.excused}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-red-600 tabular-nums">
                            {summary.unexcused}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-[#D97706] tabular-nums">
                            {summary.late}
                          </td>
                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold border tabular-nums ${rateBadgeClass(
                                summary.attendanceRate
                              )}`}
                            >
                              {summary.attendanceRate}%
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-end whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setLogTarget({ kind: 'student', student })
                              }
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-100 hover:bg-[#1E3A8A] text-slate-700 hover:text-white text-xs font-bold transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {lang === 'ar' ? 'عرض السجل' : 'Voir journal'}
                              </span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* ==================== TAB 2: STAFF MONTHLY ATTENDANCE ==================== */}
      {subTab === 'staff' && (
        <div className="space-y-5">
          {/* 5 Staff KPIs */}
          <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-5 gap-3.5">
            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                {lang === 'ar' ? 'نسبة مواظبة الطاقم' : 'Assiduité équipe'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums">
                {staffKpis.rate}%
              </p>
            </div>
            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                {lang === 'ar' ? 'أيام العمل الفعلية' : 'Jours travaillés'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#0D9488] tabular-nums">
                {staffKpis.totalWorking}
              </p>
            </div>
            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                {lang === 'ar' ? 'أيام الغياب' : 'Absences'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-red-600 tabular-nums">
                {staffKpis.totalAbsent}
              </p>
            </div>
            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2">
              <p className="text-xs font-semibold text-slate-500">
                {lang === 'ar' ? 'التأخرات (عدد / دقيقة)' : 'Retards (nb / min)'}
              </p>
              <p className="text-xl sm:text-2xl font-extrabold text-[#D97706] tabular-nums">
                {staffKpis.totalLateCount}{' '}
                <span className="text-xs font-bold text-slate-500">
                  ({staffKpis.totalLateMinutes}
                  {lang === 'ar' ? 'د' : 'm'})
                </span>
              </p>
            </div>
            <div className="rounded-2xl card-surface p-4 flex flex-col justify-between gap-2 col-span-2 sm:col-span-1">
              <p className="text-xs font-semibold text-slate-500">
                {lang === 'ar' ? 'العطل المعتمدة' : 'Congés approuvés'}
              </p>
              <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums">
                {staffKpis.totalLeaves}
              </p>
            </div>
          </div>

          {/* Quick Daily Staff Check-in / Check-out Logger */}
          <section className="rounded-2xl card-surface overflow-hidden">
            <button
              type="button"
              onClick={() => setLoggerOpen((v) => !v)}
              className="w-full px-5 py-4 flex items-center justify-between gap-3 bg-slate-50/70 hover:bg-slate-50 transition-colors border-b border-slate-100"
            >
              <div className="flex items-center gap-2.5">
                <span className="w-8 h-8 rounded-lg bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
                  <Plus className="w-4 h-4" />
                </span>
                <div className="text-start">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {lang === 'ar'
                      ? 'تسجيل حضور وانصراف موظف (سريع)'
                      : 'Pointage rapide entrée / sortie'}
                  </h3>
                  <p className="text-[11px] text-slate-500">
                    {lang === 'ar'
                      ? 'يُحدّث مصفوفة الشهر والمؤشرات فور الحفظ.'
                      : 'Met à jour immédiatement la matrice mensuelle.'}
                  </p>
                </div>
              </div>
              <span className="text-xs font-bold text-[#1E3A8A]">
                {loggerOpen
                  ? lang === 'ar'
                    ? 'إخفاء'
                    : 'Masquer'
                  : lang === 'ar'
                  ? 'فتح النموذج'
                  : 'Ouvrir'}
              </span>
            </button>

            {loggerOpen && (
              <form
                onSubmit={handleSubmitStaffLog}
                className="p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
              >
                <div className="lg:col-span-2 space-y-1">
                  <label className="text-xs font-bold text-slate-600">
                    {lang === 'ar' ? 'الموظف' : 'Employé'}
                  </label>
                  <select
                    value={logStaffId}
                    onChange={(e) => setLogStaffId(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                  >
                    {staff.map((m) => (
                      <option key={m.id} value={m.id}>
                        {lang === 'ar' ? m.fullNameAr : m.fullNameFr} —{' '}
                        {lang === 'ar' ? m.roleAr : m.roleFr}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">
                    {lang === 'ar' ? 'التاريخ' : 'Date'}
                  </label>
                  <input
                    type="date"
                    value={logDate}
                    onChange={(e) => setLogDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 tabular-nums"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-600">
                    {lang === 'ar' ? 'الحالة' : 'Statut'}
                  </label>
                  <select
                    value={logStatus}
                    onChange={(e) =>
                      setLogStatus(e.target.value as StaffDayStatus)
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
                  >
                    <option value="present">
                      {lang === 'ar' ? 'حاضر منتظم' : 'Présent'}
                    </option>
                    <option value="late">
                      {lang === 'ar' ? 'متأخر' : 'En retard'}
                    </option>
                    <option value="leave">
                      {lang === 'ar' ? 'عطلة معتمدة' : 'Congé approuvé'}
                    </option>
                    <option value="absent">
                      {lang === 'ar' ? 'غائب' : 'Absent'}
                    </option>
                  </select>
                </div>

                {(logStatus === 'present' || logStatus === 'late') && (
                  <div className="flex items-end gap-2">
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-bold text-slate-600">
                        {lang === 'ar' ? 'الدخول' : 'Entrée'}
                      </label>
                      <input
                        type="time"
                        value={logCheckIn}
                        onChange={(e) => setLogCheckIn(e.target.value)}
                        className="w-full h-10 px-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 tabular-nums"
                      />
                    </div>
                    <div className="flex-1 space-y-1">
                      <label className="text-xs font-bold text-slate-600">
                        {lang === 'ar' ? 'الخروج' : 'Sortie'}
                      </label>
                      <input
                        type="time"
                        value={logCheckOut}
                        onChange={(e) => setLogCheckOut(e.target.value)}
                        className="w-full h-10 px-2 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 tabular-nums"
                      />
                    </div>
                  </div>
                )}

                {logStatus === 'late' && (
                  <div className="space-y-1">
                    <label className="text-xs font-bold text-slate-600">
                      {lang === 'ar' ? 'دقائق التأخر' : 'Minutes'}
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={240}
                      value={logLateMins}
                      onChange={(e) => setLogLateMins(Number(e.target.value))}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 tabular-nums"
                    />
                  </div>
                )}

                <div
                  className={
                    logStatus === 'late' ? 'lg:col-span-5 space-y-1' : 'sm:col-span-2 lg:col-span-5 space-y-1'
                  }
                >
                  <input
                    type="text"
                    value={logNote}
                    onChange={(e) => setLogNote(e.target.value)}
                    placeholder={
                      lang === 'ar'
                        ? 'ملاحظة اختيارية (مثلاً: شهادة طبية، سبب التأخر...)'
                        : 'Note optionnelle (certificat, motif de retard...)'
                    }
                    className="w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400"
                  />
                </div>

                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-bold shadow-xs transition-colors whitespace-nowrap"
                >
                  {lang === 'ar' ? 'حفظ التسجيل' : 'Enregistrer'}
                </button>
              </form>
            )}
          </section>

          {/* Staff Monthly Matrix Table */}
          <section className="rounded-2xl card-surface overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {lang === 'ar'
                    ? `مصفوفة الحضور الشهري للموظفين — ${currentMonthMeta.labelAr}`
                    : `Matrice mensuelle du personnel — ${currentMonthMeta.labelFr}`}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {roleLabels[staffRoleFilter]} · {staffRows.length}{' '}
                  {lang === 'ar' ? 'موظف' : 'membres'}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50/80 text-xs text-slate-500 border-b border-slate-100">
                  <tr>
                    <th className="py-3 px-5 text-start font-bold">
                      {lang === 'ar' ? 'الموظف' : 'Employé'}
                    </th>
                    <th className="py-3 px-3 text-start font-bold">
                      {lang === 'ar' ? 'الوظيفة' : 'Fonction'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'أيام العمل الفعلية' : 'Travaillés'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'أيام الغياب' : 'Absences'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'التأخرات (عدد / دقيقة)' : 'Retards'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'العطل المعتمدة' : 'Congés'}
                    </th>
                    <th className="py-3 px-3 text-center font-bold">
                      {lang === 'ar' ? 'المواظبة' : 'Taux'}
                    </th>
                    <th className="py-3 px-5 text-end font-bold">
                      {lang === 'ar' ? 'السجل' : 'Journal'}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {staffRows.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="py-10 text-center text-sm text-slate-500"
                      >
                        {lang === 'ar'
                          ? 'لا يوجد موظفون ضمن هذا الفلتر.'
                          : 'Aucun employé pour ce filtre.'}
                      </td>
                    </tr>
                  ) : (
                    staffRows.map(({ member, summary }) => {
                      const mName =
                        lang === 'ar' ? member.fullNameAr : member.fullNameFr;
                      return (
                        <tr
                          key={member.id}
                          className="hover:bg-slate-50/70 transition-colors"
                        >
                          <td className="py-3.5 px-5">
                            <div className="flex items-center gap-3 min-w-[180px]">
                              <Avatar name={mName} size="sm" tone={member.tone} />
                              <div className="min-w-0">
                                <p className="font-bold text-slate-900 truncate">
                                  {mName}
                                </p>
                                <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
                                  <span
                                    dir="ltr"
                                    className="font-mono text-[10px] font-bold text-[#1E3A8A] bg-[#1E3A8A]/8 px-1.5 py-0.2 rounded"
                                  >
                                    {getStaffOfficialId(member)}
                                  </span>
                                  <span
                                    dir="ltr"
                                    className="text-[11px] text-slate-500 tabular-nums text-start"
                                  >
                                    {member.phone}
                                  </span>
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3.5 px-3 text-xs font-semibold text-slate-600 whitespace-nowrap">
                            {lang === 'ar' ? member.roleAr : member.roleFr}
                          </td>
                          <td className="py-3.5 px-3 text-center font-extrabold text-[#0D9488] tabular-nums">
                            {summary.workingDays}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-red-600 tabular-nums">
                            {summary.absentDays}
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-[#D97706] tabular-nums whitespace-nowrap">
                            {summary.lateCount}{' '}
                            <span className="text-[11px] text-slate-500 font-semibold">
                              ({summary.lateMinutes}
                              {lang === 'ar' ? 'د' : 'm'})
                            </span>
                          </td>
                          <td className="py-3.5 px-3 text-center font-bold text-[#1E3A8A] tabular-nums">
                            {summary.leaveDays}
                          </td>
                          <td className="py-3.5 px-3 text-center whitespace-nowrap">
                            <span
                              className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-extrabold border tabular-nums ${rateBadgeClass(
                                summary.attendanceRate
                              )}`}
                            >
                              {summary.attendanceRate}%
                            </span>
                          </td>
                          <td className="py-3.5 px-5 text-end whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() =>
                                setLogTarget({
                                  kind: 'staff',
                                  staffMember: member,
                                })
                              }
                              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-lg bg-slate-100 hover:bg-[#1E3A8A] text-slate-700 hover:text-white text-xs font-bold transition-colors"
                            >
                              <Eye className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {lang === 'ar' ? 'عرض السجل' : 'Voir journal'}
                              </span>
                            </button>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}

      {/* Individual Student / Staff Archived Log Modal */}
      <AttendanceLogModal
        target={logTarget}
        monthKey={monthKey}
        onChangeMonth={(mk) => {
          const found = ACADEMIC_MONTHS.find((m) => m.key === mk);
          if (found) setAcademicYear(found.academicYear);
          setMonthKey(mk);
        }}
        onClose={() => setLogTarget(null)}
        classes={classes}
        studentLogs={studentLogs}
        staffLogs={staffLogs}
        onUpdateStudentDayStatus={onUpdateStudentDayStatus}
        lang={lang}
        getStudentEntries={getStudentEntries}
        getStaffEntries={getStaffEntries}
      />

      {/* Historical Archive Slide-Over Drawer */}
      <AttendanceArchiveDrawer
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        archivedMonths={archivedMonths}
        students={students}
        staff={staff}
        classes={classes}
        activeYear={academicYear}
        activeMonthKey={monthKey}
        lang={lang}
        onJumpToMonth={(yr, mk) => {
          setAcademicYear(yr);
          setMonthKey(mk);
        }}
        onInspectStudent={(student, mk) => {
          const found = ACADEMIC_MONTHS.find((m) => m.key === mk);
          if (found) setAcademicYear(found.academicYear);
          setMonthKey(mk);
          setSubTab('students');
          setLogTarget({ kind: 'student', student });
        }}
        onInspectStaff={(member, mk) => {
          const found = ACADEMIC_MONTHS.find((m) => m.key === mk);
          if (found) setAcademicYear(found.academicYear);
          setMonthKey(mk);
          setSubTab('staff');
          setLogTarget({ kind: 'staff', staffMember: member });
        }}
        getStudentEntries={getStudentEntries}
        getStaffEntries={getStaffEntries}
      />

      {/* Official Printable A4 Report Preview Modal */}
      <AttendancePrintModal
        payload={printPayload}
        school={school}
        lang={lang}
        onClose={() => setPrintPayload(null)}
      />
    </div>
  );
};
