import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  FileCheck2,
  FileText,
  ImagePlus,
  Meh,
  Menu,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Plus,
  Printer,
  QrCode,
  Send,
  ShieldCheck,
  Smile,
  Sparkles,
  Trash2,
  UserCheck,
  UserX,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import type {
  AttendanceStatus,
  ClassGroup,
  CurriculumSubject,
  DailyReport,
  DocumentRequest,
  DocumentRequestType,
  GradeEntry,
  GradeLockConfig,
  GradeSubmissionMeta,
  HomeworkAttachment,
  HomeworkItem,
  Language,
  MealConsumption,
  MoodType,
  NapDuration,
  NapQuality,
  PickupPerson,
  PickupVerificationLog,
  PrimaryStudentEval,
  PublishedClassMeta,
  PublishedStudentReportMeta,
  School,
  StaffMember,
  Student,
  SubjectExemption,
  TermKey,
} from '../../types';
import { ACTIVITY_OPTIONS, formatShortDate, QUICK_TEACHER_NOTES, TRANSLATIONS } from '../../i18n';
import { ACTIVITY_PHOTO_PRESETS, TODAY_ISO } from '../../data/initialData';
import { Avatar } from '../Avatar';
import { BrandMark } from '../BrandMark';
import { SchoolBadge } from '../SchoolBadge';
import { QRCodeMark } from '../QRCodeMark';
import { SchoolSelector } from '../SchoolSelector';
import { SAAS_PLANS } from '../../data/plans';
import { GradebookPanel } from './GradebookPanel';
import { PrimaryEvaluationPanel } from '../admin/PrimaryEvaluationPanel';
import { detectPrimaryLevelFromClass } from '../../data/algerianPrimaryRules';
import { FulfilledDocumentModal } from '../FulfilledDocumentModal';
import { BrandAboutFooter } from '../admin/BrandAboutFooter';
import {
  AttachmentChips,
  AttachmentPreviewModal,
  HomeworkAttachmentUploader,
} from '../HomeworkAttachments';

type TeacherTab = 'reports' | 'gradebook' | 'pickup' | 'homework' | 'documents';

interface TeacherViewProps {
  schools: School[];
  activeSchool: School;
  onChangeSchool: (schoolId: string) => void;
  classes: ClassGroup[];
  students: Student[];
  staff?: StaffMember[];
  reports: Record<string, DailyReport>;
  pickupPersons: Record<string, PickupPerson[]>;
  pickupLogs: PickupVerificationLog[];
  homework: HomeworkItem[];
  curriculumSubjects: CurriculumSubject[];
  exemptions: SubjectExemption[];
  gradebook: Record<string, Record<string, GradeEntry>>;
  publishedClasses: Record<string, PublishedClassMeta>;
  publishedStudentReports?: Record<TermKey, Record<string, PublishedStudentReportMeta>>;
  submittedClasses?: Record<string, GradeSubmissionMeta>;
  primaryEvals?: Record<string, PrimaryStudentEval>;
  tamazightEnabled?: boolean;
  onUpdatePrimaryEval?: (
    studentId: string,
    updater: (prev: PrimaryStudentEval) => PrimaryStudentEval
  ) => void;
  hasQrPickup: boolean;
  hasGrades: boolean;
  lang: Language;
  onSaveReport: (report: DailyReport, studentName: string) => void;
  onUpdateAttendance: (studentId: string, status: AttendanceStatus) => void;
  onVerifyPickup: (studentId: string, person: PickupPerson) => void;
  onAddHomework: (item: Omit<HomeworkItem, 'id' | 'schoolId' | 'createdAt'>) => void;
  onDeleteHomework: (id: string) => void;
  onUpdateGradeEntry: (
    studentId: string,
    subjectId: string,
    patch: Partial<GradeEntry>
  ) => void;
  onSubmitClassGradesForReview: (classId: string, term?: TermKey) => void;
  initialClassId?: string;
  activeStaffId?: string;
  docRequests?: DocumentRequest[];
  onRequestDocument?: (payload: {
    docType: DocumentRequestType;
    staffId?: string;
    studentId?: string;
    note?: string;
  }) => void;
  termGradebook?: Record<TermKey, Record<string, Record<string, GradeEntry>>>;
  activeTerm?: TermKey;
  onChangeTerm?: (term: TermKey) => void;
  gradeLockConfig?: GradeLockConfig;
}

const MEAL_LEVELS: MealConsumption[] = ['all', 'half', 'little', 'none'];
const NAP_DURATIONS: NapDuration[] = ['none', '30m', '1h', '1h30', '2h'];
const MOOD_LIST: MoodType[] = ['happy', 'energetic', 'calm', 'tired'];

export const TeacherView: React.FC<TeacherViewProps> = ({
  schools,
  activeSchool,
  onChangeSchool,
  classes,
  students,
  staff = [],
  reports,
  pickupPersons,
  pickupLogs,
  homework,
  curriculumSubjects,
  exemptions,
  gradebook,
  publishedClasses,
  publishedStudentReports,
  submittedClasses = {},
  primaryEvals = {},
  tamazightEnabled = false,
  onUpdatePrimaryEval,
  hasQrPickup,
  hasGrades,
  lang,
  onSaveReport,
  onUpdateAttendance,
  onVerifyPickup,
  onAddHomework,
  onDeleteHomework,
  onUpdateGradeEntry,
  onSubmitClassGradesForReview,
  initialClassId,
  activeStaffId,
  docRequests = [],
  onRequestDocument,
  termGradebook,
  activeTerm = 't1',
  onChangeTerm,
  gradeLockConfig,
}) => {
  const t = TRANSLATIONS[lang].teacher;
  const attT = TRANSLATIONS[lang].admin.attendance;
  const [teacherTab, setTeacherTab] = useState<TeacherTab>('reports');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [docNote, setDocNote] = useState('');
  const [viewingDocRequest, setViewingDocRequest] = useState<DocumentRequest | null>(null);
  const [selectedClassId, setSelectedClassId] = useState(
    initialClassId && classes.some((c) => c.id === initialClassId)
      ? initialClassId
      : classes[0]?.id ?? ''
  );
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [mobileEditorOpen, setMobileEditorOpen] = useState(false);
  const [hwSubject, setHwSubject] = useState('');
  const [hwTitle, setHwTitle] = useState('');
  const [hwDesc, setHwDesc] = useState('');
  const [hwDueDate, setHwDueDate] = useState('2026-12-30');
  const [hwAttachments, setHwAttachments] = useState<HomeworkAttachment[]>([]);
  const [previewAttachment, setPreviewAttachment] = useState<HomeworkAttachment | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!classes.some((c) => c.id === selectedClassId)) {
      setSelectedClassId(classes[0]?.id ?? '');
      setMobileEditorOpen(false);
    }
  }, [classes, selectedClassId]);

  const selectedClass = classes.find((c) => c.id === selectedClassId) ?? classes[0];

  const selectedClassSubjects = useMemo(
    () =>
      curriculumSubjects
        .filter((s) => s.classId === selectedClassId)
        .sort((a, b) => a.order - b.order),
    [curriculumSubjects, selectedClassId]
  );

  const activeHwSubject =
    hwSubject ||
    (selectedClassSubjects[0]
      ? lang === 'ar'
        ? selectedClassSubjects[0].nameAr
        : selectedClassSubjects[0].nameFr
      : 'اللغة العربية');

  const assignedEducators = useMemo(() => {
    if (!selectedClass) return [];
    return staff.filter((m) =>
      m.assignedGroupIds && m.assignedGroupIds.length > 0
        ? m.assignedGroupIds.includes(selectedClass.id)
        : m.assignedGroupId === selectedClass.id
    );
  }, [staff, selectedClass]);

  const leaveAlerts = useMemo(
    () =>
      assignedEducators
        .filter((m) => m.hrStatus === 'leave' || m.hrStatus === 'absent')
        .map((m) => ({
          member: m,
          substitute: m.substituteStaffId
            ? staff.find((s) => s.id === m.substituteStaffId)
            : undefined,
        })),
    [assignedEducators, staff]
  );

  const selectedEducatorLabel = useMemo(() => {
    if (assignedEducators.length > 0) {
      return assignedEducators
        .map((m) => (lang === 'ar' ? m.fullNameAr : m.fullNameFr))
        .join(' · ');
    }
    if (!selectedClass) return '';
    return lang === 'ar' ? selectedClass.teacherAr : selectedClass.teacherFr;
  }, [assignedEducators, selectedClass, lang]);

  const classStudents = useMemo(
    () => students.filter((s) => s.classId === selectedClassId),
    [students, selectedClassId]
  );

  useEffect(() => {
    if (classStudents.length === 0) {
      setSelectedStudentId(null);
    } else if (!classStudents.some((s) => s.id === selectedStudentId)) {
      setSelectedStudentId(classStudents[0].id);
    }
  }, [classStudents, selectedStudentId]);

  const activeStudent = classStudents.find((s) => s.id === selectedStudentId) ?? null;

  // Draft form state synced with selected student
  const [breakfast, setBreakfast] = useState<MealConsumption>('all');
  const [lunch, setLunch] = useState<MealConsumption>('all');
  const [snack, setSnack] = useState<MealConsumption>('half');
  const [napDuration, setNapDuration] = useState<NapDuration>('1h');
  const [napQuality, setNapQuality] = useState<NapQuality>('calm');
  const [activities, setActivities] = useState<string[]>(['drawing', 'quran']);
  const [customActivity, setCustomActivity] = useState('');
  const [mood, setMood] = useState<MoodType>('happy');
  const [noteAr, setNoteAr] = useState('');
  const [noteFr, setNoteFr] = useState('');
  const [activityPhotoUrl, setActivityPhotoUrl] = useState<string | undefined>(
    ACTIVITY_PHOTO_PRESETS[0].url
  );
  const [activityPhotoCaptionAr, setActivityPhotoCaptionAr] = useState<string | undefined>(
    ACTIVITY_PHOTO_PRESETS[0].captionAr
  );
  const [activityPhotoCaptionFr, setActivityPhotoCaptionFr] = useState<string | undefined>(
    ACTIVITY_PHOTO_PRESETS[0].captionFr
  );

  useEffect(() => {
    if (!activeStudent) return;
    const existing = reports[activeStudent.id];
    if (existing) {
      setBreakfast(existing.breakfast);
      setLunch(existing.lunch);
      setSnack(existing.snack);
      setNapDuration(existing.napDuration);
      setNapQuality(existing.napQuality);
      setActivities(existing.activities);
      setCustomActivity(existing.customActivity ?? '');
      setMood(existing.mood);
      setNoteAr(existing.noteAr);
      setNoteFr(existing.noteFr);
      setActivityPhotoUrl(existing.activityPhotoUrl);
      setActivityPhotoCaptionAr(existing.activityPhotoCaptionAr);
      setActivityPhotoCaptionFr(existing.activityPhotoCaptionFr);
    } else {
      setBreakfast('all');
      setLunch('all');
      setSnack('all');
      setNapDuration('1h');
      setNapQuality('calm');
      setActivities(['drawing', 'blocks']);
      setCustomActivity('');
      setMood('happy');
      setNoteAr('');
      setNoteFr('');
      setActivityPhotoUrl(ACTIVITY_PHOTO_PRESETS[0].url);
      setActivityPhotoCaptionAr(ACTIVITY_PHOTO_PRESETS[0].captionAr);
      setActivityPhotoCaptionFr(ACTIVITY_PHOTO_PRESETS[0].captionFr);
    }
  }, [activeStudent, reports]);

  const sentCount = useMemo(
    () => classStudents.filter((s) => reports[s.id]?.sent).length,
    [classStudents, reports]
  );

  const toggleActivity = (id: string) => {
    setActivities((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSelectStudent = (id: string) => {
    setSelectedStudentId(id);
    setMobileEditorOpen(true);
  };

  const handleApplyPreset = (preset: { ar: string; fr: string }) => {
    setNoteAr(preset.ar);
    setNoteFr(preset.fr);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setActivityPhotoUrl(reader.result);
        setActivityPhotoCaptionAr('صورة مرفقة من نشاط القسم اليوم');
        setActivityPhotoCaptionFr("Photo de l'activité du jour");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeStudent) return;
    const now = new Date();
    const sentAt = `${String(now.getHours()).padStart(2, '0')}:${String(
      now.getMinutes()
    ).padStart(2, '0')}`;

    const finalNoteAr =
      noteAr.trim() || noteFr.trim() || QUICK_TEACHER_NOTES[0].ar;
    const finalNoteFr =
      noteFr.trim() || noteAr.trim() || QUICK_TEACHER_NOTES[0].fr;

    onSaveReport(
      {
        studentId: activeStudent.id,
        date: TODAY_ISO,
        sentAt,
        breakfast,
        lunch,
        snack,
        napDuration,
        napQuality,
        activities,
        customActivity: customActivity.trim() || undefined,
        mood,
        noteAr: finalNoteAr,
        noteFr: finalNoteFr,
        activityPhotoUrl,
        activityPhotoCaptionAr,
        activityPhotoCaptionFr,
        acknowledgedByParent: false,
        sent: true,
      },
      lang === 'ar' ? activeStudent.fullNameAr : activeStudent.fullNameFr
    );
    setMobileEditorOpen(false);
  };

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const activeReport = activeStudent ? reports[activeStudent.id] : undefined;

  const progressPct =
    classStudents.length > 0 ? Math.round((sentCount / classStudents.length) * 100) : 0;

  const currentStaffMember = useMemo(() => {
    if (activeStaffId) {
      const found = staff.find((m) => m.id === activeStaffId);
      if (found) return found;
    }
    return assignedEducators[0] ?? staff[0];
  }, [activeStaffId, staff, assignedEducators]);

  const myDocRequests = useMemo(() => {
    return docRequests
      .filter(
        (r) =>
          r.requesterRole === 'teacher' &&
          (!currentStaffMember || !r.staffId || r.staffId === currentStaffMember.id)
      )
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [docRequests, currentStaffMember]);

  const fulfilledDocsCount = myDocRequests.filter((r) => r.status === 'fulfilled').length;

  const teacherNavItems: {
    id: TeacherTab;
    label: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'reports',
      label: lang === 'ar' ? 'التقرير اليومي' : 'Rapport quotidien',
      icon: <Sparkles className="w-4.5 h-4.5 shrink-0" />,
      badge: classStudents.length > sentCount ? classStudents.length - sentCount : undefined,
    },
    {
      id: 'gradebook',
      label: lang === 'ar' ? 'حجز النقاط والتقييمات' : 'Saisie des notes',
      icon: <Award className="w-4.5 h-4.5 shrink-0" />,
    },
    {
      id: 'pickup',
      label: lang === 'ar' ? 'التحقق من الاستلام QR' : 'Vérification QR sortie',
      icon: <QrCode className="w-4.5 h-4.5 shrink-0" />,
    },
    {
      id: 'homework',
      label: lang === 'ar' ? 'الواجبات المنزلية' : 'Devoirs du jour',
      icon: <BookOpen className="w-4.5 h-4.5 shrink-0" />,
    },
    {
      id: 'documents',
      label: lang === 'ar' ? 'الوثائق الإدارية' : 'Mes documents',
      icon: <FileCheck2 className="w-4.5 h-4.5 shrink-0" />,
      badge: fulfilledDocsCount > 0 ? fulfilledDocsCount : undefined,
    },
  ];

  const renderSidebarContent = (collapsed: boolean, isMobile = false) => (
    <>
      <div
        className={`pb-4 mb-4 border-b border-white/15 flex flex-col gap-3 ${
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
              className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          ) : (
            !collapsed && (
              <button
                type="button"
                onClick={() => setSidebarCollapsed(true)}
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-teal-100 hover:text-white flex items-center justify-center shrink-0"
                title={lang === 'ar' ? 'طي القائمة' : 'Réduire'}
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
            className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-teal-100 hover:text-white flex items-center justify-center"
            title={lang === 'ar' ? 'توسيع القائمة' : 'Agrandir'}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        {!collapsed ? (
          <div className="w-full rounded-xl bg-white/12 border border-white/15 p-2.5 flex items-center gap-2.5">
            <SchoolBadge school={activeSchool} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">
                {lang === 'ar' ? activeSchool.shortNameAr : activeSchool.shortNameFr}
              </p>
              <p className="text-[10px] text-emerald-100/90 truncate">
                {lang === 'ar' ? 'فضاء المربية والأستاذ' : 'Espace Éducatrice'}
              </p>
            </div>
          </div>
        ) : (
          <SchoolBadge school={activeSchool} size="sm" />
        )}
      </div>

      <nav className="space-y-1.5 flex-1">
        {teacherNavItems.map((item) => {
          const active = teacherTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={collapsed ? item.label : undefined}
              onClick={() => {
                setTeacherTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`group relative w-full flex items-center rounded-xl text-sm font-bold transition-all ${
                collapsed ? 'justify-center px-0 py-3' : 'justify-between gap-2.5 px-3.5 py-2.5'
              } ${
                active
                  ? 'bg-white text-[#0F766E] shadow-md shadow-emerald-950/20'
                  : 'text-teal-50/90 hover:bg-white/12 hover:text-white'
              }`}
            >
              <span className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5 truncate'}`}>
                {item.icon}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.badge !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                    active ? 'bg-[#0D9488] text-white' : 'bg-amber-300 text-slate-950'
                  }`}
                >
                  {item.badge}
                </span>
              )}
              {collapsed && item.badge !== undefined && (
                <span className="absolute top-1.5 end-1.5 w-2.5 h-2.5 rounded-full bg-amber-300 ring-2 ring-[#0F766E]" />
              )}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="mt-5 rounded-2xl bg-white/12 border border-white/15 p-4 space-y-2">
          <div className="flex items-center justify-between text-xs font-bold text-white/95">
            <span>{t.reportsProgress}</span>
            <span className="text-amber-300 tabular-nums">
              {sentCount}/{classStudents.length}
            </span>
          </div>
          <div className="h-2 rounded-full bg-white/20 overflow-hidden">
            <div
              className="h-full rounded-full bg-amber-300 transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      )}
    </>
  );

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5 sm:py-7 pb-24 lg:pb-8 animate-fade-in">
      {/* Mobile Slide-Over Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex no-print">
          <div
            className="fixed inset-0 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 flex flex-col w-[280px] max-w-[85vw] h-full bg-gradient-to-b from-[#0D9488] via-[#0F766E] to-[#115E59] text-white p-5 shadow-2xl overflow-y-auto border-e border-white/15">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Collapsible Educator Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 rounded-3xl bg-gradient-to-b from-[#0D9488] via-[#0F766E] to-[#115E59] text-white border border-white/15 shadow-xl shadow-teal-950/18 sticky top-20 transition-all duration-300 no-print ${
            sidebarCollapsed ? 'w-[78px] p-3.5' : 'w-[252px] p-5'
          }`}
        >
          {renderSidebarContent(sidebarCollapsed, false)}
        </aside>

        {/* Main Educator Workspace */}
        <div className="flex-1 min-w-0 w-full space-y-6">
          {/* Welcoming Teal-Blue Gradient Banner */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0D9488] via-[#0F766E] to-[#1E3A8A] p-5 sm:p-7 text-white shadow-lg shadow-[#1E3A8A]/18">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -end-16 w-56 h-56 rounded-full bg-white/12 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -start-12 w-48 h-48 rounded-full bg-teal-300/18 blur-2xl"
            />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="flex items-start gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="lg:hidden mt-0.5 w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
                  aria-label="Menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <div className="min-w-0">
                  <p className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-100 bg-white/12 backdrop-blur-xs px-3 py-1 rounded-full mb-2.5">
                    <span>{lang === 'ar' ? activeSchool.nameAr : activeSchool.nameFr}</span>
                    {selectedClass && selectedEducatorLabel ? (
                      <>
                        <span>·</span>
                        <span>{selectedEducatorLabel}</span>
                      </>
                    ) : null}
                  </p>
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">
                    {t.title}
                  </h1>
                  <p className="text-sm text-teal-50/90 mt-1.5 max-w-2xl">{t.subtitle}</p>
                </div>
              </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
            <SchoolSelector
              schools={schools}
              activeSchoolId={activeSchool.id}
              onChangeSchool={onChangeSchool}
              lang={lang}
              variant="glass"
            />
            <div className="rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 px-5 py-3 min-w-[200px]">
              <div className="flex items-center justify-between text-xs font-bold text-white/95 mb-1.5">
                <span>{t.reportsProgress}</span>
                <span className="text-amber-300 tabular-nums">
                  {sentCount}/{classStudents.length}
                </span>
              </div>
              <div className="h-2 rounded-full bg-white/20 overflow-hidden">
                <div
                  className="h-full rounded-full bg-amber-300 transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Substitute Coverage Alert Banner */}
      {leaveAlerts.length > 0 && (
        <div className="rounded-2xl bg-amber-50 border border-amber-200 px-4 py-3 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="space-y-1 text-xs sm:text-sm text-amber-950">
            {leaveAlerts.map(({ member, substitute }) => {
              const name = lang === 'ar' ? member.fullNameAr : member.fullNameFr;
              const statusText =
                member.hrStatus === 'leave'
                  ? lang === 'ar'
                    ? 'في عطلة'
                    : 'en congé'
                  : lang === 'ar'
                  ? 'غائب(ة)'
                  : 'absent(e)';
              const subName = substitute
                ? lang === 'ar'
                  ? substitute.fullNameAr
                  : substitute.fullNameFr
                : '';
              return (
                <p key={member.id} className="font-semibold">
                  {lang === 'ar' ? (
                    <>
                      تنبيه تغطية: {name} ({statusText})
                      {subName ? ` — المربية البديلة: ${subName}` : ' — لم يتم تعيين بديل بعد'}
                    </>
                  ) : (
                    <>
                      Remplacement : {name} ({statusText})
                      {subName ? ` — Suppléant(e) : ${subName}` : ' — Aucun remplaçant désigné'}
                    </>
                  )}
                </p>
              );
            })}
          </div>
        </div>
      )}

      {/* Class Selector strip */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {classes.map((cls) => {
          const active = cls.id === selectedClassId;
          const count = students.filter((s) => s.classId === cls.id).length;
          return (
            <button
              key={cls.id}
              type="button"
              onClick={() => {
                setSelectedClassId(cls.id);
                setHwSubject('');
                setMobileEditorOpen(false);
              }}
              className={`px-4 py-2.5 rounded-xl text-sm font-bold whitespace-nowrap shrink-0 border transition-all ${
                active
                  ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm'
                  : 'bg-white text-slate-700 border-[#E2E8F0] hover:border-[#1E3A8A]/40'
              }`}
            >
              <span>{lang === 'ar' ? cls.nameAr : cls.nameFr}</span>
              <span className={`ms-1.5 text-xs tabular-nums ${active ? 'text-blue-200' : 'text-slate-400'}`}>
                {count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Module Switcher Pills (Mobile/Tablet quick access) */}
      <div className="flex lg:hidden items-center gap-2 overflow-x-auto no-scrollbar">
        {teacherNavItems.map((tab) => {
          const active = teacherTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setTeacherTab(tab.id)}
              className={`inline-flex items-center gap-2 h-10 px-4 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 border transition-all ${
                active
                  ? 'bg-[#0D9488] text-white border-[#0D9488] shadow-sm'
                  : 'bg-white text-slate-700 border-[#E2E8F0] hover:border-[#0D9488]/40'
              }`}
            >
              {tab.icon}
              <span>{tab.label}</span>
              {tab.badge !== undefined && (
                <span className="px-1.5 py-0.5 rounded-full bg-amber-300 text-slate-950 text-[10px] font-extrabold">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Educator Interactive Gradebook Workspace (Primary 1AP-5AP or Kindergarten) */}
      {teacherTab === 'gradebook' && selectedClass && (
        detectPrimaryLevelFromClass(selectedClass) ? (
          <PrimaryEvaluationPanel
            school={activeSchool}
            students={students}
            classes={classes}
            fixedClassId={selectedClass.id}
            mode="teacher"
            primaryEvals={primaryEvals}
            submittedClasses={submittedClasses}
            tamazightEnabled={tamazightEnabled}
            lang={lang}
            activeTerm={activeTerm}
            onChangeTerm={onChangeTerm}
            onUpdateEval={(studentId, updater) => onUpdatePrimaryEval?.(studentId, updater)}
            onSubmitForReview={(classId, term) => onSubmitClassGradesForReview(classId, term)}
          />
        ) : (
          <GradebookPanel
            school={activeSchool}
            classGroup={selectedClass}
            students={classStudents}
            subjects={selectedClassSubjects}
            exemptions={exemptions}
            gradebook={gradebook}
            termGradebook={termGradebook}
            activeTerm={activeTerm}
            onChangeTerm={onChangeTerm}
            gradeLockConfig={gradeLockConfig}
            publishedMeta={publishedClasses[selectedClass.id]}
            publishedStudentReports={publishedStudentReports}
            submittedMeta={submittedClasses[`${selectedClass.id}:${activeTerm}`]}
            mode="teacher"
            lang={lang}
            onUpdateGradeEntry={onUpdateGradeEntry}
            onSubmitForReview={(classId, term) => onSubmitClassGradesForReview(classId, term)}
          />
        )
      )}

      {/* Educator Administrative Document Requests Workspace */}
      {teacherTab === 'documents' && (
        <div className="space-y-5 animate-slide-up">
          <div className="rounded-3xl card-surface p-5 sm:p-6 space-y-5">
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
                  <FileCheck2 className="w-5.5 h-5.5" />
                </span>
                <div>
                  <h2 className="text-lg font-extrabold text-slate-900">
                    {lang === 'ar' ? 'طلب وثيقة إدارية رسمية' : 'Demander un document administratif'}
                  </h2>
                  <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                    {lang === 'ar'
                      ? 'أرسل طلبك مباشرة إلى إدارة المؤسسة وستصلك الوثيقة جاهزة للطباعة A4 بمجرد المصادقة عليها.'
                      : 'Envoyez votre demande à la direction et téléchargez le document officiel A4 dès validation.'}
                  </p>
                </div>
              </div>
              {currentStaffMember && (
                <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-bold">
                  {lang === 'ar' ? currentStaffMember.fullNameAr : currentStaffMember.fullNameFr}
                </span>
              )}
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-600">
                {lang === 'ar' ? 'ملاحظة اختيارية للإدارة (الغرض من الوثيقة)' : 'Note optionnelle (motif)'}
              </label>
              <input
                type="text"
                value={docNote}
                onChange={(e) => setDocNote(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'مثال: لملف بنكي، ضمان اجتماعي CNAS، سكن...'
                    : 'Ex : Dossier bancaire, CNAS...'
                }
                className="w-full h-11 px-4 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 outline-none focus:border-[#0D9488]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {(
                [
                  {
                    type: 'work_certificate' as const,
                    ar: 'طلب شهادة عمل',
                    fr: 'Attestation de travail',
                    descAr: 'شهادة إثبات الوظيفة والأقدمية موقعة من المدير',
                    descFr: 'Justificatif officiel d’emploi et d’ancienneté',
                    color: 'from-[#1E3A8A] to-[#2563EB]',
                  },
                  {
                    type: 'monthly_payslip' as const,
                    ar: 'كشف راتب شهري',
                    fr: 'Bulletin de paie mensuel',
                    descAr: 'تفصيل الأجر الشهري والخصومات والصافي للدفع',
                    descFr: 'Détail mensuel, retenues et net à payer',
                    color: 'from-[#0D9488] to-[#0F766E]',
                  },
                  {
                    type: 'annual_payslip' as const,
                    ar: 'كشف راتب سنوي',
                    fr: 'Relevé annuel de paie',
                    descAr: 'ملخص الأجور السنوي الإجمالي للأغراض الإدارية',
                    descFr: 'Récapitulatif annuel des salaires versés',
                    color: 'from-indigo-700 to-indigo-900',
                  },
                ]
              ).map((item) => (
                <div
                  key={item.type}
                  className="rounded-2xl border border-slate-200/80 bg-slate-50/60 p-4 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-1.5">
                    <span
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${item.color} text-white flex items-center justify-center shadow-xs`}
                    >
                      <FileText className="w-5 h-5" />
                    </span>
                    <h3 className="text-sm font-extrabold text-slate-900 pt-1">
                      {lang === 'ar' ? item.ar : item.fr}
                    </h3>
                    <p className="text-xs text-slate-500 leading-relaxed">
                      {lang === 'ar' ? item.descAr : item.descFr}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onRequestDocument?.({
                        docType: item.type,
                        staffId: currentStaffMember?.id,
                        note: docNote.trim() || undefined,
                      });
                      setDocNote('');
                    }}
                    className="w-full h-10 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إرسال الطلب' : 'Envoyer la demande'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* Request History & Ready Downloads */}
          <div className="rounded-3xl card-surface overflow-hidden">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900">
                {lang === 'ar' ? 'سجل طلباتي والوثائق الجاهزة' : 'Historique et documents prêts'}
              </h3>
              <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold tabular-nums">
                {myDocRequests.length}
              </span>
            </div>
            {myDocRequests.length === 0 ? (
              <div className="py-10 text-center text-sm text-slate-500">
                {lang === 'ar'
                  ? 'لم تقم بإرسال أي طلب وثيقة بعد.'
                  : 'Aucune demande envoyée pour le moment.'}
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {myDocRequests.map((req) => {
                  const labels: Record<DocumentRequestType, { ar: string; fr: string }> = {
                    work_certificate: { ar: 'شهادة عمل رسمية', fr: 'Attestation de travail' },
                    monthly_payslip: { ar: 'كشف راتب شهري', fr: 'Bulletin de paie mensuel' },
                    annual_payslip: { ar: 'كشف راتب سنوي', fr: 'Relevé annuel des salaires' },
                    school_certificate: { ar: 'شهادة مدرسية', fr: 'Certificat de scolarité' },
                  };
                  const lbl = labels[req.docType];
                  return (
                    <div
                      key={req.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-slate-900">
                            {lang === 'ar' ? lbl.ar : lbl.fr}
                          </p>
                          {req.status === 'pending' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              <Clock className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'قيد الانتظار لدى الإدارة' : 'En attente'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'جاهزة للتحميل' : 'Prêt'}</span>
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums">
                          {formatShortDate(req.createdAt, lang)}
                          {req.referenceNumber ? ` · N° ${req.referenceNumber}` : ''}
                          {req.note ? ` · ${req.note}` : ''}
                        </p>
                      </div>
                      {req.status === 'fulfilled' && (
                        <button
                          type="button"
                          onClick={() => setViewingDocRequest(req)}
                          className="inline-flex items-center justify-center gap-1.5 h-10 px-4 rounded-xl bg-[#1E3A8A] text-white text-xs font-extrabold hover:bg-[#172554] shrink-0"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{lang === 'ar' ? 'عرض وطباعة PDF' : 'Voir / Imprimer PDF'}</span>
                        </button>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* QR Pick-up Verification Workspace */}
      {teacherTab === 'pickup' && (
        <div className="space-y-5 animate-slide-up">
          {!hasQrPickup ? (
            <div className="rounded-3xl card-surface p-8 text-center space-y-2">
              <QrCode className="w-10 h-10 text-[#F59E0B] mx-auto" />
              <h3 className="text-lg font-extrabold text-slate-900">
                {lang === 'ar'
                  ? 'نظام الاستلام الآمن برمز QR'
                  : 'Sortie sécurisée par QR Code'}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {lang === 'ar'
                  ? `متاح ابتداءً من ${SAAS_PLANS.pro.nameAr} للتحقق من هوية المستلمين المصرح لهم.`
                  : `Disponible à partir du ${SAAS_PLANS.pro.nameFr} pour vérifier les personnes autorisées.`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Student picker */}
              <div className="lg:col-span-4 space-y-2.5">
                <p className="text-xs font-bold text-slate-500 px-1">
                  {lang === 'ar' ? 'اختر التلميذ للتحقق من الاستلام:' : 'Sélectionner un élève :'}
                </p>
                {classStudents.map((st) => {
                  const name = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
                  const active = st.id === selectedStudentId;
                  const stLog = pickupLogs.find((l) => l.studentId === st.id);
                  return (
                    <button
                      key={st.id}
                      type="button"
                      onClick={() => setSelectedStudentId(st.id)}
                      className={`w-full rounded-2xl border p-3.5 flex items-center justify-between gap-3 text-start transition-all ${
                        active
                          ? 'bg-white border-[#1E3A8A] ring-2 ring-[#1E3A8A]/10 shadow-sm'
                          : 'card-surface hover:border-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <Avatar name={name} src={st.avatarUrl} size="sm" tone="teal" />
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900 truncate">{name}</p>
                          <p className="text-[11px] text-slate-500 truncate">
                            {lang === 'ar' ? st.parentNameAr : st.parentNameFr}
                          </p>
                        </div>
                      </div>
                      {stLog ? (
                        <span className="px-2 py-0.5 rounded-full bg-[#0D9488]/12 text-[#0F766E] text-[10px] font-extrabold shrink-0 tabular-nums">
                          {stLog.verifiedAt}
                        </span>
                      ) : (
                        <QrCode className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {/* Verification panel */}
              <div className="lg:col-span-8 space-y-5">
                {activeStudent ? (
                  <>
                    <div className="rounded-3xl card-surface p-5 sm:p-6 space-y-5">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-100">
                        <div className="flex items-center gap-3.5">
                          <Avatar
                            name={lang === 'ar' ? activeStudent.fullNameAr : activeStudent.fullNameFr}
                            src={activeStudent.avatarUrl}
                            size="lg"
                            tone="teal"
                          />
                          <div>
                            <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#0F766E]">
                              <ShieldCheck className="w-3.5 h-3.5" />
                              <span>
                                {lang === 'ar'
                                  ? 'التحقق الأمني عند المغادرة'
                                  : 'Contrôle sécurisé de sortie'}
                              </span>
                            </span>
                            <h2 className="text-xl font-extrabold text-slate-900">
                              {lang === 'ar' ? activeStudent.fullNameAr : activeStudent.fullNameFr}
                            </h2>
                            <p dir="ltr" className="text-xs font-mono text-slate-500 text-start">
                              QR-ID: {activeSchool.code}-{activeStudent.id.toUpperCase()}
                            </p>
                          </div>
                        </div>
                        <div className="self-start sm:self-center p-2 rounded-2xl bg-slate-50 border border-slate-200">
                          <QRCodeMark
                            seed={`${activeSchool.code}-PICKUP-${activeStudent.id}`}
                            size={76}
                            darkColor="#1E3A8A"
                          />
                        </div>
                      </div>

                      <div className="space-y-2.5">
                        <h3 className="text-sm font-bold text-slate-900">
                          {lang === 'ar'
                            ? 'الأشخاص المصرح لهم باستلام التلميذ'
                            : 'Personnes autorisées à récupérer l’enfant'}
                        </h3>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          {(
                            pickupPersons[activeStudent.id] ?? [
                              {
                                id: `auto-p-${activeStudent.id}`,
                                nameAr: activeStudent.parentNameAr,
                                nameFr: activeStudent.parentNameFr,
                                relationAr: 'ولي الأمر',
                                relationFr: 'Parent',
                                phone: activeStudent.parentPhone,
                                nationalIdLast4: '4821',
                              },
                            ]
                          ).map((person) => (
                            <div
                              key={person.id}
                              className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex flex-col justify-between gap-3"
                            >
                              <div className="space-y-1">
                                <div className="flex items-center justify-between gap-2">
                                  <p className="text-sm font-extrabold text-slate-900 truncate">
                                    {lang === 'ar' ? person.nameAr : person.nameFr}
                                  </p>
                                  <span className="px-2 py-0.5 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A] text-[10px] font-bold shrink-0">
                                    {lang === 'ar' ? person.relationAr : person.relationFr}
                                  </span>
                                </div>
                                <p dir="ltr" className="text-xs text-slate-600 tabular-nums flex items-center gap-1.5">
                                  <Phone className="w-3 h-3 text-[#0D9488]" />
                                  <span>{person.phone}</span>
                                </p>
                                <p className="text-[11px] text-slate-500">
                                  {lang === 'ar' ? 'آخر 4 أرقام ب.ت.و:' : 'CNI (4 derniers) :'}{' '}
                                  <span className="font-mono font-bold text-slate-700 tabular-nums">
                                    •••• {person.nationalIdLast4}
                                  </span>
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() => onVerifyPickup(activeStudent.id, person)}
                                className="w-full h-9 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] transition-colors inline-flex items-center justify-center gap-1.5"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {lang === 'ar'
                                    ? 'تأكيد التسليم الآمن'
                                    : 'Confirmer la remise'}
                                </span>
                              </button>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>

                    {/* Recent pickup verification logs */}
                    {pickupLogs.length > 0 && (
                      <div className="rounded-2xl card-surface p-5 space-y-3">
                        <h3 className="text-sm font-bold text-slate-900">
                          {lang === 'ar' ? 'سجل التسليمات المؤكدة اليوم' : 'Journal des sorties validées'}
                        </h3>
                        <div className="divide-y divide-slate-100">
                          {pickupLogs.slice(0, 5).map((log) => {
                            const st = students.find((s) => s.id === log.studentId);
                            return (
                              <div
                                key={log.id}
                                className="py-2.5 flex items-center justify-between gap-3 text-xs"
                              >
                                <div className="min-w-0">
                                  <p className="font-bold text-slate-900 truncate">
                                    {st ? (lang === 'ar' ? st.fullNameAr : st.fullNameFr) : log.studentId}
                                    {' → '}
                                    <span className="text-[#0F766E]">
                                      {lang === 'ar' ? log.personNameAr : log.personNameFr} (
                                      {lang === 'ar' ? log.relationAr : log.relationFr})
                                    </span>
                                  </p>
                                </div>
                                <span className="font-mono font-bold text-slate-500 tabular-nums shrink-0">
                                  {log.verifiedAt}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                ) : null}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Homework Posting Workspace */}
      {teacherTab === 'homework' && (
        <div className="space-y-5 animate-slide-up">
          {!hasGrades ? (
            <div className="rounded-3xl card-surface p-8 text-center space-y-2">
              <BookOpen className="w-10 h-10 text-[#F59E0B] mx-auto" />
              <h3 className="text-lg font-extrabold text-slate-900">
                {lang === 'ar' ? 'وحدة الواجبات المنزلية' : 'Module Devoirs quotidiens'}
              </h3>
              <p className="text-sm text-slate-500 max-w-md mx-auto">
                {lang === 'ar'
                  ? `متاح ضمن ${SAAS_PLANS.enterprise.nameAr} لنشر الواجبات ومشاركتها مع الأولياء.`
                  : `Disponible dans le ${SAAS_PLANS.enterprise.nameFr}.`}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!hwTitle.trim() || !selectedClassId) return;
                  const matched = selectedClassSubjects.find(
                    (s) => s.nameAr === activeHwSubject || s.nameFr === activeHwSubject
                  );
                  onAddHomework({
                    classId: selectedClassId,
                    subjectAr: matched?.nameAr ?? activeHwSubject.trim(),
                    subjectFr: matched?.nameFr ?? activeHwSubject.trim(),
                    titleAr: hwTitle.trim(),
                    titleFr: hwTitle.trim(),
                    descriptionAr: hwDesc.trim() || hwTitle.trim(),
                    descriptionFr: hwDesc.trim() || hwTitle.trim(),
                    dueDate: hwDueDate || '2026-12-30',
                    attachments: hwAttachments.length > 0 ? hwAttachments : undefined,
                  });
                  setHwTitle('');
                  setHwDesc('');
                  setHwAttachments([]);
                }}
                className="lg:col-span-5 rounded-3xl card-surface p-5 sm:p-6 space-y-4"
              >
                <div className="flex items-center gap-2 text-base font-extrabold text-slate-900">
                  <Plus className="w-5 h-5 text-[#0D9488]" />
                  <span>
                    {lang === 'ar'
                      ? `نشر واجب لـ ${selectedClass?.nameAr ?? ''}`
                      : `Publier un devoir (${selectedClass?.nameFr ?? ''})`}
                  </span>
                </div>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">
                    {lang === 'ar' ? 'المادة' : 'Matière'}
                  </span>
                  {selectedClassSubjects.length > 0 ? (
                    <select
                      value={activeHwSubject}
                      onChange={(e) => setHwSubject(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:border-[#0D9488]"
                    >
                      {selectedClassSubjects.map((s) => {
                        const label = lang === 'ar' ? s.nameAr : s.nameFr;
                        return (
                          <option key={s.id} value={label}>
                            {label}
                          </option>
                        );
                      })}
                    </select>
                  ) : (
                    <input
                      value={activeHwSubject}
                      onChange={(e) => setHwSubject(e.target.value)}
                      className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:border-[#0D9488]"
                    />
                  )}
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">
                    {lang === 'ar' ? 'عنوان الواجب *' : 'Titre du devoir *'}
                  </span>
                  <input
                    required
                    value={hwTitle}
                    onChange={(e) => setHwTitle(e.target.value)}
                    placeholder={
                      lang === 'ar' ? 'مثال: تلوين وحفظ حرف الباء' : 'Ex : Exercice page 14'
                    }
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:border-[#0D9488]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">
                    {lang === 'ar' ? 'التفاصيل / التعليمات' : 'Consignes'}
                  </span>
                  <textarea
                    rows={3}
                    value={hwDesc}
                    onChange={(e) => setHwDesc(e.target.value)}
                    className="w-full p-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:border-[#0D9488]"
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-600">
                    {lang === 'ar' ? 'تاريخ التسليم' : 'Échéance'}
                  </span>
                  <input
                    type="date"
                    value={hwDueDate}
                    onChange={(e) => setHwDueDate(e.target.value)}
                    className="w-full h-10 px-3 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 tabular-nums outline-none focus:border-[#0D9488]"
                  />
                </label>

                <HomeworkAttachmentUploader
                  attachments={hwAttachments}
                  onChange={setHwAttachments}
                  lang={lang}
                />

                <button
                  type="submit"
                  className="w-full h-11 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2 shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'نشر للأولياء' : 'Publier aux parents'}</span>
                </button>
              </form>

              <div className="lg:col-span-7 space-y-3">
                {homework.filter((h) => h.classId === selectedClassId).length === 0 ? (
                  <div className="rounded-3xl card-surface p-10 text-center text-sm text-slate-500">
                    {lang === 'ar'
                      ? 'لا توجد واجبات منشورة لهذا الفوج حالياً.'
                      : 'Aucun devoir publié pour cette classe.'}
                  </div>
                ) : (
                  homework
                    .filter((h) => h.classId === selectedClassId)
                    .map((hw) => (
                      <div key={hw.id} className="rounded-2xl card-surface p-4 space-y-3">
                        <div className="flex items-start justify-between gap-3">
                          <div className="space-y-1 min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold">
                              <span className="px-2 py-0.5 rounded-full bg-[#1E3A8A]/10 text-[#1E3A8A]">
                                {lang === 'ar' ? hw.subjectAr : hw.subjectFr}
                              </span>
                              <span className="inline-flex items-center gap-1 text-slate-500 tabular-nums">
                                <Calendar className="w-3 h-3" />
                                {formatShortDate(hw.dueDate, lang)}
                              </span>
                            </div>
                            <h4 className="text-sm font-extrabold text-slate-900">
                              {lang === 'ar' ? hw.titleAr : hw.titleFr}
                            </h4>
                            <p className="text-xs text-slate-600 leading-relaxed">
                              {lang === 'ar' ? hw.descriptionAr : hw.descriptionFr}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => onDeleteHomework(hw.id)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 shrink-0"
                            aria-label="Delete"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                        {hw.attachments && hw.attachments.length > 0 && (
                          <AttachmentChips
                            attachments={hw.attachments}
                            lang={lang}
                            onPreview={setPreviewAttachment}
                            compact
                          />
                        )}
                      </div>
                    ))
                )}
              </div>
            </div>
          )}

          <AttachmentPreviewModal
            attachment={previewAttachment}
            onClose={() => setPreviewAttachment(null)}
            lang={lang}
          />
        </div>
      )}

      {/* Split Workspace (Daily Reports) */}
      {teacherTab === 'reports' && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Student list */}
        <section
          className={`lg:col-span-4 space-y-3 ${mobileEditorOpen ? 'hidden lg:block' : 'block'}`}
        >
          {classStudents.length === 0 ? (
            <div className="rounded-2xl card-surface p-8 text-center text-sm font-medium text-slate-500">
              {t.noStudentsInClass}
            </div>
          ) : (
            classStudents.map((st) => {
            const name = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
            const rep = reports[st.id];
            const isSelected = st.id === selectedStudentId;
            return (
              <div
                key={st.id}
                className={`rounded-2xl bg-white border transition-all p-4 ${
                  isSelected
                    ? 'border-[#1E3A8A] ring-2 ring-[#1E3A8A]/10 shadow-md'
                    : 'border-[#E2E8F0] hover:border-slate-300 card-surface'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelectStudent(st.id)}
                  className="w-full flex items-center justify-between gap-3 text-start"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar
                      name={name}
                      src={st.avatarUrl}
                      size="md"
                      tone={selectedClass?.accentColor ?? 'teal'}
                    />
                    <div className="min-w-0">
                      <p className="font-bold text-slate-900 truncate">{name}</p>
                      <p className="text-xs text-slate-500 truncate">
                        {rep?.sent ? `${t.lastUpdated}: ${rep.sentAt}` : t.reportPending}
                      </p>
                    </div>
                  </div>

                  {rep?.sent ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E] bg-[#0D9488]/12 px-2.5 py-1 rounded-full shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{t.reportSent}</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#B45309] bg-[#F59E0B]/15 px-2.5 py-1 rounded-full shrink-0">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{t.reportPending}</span>
                    </span>
                  )}
                </button>

                {/* Quick attendance toggle strip */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="text-xs text-slate-500 font-medium">{t.attendanceQuick}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => onUpdateAttendance(st.id, 'present')}
                      className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                        st.attendance === 'present'
                          ? 'bg-[#0D9488] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      <span>{attT.present}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateAttendance(st.id, 'late')}
                      className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                        st.attendance === 'late'
                          ? 'bg-[#F59E0B] text-slate-950'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <Clock className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateAttendance(st.id, 'absent')}
                      className={`h-8 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 transition-colors ${
                        st.attendance === 'absent'
                          ? 'bg-red-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      <UserX className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
            })
          )}
        </section>

        {/* Daily Report Composer */}
        <section
          className={`lg:col-span-8 rounded-2xl card-surface overflow-hidden ${
            mobileEditorOpen ? 'block' : 'hidden lg:block'
          }`}
        >
          {!activeStudent ? (
            <div className="p-12 text-center text-slate-500 text-sm">
              {t.selectStudentPrompt}
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              {/* Composer Header */}
              <div className="p-5 sm:p-6 bg-[#1E3A8A]/[0.03] border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <button
                    type="button"
                    onClick={() => setMobileEditorOpen(false)}
                    className="lg:hidden h-10 w-10 rounded-xl bg-white border border-[#E2E8F0] flex items-center justify-center text-slate-700 shrink-0"
                    aria-label={TRANSLATIONS[lang].close}
                  >
                    <BackIcon className="w-4 h-4" />
                  </button>
                  <Avatar
                    name={lang === 'ar' ? activeStudent.fullNameAr : activeStudent.fullNameFr}
                    src={activeStudent.avatarUrl}
                    size="lg"
                    tone={selectedClass?.accentColor ?? 'teal'}
                  />
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#0D9488]">{t.reportTitle}</p>
                    <h2 className="text-lg sm:text-xl font-extrabold text-slate-900 truncate">
                      {lang === 'ar' ? activeStudent.fullNameAr : activeStudent.fullNameFr}
                    </h2>
                    <p className="text-xs text-slate-500 truncate">
                      {t.parentContact}: {lang === 'ar' ? activeStudent.parentNameAr : activeStudent.parentNameFr} ·{' '}
                      <span dir="ltr" className="tabular-nums">{activeStudent.parentPhone}</span>
                    </p>
                  </div>
                </div>

                {activeStudent.allergiesAr && (
                  <div className="flex items-center gap-2 rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/30 px-3.5 py-2 text-xs font-bold text-[#92400E] shrink-0">
                    <AlertTriangle className="w-4 h-4 shrink-0" />
                    <span>
                      {t.allergyAlert}: {lang === 'ar' ? activeStudent.allergiesAr : activeStudent.allergiesFr}
                    </span>
                  </div>
                )}
              </div>

              <div className="p-5 sm:p-6 space-y-7">
                {/* 1. Meals */}
                <div className="space-y-3.5">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Utensils className="w-4 h-4 text-[#F59E0B]" />
                    <h3>{t.mealsSection}</h3>
                  </div>
                  <div className="grid grid-cols-1 gap-3">
                    {(
                      [
                        { label: t.breakfast, value: breakfast, setter: setBreakfast },
                        { label: t.lunch, value: lunch, setter: setLunch },
                        { label: t.snack, value: snack, setter: setSnack },
                      ] as const
                    ).map((meal) => (
                      <div
                        key={meal.label}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 py-2.5 border-b border-slate-100 last:border-b-0"
                      >
                        <span className="text-sm font-semibold text-slate-700">{meal.label}</span>
                        <div className="grid grid-cols-2 sm:flex gap-1.5">
                          {MEAL_LEVELS.map((lvl) => {
                            const selected = meal.value === lvl;
                            return (
                              <button
                                key={lvl}
                                type="button"
                                onClick={() => meal.setter(lvl)}
                                className={`h-10 px-3 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                                  selected
                                    ? lvl === 'all'
                                      ? 'bg-[#0D9488] text-white border-[#0D9488] shadow-xs'
                                      : lvl === 'half'
                                      ? 'bg-[#F59E0B] text-slate-950 border-[#F59E0B] shadow-xs'
                                      : 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-xs'
                                    : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
                                }`}
                              >
                                {t.mealLevels[lvl]}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* 2. Nap time */}
                <div className="space-y-3.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Moon className="w-4 h-4 text-[#1E3A8A]" />
                    <h3>{t.napSection}</h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {NAP_DURATIONS.map((dur) => {
                      const active = napDuration === dur;
                      return (
                        <button
                          key={dur}
                          type="button"
                          onClick={() => setNapDuration(dur)}
                          className={`h-11 px-4 rounded-xl text-xs sm:text-sm font-bold border transition-all whitespace-nowrap ${
                            active
                              ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-xs'
                              : 'bg-white text-slate-600 border-[#E2E8F0] hover:border-[#1E3A8A]/40'
                          }`}
                        >
                          {t.napDurations[dur]}
                        </button>
                      );
                    })}
                  </div>

                  {napDuration !== 'none' && (
                    <div className="flex items-center gap-2.5 pt-1">
                      <span className="text-xs font-semibold text-slate-500">
                        {t.napQualityLabel}:
                      </span>
                      {(['calm', 'restless'] as NapQuality[]).map((q) => (
                        <button
                          key={q}
                          type="button"
                          onClick={() => setNapQuality(q)}
                          className={`h-9 px-3.5 rounded-lg text-xs font-bold border transition-colors ${
                            napQuality === q
                              ? 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/40'
                              : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
                          }`}
                        >
                          {t.napQuality[q]}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* 3. Activities */}
                <div className="space-y-3.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Palette className="w-4 h-4 text-[#0D9488]" />
                    <h3>{t.activitiesSection}</h3>
                  </div>

                  <div className="flex flex-wrap gap-2">
                    {ACTIVITY_OPTIONS.map((opt) => {
                      const active = activities.includes(opt.id);
                      return (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => toggleActivity(opt.id)}
                          className={`h-10 px-3.5 rounded-xl text-xs sm:text-sm font-bold border transition-all whitespace-nowrap ${
                            active
                              ? 'bg-[#0D9488] text-white border-[#0D9488] shadow-xs'
                              : 'bg-slate-50 text-slate-700 border-[#E2E8F0] hover:bg-slate-100'
                          }`}
                        >
                          {lang === 'ar' ? opt.ar : opt.fr}
                        </button>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    value={customActivity}
                    onChange={(e) => setCustomActivity(e.target.value)}
                    placeholder={t.customActivityPlaceholder}
                    className="w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D9488] outline-none"
                  />
                </div>

                {/* 4. Mood */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                    <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                    <h3>{t.moodSection}</h3>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {MOOD_LIST.map((m) => {
                      const active = mood === m;
                      const Icon =
                        m === 'happy'
                          ? Smile
                          : m === 'energetic'
                          ? Zap
                          : m === 'calm'
                          ? CheckCircle2
                          : Meh;
                      return (
                        <button
                          key={m}
                          type="button"
                          onClick={() => setMood(m)}
                          className={`h-12 px-3 rounded-xl border text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                            active
                              ? 'bg-[#F59E0B]/15 text-[#92400E] border-[#F59E0B] shadow-2xs'
                              : 'bg-white text-slate-600 border-[#E2E8F0] hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-4 h-4 shrink-0" />
                          <span>{t.moods[m]}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* 5. Activity Photo Attachment */}
                <div className="space-y-3.5 pt-2 border-t border-slate-100">
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <div className="flex items-center gap-2 text-sm font-bold text-slate-900">
                      <Camera className="w-4 h-4 text-[#1E3A8A]" />
                      <h3>{t.photoSection}</h3>
                    </div>

                    <div className="flex items-center gap-2">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-bold text-[#1E3A8A] hover:border-[#0D9488] hover:text-[#0D9488] transition-colors"
                      >
                        <ImagePlus className="w-3.5 h-3.5" />
                        <span>{t.uploadPhoto}</span>
                      </button>
                      {activityPhotoUrl && (
                        <button
                          type="button"
                          onClick={() => {
                            setActivityPhotoUrl(undefined);
                            setActivityPhotoCaptionAr(undefined);
                            setActivityPhotoCaptionFr(undefined);
                          }}
                          className="inline-flex items-center gap-1 h-9 px-3 rounded-lg text-xs font-semibold text-red-600 hover:bg-red-50 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>{t.removePhoto}</span>
                        </button>
                      )}
                    </div>
                  </div>
                  <p className="text-xs text-slate-500">{t.photoHint}</p>

                  {/* Sample gallery selector */}
                  <div className="grid grid-cols-3 gap-2.5">
                    {ACTIVITY_PHOTO_PRESETS.map((preset) => {
                      const selected = activityPhotoUrl === preset.url;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            setActivityPhotoUrl(preset.url);
                            setActivityPhotoCaptionAr(preset.captionAr);
                            setActivityPhotoCaptionFr(preset.captionFr);
                          }}
                          className={`group relative rounded-xl overflow-hidden border-2 transition-all aspect-[4/3] ${
                            selected
                              ? 'border-[#0D9488] ring-2 ring-[#0D9488]/20'
                              : 'border-transparent hover:border-slate-300'
                          }`}
                        >
                          <img
                            src={preset.url}
                            alt={lang === 'ar' ? preset.captionAr : preset.captionFr}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                          />
                          {selected && (
                            <span className="absolute top-1.5 end-1.5 w-6 h-6 rounded-full bg-[#0D9488] text-white flex items-center justify-center shadow-md">
                              <CheckCircle2 className="w-4 h-4" />
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Active preview */}
                  {activityPhotoUrl && (
                    <div className="rounded-2xl bg-slate-50 border border-[#E2E8F0] p-2.5 flex items-center gap-3">
                      <img
                        src={activityPhotoUrl}
                        alt={lang === 'ar' ? activityPhotoCaptionAr : activityPhotoCaptionFr}
                        referrerPolicy="no-referrer"
                        className="w-20 h-15 rounded-xl object-cover shrink-0"
                      />
                      <p className="text-xs font-semibold text-slate-700 leading-relaxed min-w-0">
                        {lang === 'ar' ? activityPhotoCaptionAr : activityPhotoCaptionFr}
                      </p>
                    </div>
                  )}
                </div>

                {/* 6. Note to parents */}
                <div className="space-y-3 pt-2 border-t border-slate-100">
                  <label className="block text-sm font-bold text-slate-900" htmlFor="teacher-note">
                    {t.noteSection}
                  </label>
                  <textarea
                    id="teacher-note"
                    rows={3}
                    value={lang === 'ar' ? noteAr : noteFr}
                    onChange={(e) => {
                      if (lang === 'ar') setNoteAr(e.target.value);
                      else setNoteFr(e.target.value);
                    }}
                    placeholder={t.notePlaceholder}
                    className="w-full p-3.5 rounded-xl border border-[#E2E8F0] bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D9488] outline-none leading-relaxed"
                  />

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-slate-500">{t.quickPhrases}:</span>
                    <div className="flex flex-wrap gap-2">
                      {QUICK_TEACHER_NOTES.map((phrase, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => handleApplyPreset(phrase)}
                          className="text-xs text-start px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-[#1E3A8A]/10 hover:text-[#1E3A8A] transition-colors"
                        >
                          {lang === 'ar' ? phrase.ar : phrase.fr}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Submit */}
                <div className="pt-3 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  {activeReport?.sent ? (
                    <p className="text-xs text-slate-500 font-medium">
                      {t.lastUpdated}: <span className="tabular-nums font-bold text-slate-700">{activeReport.sentAt}</span>
                    </p>
                  ) : (
                    <span />
                  )}
                  <button
                    type="submit"
                    className="inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] shadow-sm active:scale-[0.99] transition-all"
                  >
                    <Send className="w-4 h-4 shrink-0" />
                    <span>{activeReport?.sent ? t.updateReport : t.sendReport}</span>
                  </button>
                </div>
              </div>
            </form>
          )}
        </section>
      </div>
      )}

          {/* Official Scolify Brand About Footer Card */}
          <BrandAboutFooter lang={lang} />
        </div>
      </div>

      {/* Mobile bottom quick navigation */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 h-[60px] pb-safe bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-t border-[#E2E8F0] dark:border-slate-800 grid grid-cols-5 no-print">
        {teacherNavItems.map((item) => {
          const active = teacherTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTeacherTab(item.id)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-bold transition-colors ${
                active ? 'text-[#0D9488]' : 'text-slate-500'
              }`}
            >
              {item.icon}
              <span className="truncate max-w-[68px]">{item.label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>

      <FulfilledDocumentModal
        request={viewingDocRequest}
        school={activeSchool}
        staffMember={
          viewingDocRequest?.staffId
            ? staff.find((m) => m.id === viewingDocRequest.staffId) ?? currentStaffMember
            : currentStaffMember
        }
        lang={lang}
        onClose={() => setViewingDocRequest(null)}
      />
    </div>
  );
};
