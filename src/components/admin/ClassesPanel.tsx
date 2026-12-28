import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArchiveRestore,
  ArrowLeftRight,
  BookOpenCheck,
  DoorOpen,
  Edit3,
  Layers,
  Plus,
  Printer,
  ShieldAlert,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import type { ClassGroup, Language, School, StaffMember, Student } from '../../types';
import { formatDZD } from '../../i18n';
import { Avatar } from '../Avatar';
import {
  ALGERIAN_EDUCATION_LEVELS,
  getAllowedLevelsForStage,
  getSchoolStageScope,
} from '../../data/educationLevels';
import {
  detectPrimaryLevelFromClass,
  getCurriculumForLevel,
} from '../../data/algerianPrimaryRules';

interface ClassesPanelProps {
  school?: School;
  classes: ClassGroup[];
  students: Student[];
  staff: StaffMember[];
  lang: Language;
  onSaveClass: (data: Omit<ClassGroup, 'id' | 'schoolId'>, editingId?: string) => void;
  onToggleArchiveClass: (classId: string) => void;
  onDeleteClass: (classId: string) => void;
  onOpenTransfer: (student: Student) => void;
  onEditStudent: (student: Student) => void;
  onOpenReceipt: (student: Student) => void;
}
const ACCENT_OPTIONS: ClassGroup['accentColor'][] = ['teal', 'navy', 'amber', 'slate'];

const LEVEL_PRESETS = ALGERIAN_EDUCATION_LEVELS;

export const ClassesPanel: React.FC<ClassesPanelProps> = ({
  school,
  classes,
  students,
  staff,
  lang,
  onSaveClass,
  onToggleArchiveClass,
  onDeleteClass,
  onOpenTransfer,
  onEditStudent,
  onOpenReceipt,
}) => {
  const allowedLevels = useMemo(
    () => getAllowedLevelsForStage(getSchoolStageScope(school)),
    [school]
  );
  const [showArchived, setShowArchived] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassGroup | null>(null);
  const [rosterClassId, setRosterClassId] = useState<string | null>(null);
  const [deleteBlockedClass, setDeleteBlockedClass] = useState<{
    cls: ClassGroup;
    count: number;
  } | null>(null);
  const [pendingDeleteClass, setPendingDeleteClass] = useState<ClassGroup | null>(null);

  // Form states
  const [nameAr, setNameAr] = useState('');
  const [nameFr, setNameFr] = useState('');
  const [ageRangeAr, setAgeRangeAr] = useState('3 - 4 سنوات (براعم)');
  const [ageRangeFr, setAgeRangeFr] = useState('3 - 4 ans (Bourgeons)');
  const [room, setRoom] = useState('');
  const [capacity, setCapacity] = useState('20');
  const [monthlyFee, setMonthlyFee] = useState('12000');
  const [teacherAr, setTeacherAr] = useState('');
  const [peTeacherAr, setPeTeacherAr] = useState('');
  const [foreignLangTeacherAr, setForeignLangTeacherAr] = useState('');
  const [accentColor, setAccentColor] = useState<ClassGroup['accentColor']>('teal');
  const [hasTamazight, setHasTamazight] = useState(false);

  const selectedPrimaryLevel = useMemo(
    () =>
      detectPrimaryLevelFromClass({
        educationLevelAr: ageRangeAr,
        educationLevelFr: ageRangeFr,
        ageRangeAr,
        ageRangeFr,
        nameAr,
        nameFr,
      }),
    [ageRangeAr, ageRangeFr, nameAr, nameFr]
  );

  const provisionedPreview = useMemo(() => {
    if (!selectedPrimaryLevel) return [];
    return getCurriculumForLevel(selectedPrimaryLevel, 't3', hasTamazight);
  }, [selectedPrimaryLevel, hasTamazight]);

  const activeClasses = useMemo(() => classes.filter((c) => !c.archived), [classes]);
  const archivedClasses = useMemo(() => classes.filter((c) => c.archived), [classes]);
  const displayedClasses = showArchived ? archivedClasses : activeClasses;

  const getClassStudents = (classId: string) =>
    students.filter((s) => s.classId === classId);

  const getAssignedEducators = (cls: ClassGroup) =>
    staff.filter((m) => {
      if (m.assignedGroupIds && m.assignedGroupIds.length > 0) {
        return m.assignedGroupIds.includes(cls.id);
      }
      return m.assignedGroupId === cls.id;
    });

  const getSubstituteFor = (member: StaffMember) =>
    member.substituteStaffId
      ? staff.find((s) => s.id === member.substituteStaffId)
      : undefined;

  const stats = useMemo(() => {
    const totalCapacity = activeClasses.reduce((s, c) => s + c.capacity, 0);
    const totalEnrolled = activeClasses.reduce(
      (s, c) => s + students.filter((st) => st.classId === c.id).length,
      0
    );
    const nearlyOrFull = activeClasses.filter((c) => {
      const count = students.filter((st) => st.classId === c.id).length;
      return c.capacity > 0 && count / c.capacity >= 0.8;
    }).length;
    return {
      activeCount: activeClasses.length,
      totalCapacity,
      totalEnrolled,
      nearlyOrFull,
    };
  }, [activeClasses, students]);

  const openCreateModal = () => {
    setEditingClass(null);
    setNameAr('');
    setNameFr('');
    const starterLevel = allowedLevels.defaultLevel;
    setAgeRangeAr(starterLevel.ar);
    setAgeRangeFr(starterLevel.fr);
    setRoom(`A-10${activeClasses.length + 1}`);
    setCapacity('20');
    setMonthlyFee('12000');
    const firstEdu = staff.find(
      (m) => m.roleKey === 'educator' || m.roleKey === 'teacher' || !m.roleKey
    );
    const defaultPe = staff.find(
      (m) => m.roleAr.includes('بدنية') || m.roleFr.toLowerCase().includes('eps')
    );
    const defaultLang = staff.find(
      (m) =>
        m.roleAr.includes('فرنسية') ||
        m.roleAr.includes('إنجليزية') ||
        m.roleFr.toLowerCase().includes('français')
    );
    setTeacherAr(firstEdu ? firstEdu.fullNameAr : '');
    setPeTeacherAr(defaultPe ? defaultPe.fullNameAr : '');
    setForeignLangTeacherAr(defaultLang ? defaultLang.fullNameAr : '');
    setAccentColor('teal');
    setHasTamazight(false);
    setFormOpen(true);
  };

  const openEditModal = (cls: ClassGroup) => {
    setEditingClass(cls);
    setNameAr(cls.nameAr);
    setNameFr(cls.nameFr);
    setAgeRangeAr(cls.educationLevelAr ?? cls.ageRangeAr);
    setAgeRangeFr(cls.educationLevelFr ?? cls.ageRangeFr);
    setRoom(cls.room);
    setCapacity(String(cls.capacity));
    setMonthlyFee(String(cls.monthlyFee));
    setTeacherAr(cls.arabicTeacherAr || cls.teacherAr);
    setPeTeacherAr(cls.peTeacherAr || '');
    setForeignLangTeacherAr(cls.foreignLangTeacherAr || '');
    setAccentColor(cls.accentColor);
    setHasTamazight(Boolean(cls.hasTamazight));
    setFormOpen(true);
  };

  const handleSaveForm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameFr.trim()) return;
    const matchedTeacher = staff.find((m) => m.fullNameAr === teacherAr);
    const matchedPeTeacher = staff.find((m) => m.fullNameAr === peTeacherAr);
    const matchedForeignTeacher = staff.find((m) => m.fullNameAr === foreignLangTeacherAr);
    const detectedLevel = detectPrimaryLevelFromClass({
      educationLevelAr: ageRangeAr,
      educationLevelFr: ageRangeFr,
      ageRangeAr,
      ageRangeFr,
      nameAr,
      nameFr,
    });
    const isForeignLevel =
      detectedLevel === '3ap' || detectedLevel === '4ap' || detectedLevel === '5ap';
    onSaveClass(
      {
        nameAr: nameAr.trim() || nameFr.trim(),
        nameFr: nameFr.trim() || nameAr.trim(),
        ageRangeAr: ageRangeAr.trim() || '3 - 5 سنوات',
        ageRangeFr: ageRangeFr.trim() || '3 - 5 ans',
        educationLevelAr: ageRangeAr.trim() || undefined,
        educationLevelFr: ageRangeFr.trim() || undefined,
        primaryLevel: detectedLevel ?? undefined,
        hasTamazight:
          detectedLevel === '4ap' || detectedLevel === '5ap'
            ? hasTamazight
            : undefined,
        teacherAr: teacherAr.trim() || (lang === 'ar' ? 'غير مسند' : 'Non assigné'),
        teacherFr: matchedTeacher?.fullNameFr ?? (teacherAr.trim() || 'Non assigné'),
        arabicTeacherId: detectedLevel ? matchedTeacher?.id : undefined,
        arabicTeacherAr: detectedLevel ? (teacherAr.trim() || undefined) : undefined,
        arabicTeacherFr: detectedLevel
          ? (matchedTeacher?.fullNameFr ?? (teacherAr.trim() || undefined))
          : undefined,
        peTeacherId: detectedLevel ? matchedPeTeacher?.id : undefined,
        peTeacherAr: detectedLevel ? (peTeacherAr.trim() || undefined) : undefined,
        peTeacherFr: detectedLevel
          ? (matchedPeTeacher?.fullNameFr ?? (peTeacherAr.trim() || undefined))
          : undefined,
        foreignLangTeacherId: isForeignLevel ? matchedForeignTeacher?.id : undefined,
        foreignLangTeacherAr: isForeignLevel
          ? (foreignLangTeacherAr.trim() || undefined)
          : undefined,
        foreignLangTeacherFr: isForeignLevel
          ? (matchedForeignTeacher?.fullNameFr ?? (foreignLangTeacherAr.trim() || undefined))
          : undefined,
        room: room.trim() || 'A-01',
        capacity: Math.max(1, Math.min(60, Number(capacity) || 20)),
        monthlyFee: Math.max(1000, Number(monthlyFee) || 12000),
        accentColor,
        archived: editingClass?.archived ?? false,
      },
      editingClass?.id
    );
    setFormOpen(false);
  };

  const handleDeleteAttempt = (cls: ClassGroup) => {
    const count = getClassStudents(cls.id).length;
    if (count > 0) {
      setDeleteBlockedClass({ cls, count });
    } else {
      setPendingDeleteClass(cls);
    }
  };

  const rosterClass = rosterClassId
    ? classes.find((c) => c.id === rosterClassId) ?? null
    : null;
  const rosterStudents = rosterClass ? getClassStudents(rosterClass.id) : [];
  const rosterEducators = rosterClass ? getAssignedEducators(rosterClass) : [];

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488] transition-colors';

  return (
    <div className="space-y-6 animate-slide-up">
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'الأفواج النشطة' : 'Groupes actifs'}
            </p>
            <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-1">
              {stats.activeCount}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Layers className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'إجمالي المقاعد المشغولة' : 'Places occupées'}
            </p>
            <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-1">
              {stats.totalEnrolled} / {stats.totalCapacity}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'أفواج قريبة من الامتلاء / ممتلئة' : 'Presque pleins / Complets'}
            </p>
            <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-1">
              {stats.nearlyOrFull}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Header & Controls */}
      <div className="rounded-2xl card-surface p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            {lang === 'ar' ? 'إدارة الأفواج والأقسام' : 'Gestion des classes & groupes'}
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {lang === 'ar'
              ? 'أنشئ أفواجاً جديدة، راقب الطاقة الاستيعابية، واضغط على أي فوج لعرض قائمة التلاميذ والمربين.'
              : 'Créez des groupes, suivez la capacité et cliquez sur une carte pour ouvrir la liste.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="inline-flex items-center p-1 rounded-xl bg-slate-100 border border-slate-200/70">
            <button
              type="button"
              onClick={() => setShowArchived(false)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                !showArchived ? 'bg-[#1E3A8A] text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? `النشطة (${activeClasses.length})` : `Actifs (${activeClasses.length})`}
            </button>
            <button
              type="button"
              onClick={() => setShowArchived(true)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                showArchived ? 'bg-[#1E3A8A] text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              {lang === 'ar'
                ? `المؤرشفة (${archivedClasses.length})`
                : `Archivés (${archivedClasses.length})`}
            </button>
          </div>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#0D9488] text-white text-xs sm:text-sm font-bold hover:bg-[#0F766E] transition-colors shadow-xs whitespace-nowrap"
          >
            <Plus className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'إضافة فوج جديد' : 'Nouveau groupe'}</span>
          </button>
        </div>
      </div>

      {/* Group Cards Grid */}
      {displayedClasses.length === 0 ? (
        <div className="rounded-2xl card-surface p-12 text-center space-y-2">
          <Layers className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">
            {showArchived
              ? lang === 'ar'
                ? 'لا توجد أفواج مؤرشفة حالياً.'
                : 'Aucun groupe archivé.'
              : lang === 'ar'
              ? 'لا توجد أفواج نشطة بعد. أضف أول فوج للمؤسسة.'
              : 'Aucun groupe actif. Créez votre premier groupe.'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
          {displayedClasses.map((cls) => {
            const enrolled = getClassStudents(cls.id).length;
            const ratio = cls.capacity > 0 ? enrolled / cls.capacity : 0;
            const pct = Math.min(100, Math.round(ratio * 100));
            const isFull = ratio >= 1;
            const isNearFull = !isFull && ratio >= 0.8;
            const barColor = isFull
              ? 'bg-red-500'
              : isNearFull
              ? 'bg-[#F59E0B]'
              : 'bg-[#0D9488]';
            const badgeColor = isFull
              ? 'bg-red-500/12 text-red-700'
              : isNearFull
              ? 'bg-[#F59E0B]/15 text-[#B45309]'
              : 'bg-[#0D9488]/12 text-[#0F766E]';
            const assignedStaff = getAssignedEducators(cls);
            const hasLeaveAlert = assignedStaff.some(
              (m) => m.hrStatus === 'leave' || m.hrStatus === 'absent'
            );

            const accentTop =
              cls.accentColor === 'navy'
                ? 'bg-[#1E3A8A]'
                : cls.accentColor === 'amber'
                ? 'bg-[#F59E0B]'
                : cls.accentColor === 'slate'
                ? 'bg-slate-600'
                : 'bg-[#0D9488]';

            return (
              <div
                key={cls.id}
                onClick={() => setRosterClassId(cls.id)}
                className="group cursor-pointer rounded-2xl card-surface card-surface-hover overflow-hidden flex flex-col justify-between"
              >
                <div className={`h-1.5 w-full ${accentTop}`} />

                <div className="p-5 space-y-4 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <h3 className="text-base font-extrabold text-slate-900 group-hover:text-[#1E3A8A] transition-colors truncate">
                          {lang === 'ar' ? cls.nameAr : cls.nameFr}
                        </h3>
                        {detectPrimaryLevelFromClass(cls) && (
                          <span className="px-1.5 py-0.5 rounded-md bg-[#1E3A8A]/10 text-[#1E3A8A] text-[10px] font-extrabold uppercase shrink-0">
                            {detectPrimaryLevelFromClass(cls)}
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        {lang === 'ar' ? cls.ageRangeAr : cls.ageRangeFr}
                      </p>
                    </div>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-bold shrink-0">
                      <DoorOpen className="w-3.5 h-3.5 text-slate-500" />
                      <span>{cls.room}</span>
                    </span>
                  </div>

                  {/* Capacity Progress Bar */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs font-bold">
                      <span className="text-slate-600">
                        {lang === 'ar' ? 'الطاقة الاستيعابية' : 'Capacité'}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[11px] tabular-nums ${badgeColor}`}>
                        {enrolled}/{cls.capacity}{' '}
                        {lang === 'ar' ? 'تلميذ' : 'élèves'}
                      </span>
                    </div>
                    <div className="h-2.5 w-full rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-300 ${barColor}`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    {(isFull || isNearFull) && (
                      <p
                        className={`text-[11px] font-semibold flex items-center gap-1 ${
                          isFull ? 'text-red-600' : 'text-[#B45309]'
                        }`}
                      >
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>
                          {isFull
                            ? lang === 'ar'
                              ? 'الفوج مكتمل العدد'
                              : 'Groupe complet'
                            : lang === 'ar'
                            ? 'الفوج قريب من الامتلاء'
                            : 'Presque complet'}
                        </span>
                      </p>
                    )}
                  </div>

                  {/* Educator + Substitute badge */}
                  <div className="pt-2 border-t border-slate-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-slate-500 font-medium inline-flex items-center gap-1">
                        <UserCheck className="w-3.5 h-3.5 text-[#0D9488]" />
                        <span>{lang === 'ar' ? 'المربية / الأستاذ' : 'Éducateur(s)'}</span>
                      </span>
                      <span className="font-bold text-slate-800 tabular-nums">
                        {formatDZD(cls.monthlyFee, lang)}/{lang === 'ar' ? 'ش' : 'm'}
                      </span>
                    </div>
                    <p className="font-bold text-slate-900 truncate">
                      {assignedStaff.length > 0
                        ? assignedStaff
                            .map((m) => (lang === 'ar' ? m.fullNameAr : m.fullNameFr))
                            .join('، ')
                        : lang === 'ar'
                        ? cls.arabicTeacherAr || cls.teacherAr
                        : cls.arabicTeacherFr || cls.teacherFr}
                    </p>
                    {detectPrimaryLevelFromClass(cls) && (cls.peTeacherAr || cls.foreignLangTeacherAr) && (
                      <div className="flex flex-wrap gap-1 pt-0.5">
                        {cls.peTeacherAr && (
                          <span className="px-1.5 py-0.5 rounded bg-amber-50 border border-amber-200/80 text-[10px] font-semibold text-amber-800">
                            {lang === 'ar' ? `رياضة: ${cls.peTeacherAr}` : `EPS : ${cls.peTeacherFr || cls.peTeacherAr}`}
                          </span>
                        )}
                        {cls.foreignLangTeacherAr && (
                          <span className="px-1.5 py-0.5 rounded bg-blue-50 border border-blue-200/80 text-[10px] font-semibold text-[#1E3A8A]">
                            {lang === 'ar' ? `لغات: ${cls.foreignLangTeacherAr}` : `Lang : ${cls.foreignLangTeacherFr || cls.foreignLangTeacherAr}`}
                          </span>
                        )}
                      </div>
                    )}
                    {hasLeaveAlert && (
                      <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 border border-amber-200 text-amber-800 text-[10px] font-bold">
                        <AlertTriangle className="w-3 h-3 shrink-0" />
                        <span>
                          {lang === 'ar' ? 'تغطية مربية بديلة نشطة' : 'Remplacement actif'}
                        </span>
                      </div>
                    )}
                  </div>
                </div>

                {/* Actions footer */}
                <div
                  className="px-4 py-3 bg-slate-50/70 border-t border-slate-100 flex items-center justify-between gap-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={() => setRosterClassId(cls.id)}
                    className="text-xs font-bold text-[#1E3A8A] hover:underline inline-flex items-center gap-1"
                  >
                    <Users className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'عرض القائمة' : 'Voir la liste'}</span>
                  </button>

                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => openEditModal(cls)}
                      className="h-8 w-8 rounded-lg text-slate-500 hover:text-[#1E3A8A] hover:bg-white flex items-center justify-center transition-colors"
                      title={lang === 'ar' ? 'تعديل الفوج' : 'Modifier'}
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleArchiveClass(cls.id)}
                      className="h-8 w-8 rounded-lg text-slate-500 hover:text-[#D97706] hover:bg-white flex items-center justify-center transition-colors"
                      title={
                        cls.archived
                          ? lang === 'ar'
                            ? 'استعادة الفوج'
                            : 'Restaurer'
                          : lang === 'ar'
                          ? 'أرشفة الفوج'
                          : 'Archiver'
                      }
                    >
                      {cls.archived ? (
                        <ArchiveRestore className="w-3.5 h-3.5" />
                      ) : (
                        <Archive className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteAttempt(cls)}
                      className="h-8 w-8 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors"
                      title={lang === 'ar' ? 'حذف الفوج' : 'Supprimer'}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Group Modal */}
      {formOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
          onClick={() => setFormOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100">
              <h3 className="text-lg font-extrabold text-slate-900">
                {editingClass
                  ? lang === 'ar'
                    ? 'تعديل بيانات الفوج'
                    : 'Modifier le groupe'
                  : lang === 'ar'
                  ? 'إنشاء فوج / قسم جديد'
                  : 'Créer un nouveau groupe'}
              </h3>
              <button
                type="button"
                onClick={() => setFormOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveForm} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'اسم الفوج (عربي) *' : 'Nom du groupe (AR) *'}
                  </span>
                  <input
                    required
                    dir="rtl"
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="مثال: فوج الفراشات"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'اسم الفوج (فرنسي)' : 'Nom (FR)'}
                  </span>
                  <input
                    dir="ltr"
                    value={nameFr}
                    onChange={(e) => setNameFr(e.target.value)}
                    placeholder="Groupe Papillons"
                    className={inputClass}
                  />
                </label>

                <label className="space-y-1 sm:col-span-2">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الفئة العمرية / المستوى' : 'Niveau / Tranche d’âge'}
                  </span>
                  <select
                    value={ageRangeAr}
                    onChange={(e) => {
                      const found = LEVEL_PRESETS.find((p) => p.ar === e.target.value);
                      setAgeRangeAr(e.target.value);
                      if (found) setAgeRangeFr(found.fr);
                    }}
                    className={inputClass}
                  >
                    {allowedLevels.allowKindergarten && (
                      <optgroup label={lang === 'ar' ? 'رياض الأطفال والتحضيري' : 'Crèche & Préscolaire'}>
                        {allowedLevels.kindergarten.map((p) => (
                          <option key={p.id} value={p.ar}>
                            {lang === 'ar' ? p.ar : p.fr}
                          </option>
                        ))}
                      </optgroup>
                    )}
                    {allowedLevels.allowPrimary && (
                      <optgroup label={lang === 'ar' ? 'الطور الابتدائي (1AP–5AP)' : 'Cycle Primaire (1AP–5AP)'}>
                        {allowedLevels.primary.map((p) => (
                          <option key={p.id} value={p.ar}>
                            {lang === 'ar' ? p.ar : p.fr}
                          </option>
                        ))}
                      </optgroup>
                    )}
                  </select>
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'رقم القاعة' : 'N° de salle'}
                  </span>
                  <input
                    value={room}
                    onChange={(e) => setRoom(e.target.value)}
                    placeholder="A-105"
                    className={inputClass}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الحد الأقصى للتلاميذ' : 'Capacité max.'}
                  </span>
                  <input
                    type="number"
                    min={1}
                    max={60}
                    dir="ltr"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الاشتراك الشهري (دج)' : 'Tarif mensuel (DZD)'}
                  </span>
                  <input
                    type="number"
                    step={500}
                    dir="ltr"
                    value={monthlyFee}
                    onChange={(e) => setMonthlyFee(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>

                <label className="space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {selectedPrimaryLevel
                      ? lang === 'ar'
                        ? 'أستاذ(ة) اللغة العربية (المسؤول)'
                        : 'Enseignant(e) Arabe (principal)'
                      : lang === 'ar'
                      ? 'المربية / الأستاذ المسؤول'
                      : 'Éducateur principal'}
                  </span>
                  <select
                    value={teacherAr}
                    onChange={(e) => setTeacherAr(e.target.value)}
                    className={inputClass}
                  >
                    <option value="">
                      {lang === 'ar' ? '— اختر الأستاذ(ة) —' : '— Choisir un enseignant —'}
                    </option>
                    {staff.map((m) => (
                      <option key={m.id} value={m.fullNameAr}>
                        {lang === 'ar' ? m.fullNameAr : m.fullNameFr}
                      </option>
                    ))}
                  </select>
                </label>

                {selectedPrimaryLevel && (
                  <>
                    <label className="space-y-1">
                      <span className="text-xs font-semibold text-slate-700">
                        {lang === 'ar'
                          ? 'أستاذ(ة) التربية البدنية والرياضية'
                          : 'Enseignant(e) EPS (Sport)'}
                      </span>
                      <select
                        value={peTeacherAr}
                        onChange={(e) => setPeTeacherAr(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">
                          {lang === 'ar' ? '— غير محدد —' : '— Non assigné —'}
                        </option>
                        {staff.map((m) => (
                          <option key={m.id} value={m.fullNameAr}>
                            {lang === 'ar' ? m.fullNameAr : m.fullNameFr}
                          </option>
                        ))}
                      </select>
                    </label>

                    {(selectedPrimaryLevel === '3ap' ||
                      selectedPrimaryLevel === '4ap' ||
                      selectedPrimaryLevel === '5ap') && (
                      <label className="space-y-1 sm:col-span-2">
                        <span className="text-xs font-semibold text-slate-700">
                          {lang === 'ar'
                            ? 'أستاذ(ة) اللغات الأجنبية (الفرنسية / الإنجليزية)'
                            : 'Enseignant(e) Langues étrangères (Français / Anglais)'}
                        </span>
                        <select
                          value={foreignLangTeacherAr}
                          onChange={(e) => setForeignLangTeacherAr(e.target.value)}
                          className={inputClass}
                        >
                          <option value="">
                            {lang === 'ar' ? '— غير محدد —' : '— Non assigné —'}
                          </option>
                          {staff.map((m) => (
                            <option key={m.id} value={m.fullNameAr}>
                              {lang === 'ar' ? m.fullNameAr : m.fullNameFr}
                            </option>
                          ))}
                        </select>
                      </label>
                    )}
                  </>
                )}

                {selectedPrimaryLevel && (
                  <div className="sm:col-span-2 rounded-2xl bg-teal-50/80 border border-teal-200 p-3.5 space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2 text-[#0F766E]">
                        <BookOpenCheck className="w-4 h-4 shrink-0" />
                        <p className="text-xs font-extrabold">
                          {lang === 'ar'
                            ? `تهيئة آلية للمنهاج الرسمي (${selectedPrimaryLevel.toUpperCase()}) — ${provisionedPreview.length} مواد`
                            : `Programme officiel auto-configuré (${selectedPrimaryLevel.toUpperCase()}) — ${provisionedPreview.length} matières`}
                        </p>
                      </div>
                      {(selectedPrimaryLevel === '4ap' || selectedPrimaryLevel === '5ap') && (
                        <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-slate-700 cursor-pointer shrink-0">
                          <input
                            type="checkbox"
                            checked={hasTamazight}
                            onChange={(e) => setHasTamazight(e.target.checked)}
                            className="rounded border-slate-300 text-[#0D9488] focus:ring-[#0D9488]"
                          />
                          <span>{lang === 'ar' ? 'إدراج الأمازيغية' : 'Tamazight'}</span>
                        </label>
                      )}
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {lang === 'ar'
                        ? 'تُربط المواد والميادين تلقائياً فور إنشاء القسم: العربية (3 ميادين)، الرياضيات (4 ميادين)، اللغات (3 ميادين)، الإيقاظ (تقويم فقط)، المواد المعرفية الـ5 (اختبار فقط).'
                        : 'Matières & domaines rattachés automatiquement : Arabe (3), Maths (4), Langues (3), Éveil (CC seul), 5 matières fondamentales (Examen seul).'}
                    </p>
                    <div className="flex flex-wrap gap-1">
                      {provisionedPreview.map((subj) => (
                        <span
                          key={subj.id}
                          className="px-2 py-0.5 rounded-md bg-white border border-teal-200/80 text-[10px] font-bold text-slate-700"
                        >
                          {lang === 'ar' ? subj.displayNameAr : subj.nameFr}
                          {subj.domains.length > 0 ? ` (${subj.domains.length})` : ''}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'لون التمييز' : 'Couleur'}
                </span>
                <div className="flex items-center gap-2">
                  {ACCENT_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setAccentColor(c)}
                      className={`w-8 h-8 rounded-xl border-2 transition-all ${
                        c === 'teal'
                          ? 'bg-[#0D9488]'
                          : c === 'navy'
                          ? 'bg-[#1E3A8A]'
                          : c === 'amber'
                          ? 'bg-[#F59E0B]'
                          : 'bg-slate-600'
                      } ${accentColor === c ? 'border-slate-900 scale-110 shadow-sm' : 'border-transparent opacity-70'}`}
                      aria-label={c}
                    />
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setFormOpen(false)}
                  className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors"
                >
                  {lang === 'ar' ? 'حفظ الفوج' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Group Roster Modal */}
      {rosterClass && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
          onClick={() => setRosterClassId(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-2xl max-h-[90vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 z-10 bg-white px-6 py-4 border-b border-slate-100 flex items-start justify-between gap-3">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {lang === 'ar' ? rosterClass.nameAr : rosterClass.nameFr}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  {lang === 'ar' ? rosterClass.ageRangeAr : rosterClass.ageRangeFr} ·{' '}
                  {lang === 'ar' ? 'قاعة' : 'Salle'} {rosterClass.room} ·{' '}
                  <span className="font-bold text-[#0F766E] tabular-nums">
                    {rosterStudents.length}/{rosterClass.capacity}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setRosterClassId(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Assigned Educators */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-slate-500">
                  {lang === 'ar' ? 'الطاقم التربوي المسند' : 'Éducateurs assignés'}
                </p>
                {rosterEducators.length === 0 ? (
                  <p className="text-sm text-slate-700 font-semibold">
                    {lang === 'ar' ? rosterClass.teacherAr : rosterClass.teacherFr}
                  </p>
                ) : (
                  <div className="space-y-2">
                    {rosterEducators.map((m) => {
                      const sub = getSubstituteFor(m);
                      const isAway = m.hrStatus === 'leave' || m.hrStatus === 'absent';
                      return (
                        <div
                          key={m.id}
                          className="rounded-xl bg-slate-50 border border-slate-200/80 p-3 flex flex-wrap items-center justify-between gap-2"
                        >
                          <div className="flex items-center gap-2.5">
                            <Avatar
                              name={lang === 'ar' ? m.fullNameAr : m.fullNameFr}
                              size="sm"
                              tone={m.tone}
                            />
                            <div>
                              <p className="text-sm font-bold text-slate-900">
                                {lang === 'ar' ? m.fullNameAr : m.fullNameFr}
                              </p>
                              <p className="text-[11px] text-slate-500">
                                {lang === 'ar' ? m.roleAr : m.roleFr}
                              </p>
                            </div>
                          </div>
                          {isAway && (
                            <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                              {m.hrStatus === 'leave'
                                ? lang === 'ar'
                                  ? 'في عطلة'
                                  : 'En congé'
                                : lang === 'ar'
                                ? 'غائب'
                                : 'Absent'}
                              {sub &&
                                ` · ${lang === 'ar' ? 'البديلة:' : 'Rempl.'} ${
                                  lang === 'ar' ? sub.fullNameAr : sub.fullNameFr
                                }`}
                            </span>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Roster Students */}
              <div className="space-y-2.5">
                <p className="text-xs font-bold text-slate-500">
                  {lang === 'ar'
                    ? `قائمة التلاميذ (${rosterStudents.length})`
                    : `Liste des élèves (${rosterStudents.length})`}
                </p>
                {rosterStudents.length === 0 ? (
                  <p className="text-sm text-slate-500 py-6 text-center rounded-xl bg-slate-50">
                    {lang === 'ar'
                      ? 'لا يوجد تلاميذ مسجلون في هذا الفوج حالياً.'
                      : 'Aucun élève inscrit dans ce groupe.'}
                  </p>
                ) : (
                  <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200/80 overflow-hidden">
                    {rosterStudents.map((st) => {
                      const stName = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
                      return (
                        <div
                          key={st.id}
                          className="p-3.5 bg-white flex flex-wrap items-center justify-between gap-3"
                        >
                          <div className="flex items-center gap-3 min-w-0">
                            <Avatar
                              name={stName}
                              src={st.avatarUrl}
                              size="sm"
                              tone={rosterClass.accentColor}
                            />
                            <div className="min-w-0">
                              <p className="text-sm font-bold text-slate-900 truncate">
                                {stName}
                              </p>
                              <p className="text-[11px] text-slate-500 truncate">
                                {lang === 'ar' ? st.parentNameAr : st.parentNameFr} ·{' '}
                                <span dir="ltr" className="tabular-nums">
                                  {st.parentPhone}
                                </span>
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-1.5 shrink-0">
                            <button
                              type="button"
                              onClick={() => {
                                setRosterClassId(null);
                                onOpenTransfer(st);
                              }}
                              className="h-8 px-2.5 rounded-lg bg-[#1E3A8A]/8 text-[#1E3A8A] hover:bg-[#1E3A8A] hover:text-white text-[11px] font-bold inline-flex items-center gap-1 transition-colors"
                            >
                              <ArrowLeftRight className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'تحويل' : 'Transférer'}</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRosterClassId(null);
                                onEditStudent(st);
                              }}
                              className="h-8 w-8 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 flex items-center justify-center"
                              aria-label="Edit"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setRosterClassId(null);
                                onOpenReceipt(st);
                              }}
                              className="h-8 w-8 rounded-lg bg-[#F0FDFA] text-[#0F766E] hover:bg-[#0D9488] hover:text-white flex items-center justify-center"
                              aria-label="Receipt"
                            >
                              <Printer className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Safety Check Warning Modal: Cannot delete group with assigned students */}
      {deleteBlockedClass && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setDeleteBlockedClass(null)}
        >
          <div
            role="alertdialog"
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3">
              <span className="w-11 h-11 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <ShieldAlert className="w-6 h-6" />
              </span>
              <div>
                <h3 className="text-base font-extrabold text-slate-900">
                  {lang === 'ar'
                    ? 'تنبيه أمان: لا يمكن حذف هذا الفوج'
                    : 'Sécurité : suppression impossible'}
                </h3>
                <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                  {lang === 'ar'
                    ? `يوجد حالياً ${deleteBlockedClass.count} تلاميذ مسجلين في "${deleteBlockedClass.cls.nameAr}". يرجى تحويل التلاميذ إلى فوج آخر أولاً أو أرشفة الفوج للحفاظ على السجلات.`
                    : `${deleteBlockedClass.count} élèves sont encore affectés à « ${deleteBlockedClass.cls.nameFr} ». Transférez-les ou archivez le groupe.`}
                </p>
              </div>
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  onToggleArchiveClass(deleteBlockedClass.cls.id);
                  setDeleteBlockedClass(null);
                }}
                className="h-10 px-4 rounded-xl bg-[#F59E0B] text-slate-950 text-xs font-extrabold hover:bg-[#D97706] hover:text-white inline-flex items-center gap-1.5"
              >
                <Archive className="w-3.5 h-3.5" />
                <span>{lang === 'ar' ? 'أرشفة بدلاً من الحذف' : 'Archiver plutôt'}</span>
              </button>
              <button
                type="button"
                onClick={() => setDeleteBlockedClass(null)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {lang === 'ar' ? 'حسناً' : 'Compris'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Empty Group Modal */}
      {pendingDeleteClass && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setPendingDeleteClass(null)}
        >
          <div
            role="alertdialog"
            className="w-full max-w-sm rounded-2xl bg-white shadow-2xl p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-base font-extrabold text-slate-900">
              {lang === 'ar' ? 'تأكيد حذف الفوج' : 'Confirmer la suppression'}
            </h3>
            <p className="text-sm text-slate-600">
              {lang === 'ar'
                ? `هل أنت متأكد من حذف "${pendingDeleteClass.nameAr}" نهائياً؟ الفوج لا يحتوي على تلاميذ.`
                : `Supprimer définitivement « ${pendingDeleteClass.nameFr} » ?`}
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setPendingDeleteClass(null)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700"
              >
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="button"
                onClick={() => {
                  onDeleteClass(pendingDeleteClass.id);
                  setPendingDeleteClass(null);
                }}
                className="h-10 px-4 rounded-xl bg-red-600 text-white text-xs font-bold hover:bg-red-700"
              >
                {lang === 'ar' ? 'حذف نهائي' : 'Supprimer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
