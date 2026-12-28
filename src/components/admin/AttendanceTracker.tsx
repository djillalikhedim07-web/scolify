import React, { useEffect, useMemo, useState } from 'react';
import { CheckCheck, Clock, Save, UserCheck, UserX } from 'lucide-react';
import type { AttendanceStatus, ClassGroup, Language, Student } from '../../types';
import { TRANSLATIONS } from '../../i18n';
import { Avatar } from '../Avatar';

interface AttendanceTrackerProps {
  students: Student[];
  classes: ClassGroup[];
  lang: Language;
  onUpdateAttendance: (studentId: string, status: AttendanceStatus) => void;
  onMarkAllPresent: (classId: string) => void;
  onSaveAttendance: (className: string, classId?: string) => void;
}

export const AttendanceTracker: React.FC<AttendanceTrackerProps> = ({
  students,
  classes,
  lang,
  onUpdateAttendance,
  onMarkAllPresent,
  onSaveAttendance,
}) => {
  const t = TRANSLATIONS[lang].admin.attendance;
  const [selectedClassId, setSelectedClassId] = useState(classes[0]?.id ?? '');

  useEffect(() => {
    if (!classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0]?.id ?? '');
    }
  }, [classes, selectedClassId]);

  const selectedClass = classes.find((c) => c.id === selectedClassId) ?? classes[0];

  const classStudents = useMemo(
    () => students.filter((st) => st.classId === selectedClassId),
    [students, selectedClassId]
  );

  const stats = useMemo(() => {
    const total = classStudents.length;
    const present = classStudents.filter((s) => s.attendance === 'present').length;
    const late = classStudents.filter((s) => s.attendance === 'late').length;
    const absent = classStudents.filter((s) => s.attendance === 'absent').length;
    const rate = total > 0 ? Math.round(((present + late) / total) * 100) : 100;
    return { total, present, late, absent, rate };
  }, [classStudents]);

  return (
    <section className="rounded-2xl card-surface overflow-hidden animate-slide-up">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.title}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.subtitle}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onMarkAllPresent(selectedClassId)}
            className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl border border-[#E2E8F0] bg-white text-sm font-bold text-slate-700 hover:border-[#0D9488] hover:text-[#0D9488] transition-colors whitespace-nowrap"
          >
            <CheckCheck className="w-4 h-4 shrink-0" />
            <span>{t.markAllPresent}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onSaveAttendance(
                selectedClass ? (lang === 'ar' ? selectedClass.nameAr : selectedClass.nameFr) : '',
                selectedClassId
              )
            }
            className="inline-flex items-center gap-1.5 h-10 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors whitespace-nowrap shadow-xs"
          >
            <Save className="w-4 h-4 shrink-0" />
            <span>{t.saveBtn}</span>
          </button>
        </div>
      </div>

      {/* Group selector tabs */}
      <div className="px-5 sm:px-6 pt-4 pb-0 flex items-center gap-2 overflow-x-auto no-scrollbar border-b border-slate-100">
        {classes.map((cls) => {
          const active = cls.id === selectedClassId;
          const count = students.filter((s) => s.classId === cls.id).length;
          return (
            <button
              key={cls.id}
              type="button"
              onClick={() => setSelectedClassId(cls.id)}
              className={`px-4 py-2.5 rounded-t-xl text-sm font-bold whitespace-nowrap shrink-0 border-b-2 transition-colors ${
                active
                  ? 'border-[#1E3A8A] text-[#1E3A8A] bg-[#1E3A8A]/[0.05]'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              <span>{lang === 'ar' ? cls.nameAr : cls.nameFr}</span>
              <span className="ms-1.5 text-xs tabular-nums opacity-70">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Summary bar */}
      <div className="px-5 sm:px-6 py-4 bg-slate-50/80 border-b border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">{t.groupRate}</p>
          <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">{stats.rate}%</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">{t.summaryPresent}</p>
          <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-0.5">{stats.present}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">{t.summaryLate}</p>
          <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-0.5">{stats.late}</p>
        </div>
        <div>
          <p className="text-xs font-medium text-slate-500">{t.summaryAbsent}</p>
          <p className="text-2xl font-extrabold text-red-600 tabular-nums mt-0.5">{stats.absent}</p>
        </div>
      </div>

      {/* Student rows */}
      <div className="divide-y divide-slate-100">
        {classStudents.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm font-medium text-slate-500">
            {t.emptyGroup}
          </div>
        ) : (
          classStudents.map((student) => {
          const displayName = lang === 'ar' ? student.fullNameAr : student.fullNameFr;
          return (
            <div
              key={student.id}
              className="px-5 sm:px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
            >
              <div className="flex items-center gap-3 min-w-0">
                <Avatar
                  name={displayName}
                  src={student.avatarUrl}
                  size="md"
                  tone={selectedClass?.accentColor ?? 'teal'}
                />
                <div className="min-w-0">
                  <p className="font-bold text-slate-900 truncate">{displayName}</p>
                  <p className="text-xs text-slate-500 tabular-nums">
                    {t.checkIn}: {student.checkInTime} · {lang === 'ar' ? student.parentNameAr : student.parentNameFr}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-1.5 sm:flex sm:items-center">
                <button
                  type="button"
                  onClick={() => onUpdateAttendance(student.id, 'present')}
                  className={`inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                    student.attendance === 'present'
                      ? 'bg-[#0D9488] text-white border-[#0D9488] shadow-xs'
                      : 'bg-white text-slate-600 border-[#E2E8F0] hover:border-[#0D9488]/60'
                  }`}
                >
                  <UserCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.present}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateAttendance(student.id, 'late')}
                  className={`inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                    student.attendance === 'late'
                      ? 'bg-[#F59E0B] text-slate-950 border-[#F59E0B] shadow-xs'
                      : 'bg-white text-slate-600 border-[#E2E8F0] hover:border-[#F59E0B]/60'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.late}</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateAttendance(student.id, 'absent')}
                  className={`inline-flex items-center justify-center gap-1.5 h-10 px-3.5 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                    student.attendance === 'absent'
                      ? 'bg-red-600 text-white border-red-600 shadow-xs'
                      : 'bg-white text-slate-600 border-[#E2E8F0] hover:border-red-300'
                  }`}
                >
                  <UserX className="w-3.5 h-3.5 shrink-0" />
                  <span>{t.absent}</span>
                </button>
              </div>
            </div>
          );
          })
        )}
      </div>
    </section>
  );
};
