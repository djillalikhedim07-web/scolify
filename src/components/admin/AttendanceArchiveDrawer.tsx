import React, { useMemo, useState } from 'react';
import {
  Archive,
  ArrowLeft,
  ArrowRight,
  CalendarCheck2,
  GraduationCap,
  Search,
  Users,
  X,
} from 'lucide-react';
import type {
  ArchivedMonthRecord,
  ClassGroup,
  Language,
  StaffDayLogEntry,
  StaffMember,
  Student,
  StudentDayLogEntry,
} from '../../types';
import {
  ACADEMIC_MONTHS,
  ACADEMIC_YEARS,
  computeStaffMonthSummary,
  computeStudentMonthSummary,
} from '../../data/attendanceArchiveData';
import { formatShortDate } from '../../i18n';
import { Avatar } from '../Avatar';

interface AttendanceArchiveDrawerProps {
  open: boolean;
  onClose: () => void;
  archivedMonths: ArchivedMonthRecord[];
  students: Student[];
  staff: StaffMember[];
  classes: ClassGroup[];
  activeYear: string;
  activeMonthKey: string;
  lang: Language;
  onJumpToMonth: (academicYear: string, monthKey: string) => void;
  onInspectStudent: (student: Student, monthKey: string) => void;
  onInspectStaff: (member: StaffMember, monthKey: string) => void;
  getStudentEntries: (student: Student, monthKey: string) => StudentDayLogEntry[];
  getStaffEntries: (member: StaffMember, monthKey: string) => StaffDayLogEntry[];
}

export const AttendanceArchiveDrawer: React.FC<AttendanceArchiveDrawerProps> = ({
  open,
  onClose,
  archivedMonths,
  students,
  staff,
  classes,
  activeYear,
  activeMonthKey,
  lang,
  onJumpToMonth,
  onInspectStudent,
  onInspectStaff,
  getStudentEntries,
  getStaffEntries,
}) => {
  const [query, setQuery] = useState('');
  const [yearFilter, setYearFilter] = useState<'all' | string>('all');

  const filteredMonths = useMemo(() => {
    const list = archivedMonths.filter((rec) =>
      yearFilter === 'all' ? true : rec.academicYear === yearFilter
    );
    return list.sort((a, b) => b.monthKey.localeCompare(a.monthKey));
  }, [archivedMonths, yearFilter]);

  const monthCards = useMemo(() => {
    return filteredMonths.map((rec) => {
      const meta = ACADEMIC_MONTHS.find((m) => m.key === rec.monthKey);
      const stSummaries = students.map((st) =>
        computeStudentMonthSummary(getStudentEntries(st, rec.monthKey))
      );
      const studentRate =
        stSummaries.length > 0
          ? Math.round(
              (stSummaries.reduce((acc, s) => acc + s.attendanceRate, 0) /
                stSummaries.length) *
                10
            ) / 10
          : 100;

      const sfSummaries = staff.map((sf) =>
        computeStaffMonthSummary(getStaffEntries(sf, rec.monthKey))
      );
      const staffRate =
        sfSummaries.length > 0
          ? Math.round(
              (sfSummaries.reduce((acc, s) => acc + s.attendanceRate, 0) /
                sfSummaries.length) *
                10
            ) / 10
          : 100;

      return { rec, meta, studentRate, staffRate };
    });
  }, [filteredMonths, students, staff, getStudentEntries, getStaffEntries]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const matchedStudents = students
      .filter(
        (s) =>
          s.fullNameAr.toLowerCase().includes(q) ||
          s.fullNameFr.toLowerCase().includes(q)
      )
      .map((student) => {
        const cls = classes.find((c) => c.id === student.classId);
        const latestArchivedKey =
          filteredMonths[0]?.monthKey ?? activeMonthKey;
        const sum = computeStudentMonthSummary(
          getStudentEntries(student, latestArchivedKey)
        );
        return { student, cls, latestArchivedKey, rate: sum.attendanceRate };
      });

    const matchedStaff = staff
      .filter(
        (m) =>
          m.fullNameAr.toLowerCase().includes(q) ||
          m.fullNameFr.toLowerCase().includes(q) ||
          m.roleAr.toLowerCase().includes(q) ||
          m.roleFr.toLowerCase().includes(q)
      )
      .map((member) => {
        const latestArchivedKey =
          filteredMonths[0]?.monthKey ?? activeMonthKey;
        const sum = computeStaffMonthSummary(
          getStaffEntries(member, latestArchivedKey)
        );
        return { member, latestArchivedKey, rate: sum.attendanceRate };
      });

    return { matchedStudents, matchedStaff };
  }, [
    query,
    students,
    staff,
    classes,
    filteredMonths,
    activeMonthKey,
    getStudentEntries,
    getStaffEntries,
  ]);

  if (!open) return null;

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-slate-900/55 backdrop-blur-xs animate-fade-in no-print"
      onClick={onClose}
    >
      <aside
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md h-full bg-white shadow-2xl border-s border-slate-200 flex flex-col animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-5 py-5 bg-gradient-to-l from-[#1E3A8A] to-[#172554] text-white flex items-start justify-between gap-3">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-300">
              <Archive className="w-4 h-4" />
              <span>
                {lang === 'ar' ? 'الأرشيف الدائم' : 'Archive permanente'}
              </span>
            </div>
            <h2 className="text-lg font-extrabold">
              {lang === 'ar'
                ? 'الأرشيف السنوي والشهري للحضور'
                : 'Archives mensuelles & annuelles'}
            </h2>
            <p className="text-xs text-blue-100/85">
              {lang === 'ar'
                ? 'استرجاع فوري لسجلات الأشهر المغلقة والبحث بالاسم.'
                : 'Accès instantané aux mois clôturés et recherche par nom.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-blue-100 hover:bg-white/15 hover:text-white transition-colors"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search & Year Filter */}
        <div className="p-4 border-b border-slate-100 bg-slate-50/70 space-y-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'ابحث باسم تلميذ أو موظف...'
                  : 'Rechercher un élève ou employé...'
              }
              className="w-full h-10 ps-10 pe-9 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#0D9488]"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 absolute end-2.5 top-1/2 -translate-y-1/2"
                aria-label="Clear"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              type="button"
              onClick={() => setYearFilter('all')}
              className={`px-3 py-1 rounded-full text-xs font-bold border transition-colors ${
                yearFilter === 'all'
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                  : 'bg-white text-slate-600 border-slate-200 hover:border-[#0D9488]'
              }`}
            >
              {lang === 'ar' ? 'كل السنوات' : 'Toutes'}
            </button>
            {ACADEMIC_YEARS.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setYearFilter(yr)}
                className={`px-3 py-1 rounded-full text-xs font-bold border tabular-nums transition-colors ${
                  yearFilter === yr
                    ? 'bg-[#1E3A8A] text-white border-[#1E3A8A]'
                    : 'bg-white text-slate-600 border-slate-200 hover:border-[#0D9488]'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4">
          {searchResults ? (
            <div className="space-y-4">
              {/* Matched Students */}
              <div className="space-y-2">
                <p className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
                  <Users className="w-3.5 h-3.5 text-[#0D9488]" />
                  <span>
                    {lang === 'ar' ? 'التلاميذ المطابقون' : 'Élèves trouvés'} (
                    {searchResults.matchedStudents.length})
                  </span>
                </p>
                {searchResults.matchedStudents.length === 0 ? (
                  <p className="text-xs text-slate-400 px-2">
                    {lang === 'ar'
                      ? 'لا يوجد تلميذ بهذا الاسم.'
                      : 'Aucun élève trouvé.'}
                  </p>
                ) : (
                  searchResults.matchedStudents.map(
                    ({ student, cls, latestArchivedKey, rate }) => {
                      const sName =
                        lang === 'ar' ? student.fullNameAr : student.fullNameFr;
                      return (
                        <button
                          key={student.id}
                          type="button"
                          onClick={() => {
                            onInspectStudent(student, latestArchivedKey);
                            onClose();
                          }}
                          className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 bg-white hover:border-[#0D9488] hover:bg-slate-50/80 transition-all text-start"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              name={sName}
                              src={student.avatarUrl}
                              size="sm"
                              tone="teal"
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {sName}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {cls
                                  ? lang === 'ar'
                                    ? cls.nameAr
                                    : cls.nameFr
                                  : ''}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-extrabold text-[#0F766E] tabular-nums shrink-0">
                            {rate}%
                          </span>
                        </button>
                      );
                    }
                  )
                )}
              </div>

              {/* Matched Staff */}
              <div className="space-y-2 pt-2 border-t border-slate-100">
                <p className="text-xs font-extrabold text-slate-600 flex items-center gap-1.5">
                  <GraduationCap className="w-3.5 h-3.5 text-[#1E3A8A]" />
                  <span>
                    {lang === 'ar' ? 'الموظفون المطابقون' : 'Personnel trouvé'} (
                    {searchResults.matchedStaff.length})
                  </span>
                </p>
                {searchResults.matchedStaff.length === 0 ? (
                  <p className="text-xs text-slate-400 px-2">
                    {lang === 'ar'
                      ? 'لا يوجد موظف بهذا الاسم.'
                      : 'Aucun employé trouvé.'}
                  </p>
                ) : (
                  searchResults.matchedStaff.map(
                    ({ member, latestArchivedKey, rate }) => {
                      const mName =
                        lang === 'ar' ? member.fullNameAr : member.fullNameFr;
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => {
                            onInspectStaff(member, latestArchivedKey);
                            onClose();
                          }}
                          className="w-full flex items-center justify-between gap-3 p-3 rounded-2xl border border-slate-200 bg-white hover:border-[#1E3A8A] hover:bg-slate-50/80 transition-all text-start"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <Avatar
                              name={mName}
                              size="sm"
                              tone={member.tone}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {mName}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {lang === 'ar' ? member.roleAr : member.roleFr}
                              </p>
                            </div>
                          </div>
                          <span className="text-xs font-extrabold text-[#1E3A8A] tabular-nums shrink-0">
                            {rate}%
                          </span>
                        </button>
                      );
                    }
                  )
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-extrabold text-slate-600">
                  {lang === 'ar' ? 'الأشهر المغلقة والمؤرشفة' : 'Mois clôturés'}
                </p>
                <span className="text-[11px] font-bold text-slate-400 tabular-nums">
                  {monthCards.length}
                </span>
              </div>

              {monthCards.length === 0 ? (
                <div className="py-12 text-center text-xs text-slate-500">
                  {lang === 'ar'
                    ? 'لا توجد أشهر مؤرشفة لهذه السنة الدراسية.'
                    : 'Aucun mois archivé pour cette année.'}
                </div>
              ) : (
                monthCards.map(({ rec, meta, studentRate, staffRate }) => {
                  const isActive =
                    rec.monthKey === activeMonthKey &&
                    rec.academicYear === activeYear;
                  return (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => {
                        onJumpToMonth(rec.academicYear, rec.monthKey);
                        onClose();
                      }}
                      className={`w-full text-start rounded-2xl border p-3.5 transition-all space-y-2.5 ${
                        isActive
                          ? 'border-[#0D9488] bg-[#F0FDFA] shadow-xs'
                          : 'border-slate-200 bg-white hover:border-[#0D9488]/60 hover:bg-slate-50/70'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5">
                          <span
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                              isActive
                                ? 'bg-[#0D9488] text-white'
                                : 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
                            }`}
                          >
                            <CalendarCheck2 className="w-4.5 h-4.5" />
                          </span>
                          <div>
                            <p className="text-sm font-extrabold text-slate-900">
                              {meta
                                ? lang === 'ar'
                                  ? meta.labelAr
                                  : meta.labelFr
                                : rec.monthKey}
                            </p>
                            <p className="text-[11px] text-slate-500 tabular-nums">
                              {rec.academicYear} ·{' '}
                              {lang === 'ar' ? 'أغلق في' : 'Clôturé le'}{' '}
                              {formatShortDate(rec.closedAt, lang)}
                            </p>
                          </div>
                        </div>
                        <ArrowIcon className="w-4 h-4 text-slate-400 shrink-0 mt-1" />
                      </div>

                      <div className="flex items-center gap-3 text-[11px] font-bold pt-1 border-t border-slate-100">
                        <span className="text-[#0F766E] tabular-nums">
                          {lang === 'ar' ? 'التلاميذ:' : 'Élèves:'}{' '}
                          {studentRate}%
                        </span>
                        <span className="text-slate-300">•</span>
                        <span className="text-[#1E3A8A] tabular-nums">
                          {lang === 'ar' ? 'الموظفون:' : 'Personnel:'}{' '}
                          {staffRate}%
                        </span>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};
