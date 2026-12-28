import React, { useMemo } from 'react';
import {
  CalendarDays,
  CheckCircle2,
  Clock,
  FileCheck2,
  History,
  UserX,
  X,
} from 'lucide-react';
import type {
  AcademicMonthMeta,
  ClassGroup,
  Language,
  StaffDayLogEntry,
  StaffMember,
  Student,
  StudentDayLogEntry,
  StudentDayStatus,
} from '../../types';
import {
  ACADEMIC_MONTHS,
  computeStaffMonthSummary,
  computeStudentMonthSummary,
  getStaffMonthLogKey,
  getStudentMonthLogKey,
} from '../../data/attendanceArchiveData';
import { formatShortDate } from '../../i18n';
import { Avatar } from '../Avatar';

export type AttendanceLogTarget =
  | { kind: 'student'; student: Student }
  | { kind: 'staff'; staffMember: StaffMember };

interface AttendanceLogModalProps {
  target: AttendanceLogTarget | null;
  monthKey: string;
  onChangeMonth: (monthKey: string) => void;
  onClose: () => void;
  classes: ClassGroup[];
  studentLogs: Record<string, StudentDayLogEntry[]>;
  staffLogs: Record<string, StaffDayLogEntry[]>;
  onUpdateStudentDayStatus: (
    studentId: string,
    monthKey: string,
    date: string,
    status: StudentDayStatus
  ) => void;
  lang: Language;
  getStudentEntries: (student: Student, monthKey: string) => StudentDayLogEntry[];
  getStaffEntries: (member: StaffMember, monthKey: string) => StaffDayLogEntry[];
}

export const AttendanceLogModal: React.FC<AttendanceLogModalProps> = ({
  target,
  monthKey,
  onChangeMonth,
  onClose,
  classes,
  studentLogs: _studentLogs,
  staffLogs: _staffLogs,
  onUpdateStudentDayStatus,
  lang,
  getStudentEntries,
  getStaffEntries,
}) => {
  const monthMeta: AcademicMonthMeta =
    ACADEMIC_MONTHS.find((m) => m.key === monthKey) ?? ACADEMIC_MONTHS[3];

  const studentEntries = useMemo(() => {
    if (!target || target.kind !== 'student') return [];
    return getStudentEntries(target.student, monthKey);
  }, [target, monthKey, getStudentEntries]);

  const staffEntries = useMemo(() => {
    if (!target || target.kind !== 'staff') return [];
    return getStaffEntries(target.staffMember, monthKey);
  }, [target, monthKey, getStaffEntries]);

  const studentSummary = useMemo(
    () => computeStudentMonthSummary(studentEntries),
    [studentEntries]
  );

  const staffSummary = useMemo(
    () => computeStaffMonthSummary(staffEntries),
    [staffEntries]
  );

  // Recent multi-month trend for quick permanent history jump
  const recentMonths = useMemo(() => {
    if (!target) return [];
    const months = ACADEMIC_MONTHS.filter(
      (m) => m.academicYear === monthMeta.academicYear
    );
    return months.map((m) => {
      if (target.kind === 'student') {
        const list = getStudentEntries(target.student, m.key);
        const s = computeStudentMonthSummary(list);
        return {
          month: m,
          rate: s.attendanceRate,
          present: s.present + s.late,
          absent: s.excused + s.unexcused,
        };
      }
      const list = getStaffEntries(target.staffMember, m.key);
      const s = computeStaffMonthSummary(list);
      return {
        month: m,
        rate: s.attendanceRate,
        present: s.workingDays,
        absent: s.absentDays,
      };
    });
  }, [target, monthMeta.academicYear, getStudentEntries, getStaffEntries]);

  if (!target) return null;

  const isStudent = target.kind === 'student';
  const name = isStudent
    ? lang === 'ar'
      ? target.student.fullNameAr
      : target.student.fullNameFr
    : lang === 'ar'
    ? target.staffMember.fullNameAr
    : target.staffMember.fullNameFr;

  const subtitle = isStudent
    ? (() => {
        const cls = classes.find((c) => c.id === target.student.classId);
        return cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : '';
      })()
    : lang === 'ar'
    ? target.staffMember.roleAr
    : target.staffMember.roleFr;

  const studentStatusBadge = (status: StudentDayStatus) => {
    switch (status) {
      case 'present':
        return {
          label: lang === 'ar' ? 'حاضر' : 'Présent',
          cls: 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/25',
          icon: <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'late':
        return {
          label: lang === 'ar' ? 'متأخر' : 'Retard',
          cls: 'bg-[#F59E0B]/15 text-[#92400E] border-[#F59E0B]/30',
          icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'excused':
        return {
          label: lang === 'ar' ? 'غياب مبرر' : 'Abs. justifiée',
          cls: 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20',
          icon: <FileCheck2 className="w-3.5 h-3.5 shrink-0" />,
        };
      case 'unexcused':
        return {
          label: lang === 'ar' ? 'غياب غير مبرر' : 'Abs. injustifiée',
          cls: 'bg-red-500/12 text-red-700 border-red-300/70',
          icon: <UserX className="w-3.5 h-3.5 shrink-0" />,
        };
    }
  };

  const staffStatusBadge = (status: StaffDayLogEntry['status']) => {
    switch (status) {
      case 'present':
        return {
          label: lang === 'ar' ? 'حاضر' : 'Présent',
          cls: 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/25',
        };
      case 'late':
        return {
          label: lang === 'ar' ? 'تأخر' : 'Retard',
          cls: 'bg-[#F59E0B]/15 text-[#92400E] border-[#F59E0B]/30',
        };
      case 'leave':
        return {
          label: lang === 'ar' ? 'عطلة معتمدة' : 'Congé approuvé',
          cls: 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20',
        };
      case 'absent':
        return {
          label: lang === 'ar' ? 'غائب' : 'Absent',
          cls: 'bg-red-500/12 text-red-700 border-red-300/70',
        };
    }
  };

  const weekdayLabel = (dateStr: string) => {
    const dt = new Date(`${dateStr}T12:00:00`);
    const daysAr = ['الأحد', 'الإثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
    const daysFr = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];
    return lang === 'ar' ? daysAr[dt.getDay()] : daysFr[dt.getDay()];
  };

  const rateVal = isStudent ? studentSummary.attendanceRate : staffSummary.attendanceRate;

  // Keep key reference tidy for memo clarity
  void getStudentMonthLogKey;
  void getStaffMonthLogKey;

  return (
    <div
      className="fixed inset-0 z-[65] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-5 bg-gradient-to-l from-[#1E3A8A] via-[#1C3275] to-[#172554] text-white flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <Avatar
              name={name}
              src={isStudent ? target.student.avatarUrl : undefined}
              size="lg"
              tone={isStudent ? 'teal' : target.staffMember.tone}
            />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-bold text-teal-200">
                  <History className="w-3 h-3" />
                  <span>
                    {lang === 'ar' ? 'السجل المؤرشف للحضور' : 'Historique archivé'}
                  </span>
                </span>
                <span className="text-[11px] text-blue-100/85 tabular-nums">
                  {monthMeta.academicYear}
                </span>
              </div>
              <h2 className="text-lg sm:text-xl font-extrabold text-white truncate mt-1">
                {name}
              </h2>
              <p className="text-xs text-blue-100/90 truncate">{subtitle}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-blue-100 hover:bg-white/15 hover:text-white transition-colors shrink-0"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5">
          {/* Month selector & summary */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <CalendarDays className="w-4 h-4 text-[#0D9488] shrink-0" />
              <label className="text-xs font-bold text-slate-600">
                {lang === 'ar' ? 'اختر الشهر:' : 'Mois :'}
              </label>
              <select
                value={monthKey}
                onChange={(e) => onChangeMonth(e.target.value)}
                className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
              >
                {ACADEMIC_MONTHS.map((m) => (
                  <option key={m.key} value={m.key}>
                    {lang === 'ar' ? m.labelAr : m.labelFr} ({m.academicYear})
                  </option>
                ))}
              </select>
            </div>

            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-slate-100 border border-slate-200 text-xs font-extrabold text-[#1E3A8A] tabular-nums self-start sm:self-auto">
              <span>{lang === 'ar' ? 'نسبة المواظبة:' : 'Assiduité :'}</span>
              <span
                className={
                  rateVal >= 90
                    ? 'text-[#0F766E]'
                    : rateVal >= 80
                    ? 'text-[#B45309]'
                    : 'text-red-600'
                }
              >
                {rateVal}%
              </span>
            </div>
          </div>

          {/* Summary KPI strip */}
          {isStudent ? (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'أيام الحضور' : 'Présences'}
                </p>
                <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-0.5">
                  {studentSummary.present}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'غياب مبرر' : 'Abs. justifiées'}
                </p>
                <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                  {studentSummary.excused}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'غياب غير مبرر' : 'Abs. injustifiées'}
                </p>
                <p className="text-2xl font-extrabold text-red-600 tabular-nums mt-0.5">
                  {studentSummary.unexcused}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'التأخرات' : 'Retards'}
                </p>
                <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-0.5">
                  {studentSummary.late}
                </p>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'أيام العمل الفعلية' : 'Jours travaillés'}
                </p>
                <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-0.5">
                  {staffSummary.workingDays}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'أيام الغياب' : 'Absences'}
                </p>
                <p className="text-2xl font-extrabold text-red-600 tabular-nums mt-0.5">
                  {staffSummary.absentDays}
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'دقائق التأخر' : 'Retard (min)'}
                </p>
                <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-0.5">
                  {staffSummary.lateMinutes}
                  <span className="text-xs font-bold ms-1">
                    {lang === 'ar' ? 'د' : 'm'}
                  </span>
                </p>
              </div>
              <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-3.5">
                <p className="text-[11px] font-semibold text-slate-500">
                  {lang === 'ar' ? 'العطل المعتمدة' : 'Congés'}
                </p>
                <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                  {staffSummary.leaveDays}
                </p>
              </div>
            </div>
          )}

          {/* Quick Year History Pills */}
          <div className="space-y-2">
            <p className="text-xs font-bold text-slate-600">
              {lang === 'ar'
                ? `ملخص أشهر السنة الدراسية (${monthMeta.academicYear})`
                : `Résumé des mois (${monthMeta.academicYear})`}
            </p>
            <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
              {recentMonths.map((item) => {
                const active = item.month.key === monthKey;
                return (
                  <button
                    key={item.month.key}
                    type="button"
                    onClick={() => onChangeMonth(item.month.key)}
                    className={`shrink-0 px-3 py-2 rounded-xl border text-start transition-all ${
                      active
                        ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-xs'
                        : 'bg-white border-slate-200 text-slate-700 hover:border-[#0D9488]'
                    }`}
                  >
                    <p className="text-[11px] font-bold">
                      {lang === 'ar' ? item.month.shortAr : item.month.shortFr}
                    </p>
                    <p
                      className={`text-xs font-extrabold tabular-nums mt-0.5 ${
                        active ? 'text-teal-300' : 'text-[#0D9488]'
                      }`}
                    >
                      {item.rate}%
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Daily Archived Log Table */}
          <div className="rounded-2xl border border-slate-200 overflow-hidden">
            <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <h3 className="text-xs font-extrabold text-slate-800">
                {lang === 'ar'
                  ? `السجل اليومي المفصل — ${monthMeta.labelAr}`
                  : `Journal quotidien détaillé — ${monthMeta.labelFr}`}
              </h3>
              <span className="text-[11px] font-semibold text-slate-500 tabular-nums">
                {isStudent ? studentEntries.length : staffEntries.length}{' '}
                {lang === 'ar' ? 'يوم دراسي' : 'jours'}
              </span>
            </div>

            <div className="overflow-x-auto max-h-[300px]">
              <table className="w-full text-xs">
                <thead className="bg-slate-50/90 text-slate-500 sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-4 text-start font-bold">
                      {lang === 'ar' ? 'التاريخ' : 'Date'}
                    </th>
                    <th className="py-2.5 px-3 text-start font-bold">
                      {lang === 'ar' ? 'الحالة' : 'Statut'}
                    </th>
                    <th className="py-2.5 px-3 text-start font-bold">
                      {isStudent
                        ? lang === 'ar'
                          ? 'وقت الدخول'
                          : 'Entrée'
                        : lang === 'ar'
                        ? 'الدخول / الخروج'
                        : 'Entrée / Sortie'}
                    </th>
                    <th className="py-2.5 px-4 text-start font-bold">
                      {lang === 'ar' ? 'ملاحظة / تبرير' : 'Note / Motif'}
                    </th>
                    {isStudent && (
                      <th className="py-2.5 px-3 text-end font-bold">
                        {lang === 'ar' ? 'تعديل سريع' : 'Action'}
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {isStudent
                    ? studentEntries.map((entry) => {
                        const badge = studentStatusBadge(entry.status);
                        return (
                          <tr
                            key={entry.date}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-2.5 px-4 whitespace-nowrap font-semibold text-slate-800 tabular-nums">
                              <span className="text-slate-500 me-1.5">
                                {weekdayLabel(entry.date)}
                              </span>
                              {formatShortDate(entry.date, lang)}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badge.cls}`}
                              >
                                {badge.icon}
                                <span>{badge.label}</span>
                              </span>
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap font-mono text-slate-600 tabular-nums">
                              {entry.checkIn ?? '—'}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600">
                              {lang === 'ar'
                                ? entry.noteAr ?? '—'
                                : entry.noteFr ?? '—'}
                            </td>
                            <td className="py-2.5 px-3 text-end whitespace-nowrap">
                              {entry.status === 'excused' ||
                              entry.status === 'unexcused' ? (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onUpdateStudentDayStatus(
                                      target.student.id,
                                      monthKey,
                                      entry.date,
                                      entry.status === 'excused'
                                        ? 'unexcused'
                                        : 'excused'
                                    )
                                  }
                                  className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-[#1E3A8A]/10 text-[11px] font-bold text-[#1E3A8A] transition-colors"
                                >
                                  {entry.status === 'excused'
                                    ? lang === 'ar'
                                      ? 'تحويل لغير مبرر'
                                      : 'Injustifier'
                                    : lang === 'ar'
                                    ? 'اعتماد التبرير'
                                    : 'Justifier'}
                                </button>
                              ) : (
                                <span className="text-slate-300">—</span>
                              )}
                            </td>
                          </tr>
                        );
                      })
                    : staffEntries.map((entry) => {
                        const badge = staffStatusBadge(entry.status);
                        return (
                          <tr
                            key={entry.date}
                            className="hover:bg-slate-50/70 transition-colors"
                          >
                            <td className="py-2.5 px-4 whitespace-nowrap font-semibold text-slate-800 tabular-nums">
                              <span className="text-slate-500 me-1.5">
                                {weekdayLabel(entry.date)}
                              </span>
                              {formatShortDate(entry.date, lang)}
                            </td>
                            <td className="py-2.5 px-3 whitespace-nowrap">
                              <span
                                className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${badge.cls}`}
                              >
                                {badge.label}
                              </span>
                            </td>
                            <td
                              dir="ltr"
                              className="py-2.5 px-3 whitespace-nowrap font-mono text-slate-600 tabular-nums text-start"
                            >
                              {entry.checkIn
                                ? `${entry.checkIn} → ${entry.checkOut ?? '16:15'}`
                                : '—'}
                              {entry.lateMinutes && entry.lateMinutes > 0 ? (
                                <span className="ms-1.5 text-[#B45309] font-bold">
                                  (+{entry.lateMinutes}m)
                                </span>
                              ) : null}
                            </td>
                            <td className="py-2.5 px-4 text-slate-600">
                              {lang === 'ar'
                                ? entry.noteAr ?? '—'
                                : entry.noteFr ?? '—'}
                            </td>
                          </tr>
                        );
                      })}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end">
          <button
            type="button"
            onClick={onClose}
            className="h-10 px-5 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554] transition-colors"
          >
            {lang === 'ar' ? 'إغلاق السجل' : 'Fermer'}
          </button>
        </div>
      </div>
    </div>
  );
};
