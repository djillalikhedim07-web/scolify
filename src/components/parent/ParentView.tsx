import React, { useMemo, useState } from 'react';
import {
  AlertCircle,
  Award,
  BookOpen,
  Bus,
  Calendar,
  CalendarClock,
  Camera,
  CheckCircle2,
  Clock,
  Coffee,
  Cookie,
  CreditCard,
  FileCheck2,
  FileDown,
  Heart,
  IdCard,
  Megaphone,
  Menu,
  MessageCircleHeart,
  Moon,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Phone,
  Printer,
  Receipt,
  Send,
  ShieldCheck,
  ShieldOff,
  Smile,
  Stethoscope,
  UserPlus,
  Users,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import type {
  AbsenceRequest,
  Announcement,
  BusRoute,
  ClassGroup,
  CurriculumSubject,
  DailyReport,
  DocumentRequest,
  DocumentRequestType,
  GradeEntry,
  GradeSubject,
  HomeworkAttachment,
  HomeworkItem,
  InvoiceRecord,
  Language,
  ParentNotification,
  PickupPerson,
  PortfolioItem,
  PrimaryStudentEval,
  PublishedClassMeta,
  PublishedStudentReportMeta,
  School,
  Student,
  StudentTransportAssignment,
  SubjectExemption,
  TermKey,
} from '../../types';
import { ACTIVITY_OPTIONS, formatDZD, formatShortDate, tr, TRANSLATIONS } from '../../i18n';
import { ACTIVITY_PHOTO_PRESETS, NURSERY_HERO_IMAGE, TODAY_ISO } from '../../data/initialData';
import { DEFAULT_GRADES_TEMPLATE } from '../../data/saasData';
import { hasFeature, SAAS_PLANS } from '../../data/plans';
import {
  computeAnnualSummary,
  computeReportCard,
  QUALITATIVE_META,
  TERM_META,
} from '../../utils/pedagogy';
import { Avatar } from '../Avatar';
import { BrandMark } from '../BrandMark';
import { QRCodeMark } from '../QRCodeMark';
import { ReceiptModal } from '../ReceiptModal';
import { ReportCardModal } from '../ReportCardModal';
import { FulfilledDocumentModal } from '../FulfilledDocumentModal';
import { BrandAboutFooter } from '../admin/BrandAboutFooter';
import { SchoolBadge } from '../SchoolBadge';
import { AttachmentChips, AttachmentPreviewModal } from '../HomeworkAttachments';
import { EPaymentGatewayModal, type EPaymentResult } from '../EPaymentGatewayModal';
import { PrimaryReportCardModal } from '../admin/PrimaryReportCardModal';
import {
  computePrimaryAnnualOutcome,
  DECISION_META,
  getPrimarySubjectBreakdown,
  getSubjectsForLevel,
  MASTERY_META,
  PRIMARY_LEVEL_META,
} from '../../data/algerianPrimaryRules';

type ParentTab = 'feed' | 'academics' | 'announcements' | 'documents' | 'billing';

interface ParentViewProps {
  schools: School[];
  students: Student[];
  classes: ClassGroup[];
  reports: Record<string, DailyReport>;
  announcements: Announcement[];
  invoiceHistory: Record<string, InvoiceRecord[]>;
  busRoutes: BusRoute[];
  transportAssignments: StudentTransportAssignment[];
  pickupPersons: Record<string, PickupPerson[]>;
  absenceRequests: AbsenceRequest[];
  homework: HomeworkItem[];
  gradesByStudent: Record<string, GradeSubject[]>;
  curriculumSubjects: CurriculumSubject[];
  exemptions: SubjectExemption[];
  gradebook: Record<string, Record<string, GradeEntry>>;
  publishedClasses: Record<string, PublishedClassMeta>;
  publishedStudentReports?: Record<TermKey, Record<string, PublishedStudentReportMeta>>;
  portfolioItems: PortfolioItem[];
  lang: Language;
  onAcknowledgeReport: (studentId: string) => void;
  onPayInvoice: (
    studentId: string,
    methodAr: string,
    methodFr: string,
    transactionRef?: string
  ) => void;
  onSubmitAbsence: (studentId: string, schoolId: string, date: string, reason: string) => void;
  onReceiptOpened: () => void;
  onOpenPreReg?: (schoolId: string) => void;
  initialChildId?: string;
  docRequests?: DocumentRequest[];
  onRequestDocument?: (payload: {
    docType: DocumentRequestType;
    studentId?: string;
    note?: string;
  }) => void;
  termGradebook?: Record<TermKey, Record<string, Record<string, GradeEntry>>>;
  activeTerm?: TermKey;
  onChangeTerm?: (term: TermKey) => void;
  primaryEvals?: Record<string, PrimaryStudentEval>;
  tamazightEnabled?: boolean;
  parentNotifications?: ParentNotification[];
}

export const ParentView: React.FC<ParentViewProps> = ({
  schools,
  students,
  classes,
  reports,
  announcements,
  invoiceHistory,
  busRoutes,
  transportAssignments,
  pickupPersons,
  absenceRequests,
  homework,
  gradesByStudent,
  curriculumSubjects,
  exemptions,
  gradebook,
  publishedClasses,
  publishedStudentReports,
  portfolioItems,
  lang,
  onAcknowledgeReport,
  onPayInvoice,
  onSubmitAbsence,
  onReceiptOpened,
  onOpenPreReg,
  initialChildId,
  docRequests = [],
  onRequestDocument,
  termGradebook,
  activeTerm = 't1',
  onChangeTerm,
  primaryEvals = {},
  tamazightEnabled = false,
  parentNotifications = [],
}) => {
  const t = TRANSLATIONS[lang].parent;
  const teacherT = TRANSLATIONS[lang].teacher;
  const stT = TRANSLATIONS[lang].admin.students;

  // Showcase multi-school parent account across Kindergarten & Primary (1AP–5AP)
  const demoChildren = useMemo(() => {
    const baseIds = ['st-1', 'st-101', 'st-201', 'st-301', 'st-302', 'st-401', 'st-501', 'st-3'];
    const preferredOrder = initialChildId
      ? [initialChildId, ...baseIds].filter(
          (id, idx, arr) => arr.indexOf(id) === idx
        )
      : baseIds;
    const picked = preferredOrder
      .map((id) => students.find((s) => s.id === id))
      .filter((s): s is Student => Boolean(s));
    return picked.length >= 2 ? picked : students.slice(0, 6);
  }, [students, initialChildId]);

  const [selectedChildId, setSelectedChildId] = useState<string>(
    initialChildId && students.some((s) => s.id === initialChildId)
      ? initialChildId
      : demoChildren[0]?.id ?? 'st-1'
  );
  const [mobileTab, setMobileTab] = useState<ParentTab>('feed');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [docNote, setDocNote] = useState('');
  const [viewingDocRequest, setViewingDocRequest] = useState<DocumentRequest | null>(null);
  const [localTerm, setLocalTerm] = useState<TermKey>(activeTerm);
  const currentTerm: TermKey = onChangeTerm ? activeTerm : localTerm;
  const setTerm = (term: TermKey) => {
    if (onChangeTerm) onChangeTerm(term);
    else setLocalTerm(term);
  };
  const [receiptTarget, setReceiptTarget] = useState<{
    invoiceNumber?: string;
    monthLabel?: string;
    amount?: number;
    paidDate?: string;
    paidOnline?: boolean;
    transactionRef?: string;
  } | null>(null);
  const [showPayModal, setShowPayModal] = useState(false);
  const [showAbsenceModal, setShowAbsenceModal] = useState(false);
  const [showReportCard, setShowReportCard] = useState(false);
  const [showPrimaryReport, setShowPrimaryReport] = useState(false);
  const [absenceDate, setAbsenceDate] = useState(TODAY_ISO);
  const [absenceReason, setAbsenceReason] = useState('');
  const [bannerFailed, setBannerFailed] = useState(false);
  const [galleryFailed, setGalleryFailed] = useState(false);
  const [previewAttachment, setPreviewAttachment] = useState<HomeworkAttachment | null>(null);

  const child = students.find((s) => s.id === selectedChildId) ?? demoChildren[0] ?? students[0];
  const childClass = child ? classes.find((c) => c.id === child.classId) : undefined;
  const childSchool = child ? schools.find((s) => s.id === child.schoolId) ?? schools[0] : schools[0];
  const report = child ? reports[child.id] : undefined;

  const relevantAnnouncements = useMemo(() => {
    if (!child) return announcements;
    return announcements.filter(
      (a) =>
        a.schoolId === child.schoolId &&
        (a.targetGroupId === 'all' || a.targetGroupId === child.classId)
    );
  }, [announcements, child]);

  const history = child ? invoiceHistory[child.id] ?? [] : [];

  if (!child || !childSchool) return null;

  const childName = lang === 'ar' ? child.fullNameAr : child.fullNameFr;
  const parentName = lang === 'ar' ? child.parentNameAr : child.parentNameFr;
  const className = childClass ? (lang === 'ar' ? childClass.nameAr : childClass.nameFr) : '';
  const teacherName = childClass ? (lang === 'ar' ? childClass.teacherAr : childClass.teacherFr) : '';
  const schoolName = lang === 'ar' ? childSchool.nameAr : childSchool.nameFr;
  const schoolShort = lang === 'ar' ? childSchool.shortNameAr : childSchool.shortNameFr;
  const isPaid = child.paymentStatus === 'paid';
  const studentMatricule = `${childSchool.code}-26-${child.id.replace(/\D/g, '').padStart(3, '0')}`;
  const childAssignment = transportAssignments.find((a) => a.studentId === child.id && a.routeId);
  const childBusRoute = childAssignment?.routeId
    ? busRoutes.find((r) => r.id === childAssignment.routeId)
    : undefined;
  const childPickups: PickupPerson[] = pickupPersons[child.id] ?? [
    {
      id: `default-p-${child.id}`,
      nameAr: child.parentNameAr,
      nameFr: child.parentNameFr,
      relationAr: 'ولي الأمر',
      relationFr: 'Parent',
      phone: child.parentPhone,
      nationalIdLast4: '4821',
    },
  ];
  const childAbsences = absenceRequests.filter((r) => r.studentId === child.id);
  const childHomework = homework.filter(
    (h) => h.schoolId === child.schoolId && h.classId === child.classId
  );
  const childGrades = gradesByStudent[child.id] ?? DEFAULT_GRADES_TEMPLATE;
  const childSubjects = curriculumSubjects
    .filter((s) => s.classId === child.classId)
    .sort((a, b) => a.order - b.order);
  const childExemptions = exemptions.filter((e) => e.studentId === child.id);
  const activeBook = termGradebook?.[currentTerm] ?? gradebook;
  const childReportCard = computeReportCard(
    childSubjects,
    activeBook[child.id],
    childExemptions
  );
  const t1Card = computeReportCard(
    childSubjects,
    termGradebook?.t1?.[child.id] ?? gradebook[child.id],
    childExemptions
  );
  const t2Card = computeReportCard(
    childSubjects,
    termGradebook?.t2?.[child.id],
    childExemptions
  );
  const t3Card = computeReportCard(
    childSubjects,
    termGradebook?.t3?.[child.id],
    childExemptions
  );
  const childAnnualSummary = computeAnnualSummary(t1Card, t2Card, t3Card);
  const childDocRequests = docRequests
    .filter((r) => r.requesterRole === 'parent' && r.studentId === child.id)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const readyDocsCount = childDocRequests.filter((r) => r.status === 'fulfilled').length;
  const childPublishedMeta = publishedClasses[child.classId];
  const isGeneralTermPublished = Boolean(
    publishedStudentReports?.[currentTerm]?.[child.id]
  );
  const childPortfolio = portfolioItems.filter((p) => p.studentId === child.id);
  const visiblePortfolio = childPortfolio.length > 0 ? childPortfolio : portfolioItems.slice(0, 3);
  const canQrPickup = hasFeature(childSchool.plan, 'qrPickup');
  const canGrades = hasFeature(childSchool.plan, 'grades');
  const canPortfolioPdf = hasFeature(childSchool.plan, 'portfolioPdf');

  const getActivityLabel = (id: string) => {
    const found = ACTIVITY_OPTIONS.find((a) => a.id === id);
    return found ? (lang === 'ar' ? found.ar : found.fr) : id;
  };

  const handleOpenReceipt = (override?: {
    invoiceNumber?: string;
    monthLabel?: string;
    amount?: number;
    paidDate?: string;
    paidOnline?: boolean;
    transactionRef?: string;
  }) => {
    setReceiptTarget({
      paidOnline: child.paidOnline,
      transactionRef: child.paymentRef,
      ...override,
    });
    onReceiptOpened();
  };

  const handleEPaySuccess = (result: EPaymentResult) => {
    onPayInvoice(child.id, result.methodAr, result.methodFr, result.transactionRef);
  };

  const categoryIcon = (cat: Announcement['category']) => {
    switch (cat) {
      case 'event':
        return <Calendar className="w-4 h-4 text-[#0D9488]" />;
      case 'meeting':
        return <Users className="w-4 h-4 text-[#1E3A8A]" />;
      case 'health':
        return <Stethoscope className="w-4 h-4 text-[#D97706]" />;
      default:
        return <Megaphone className="w-4 h-4 text-slate-600" />;
    }
  };

  const galleryPhotoUrl = report?.activityPhotoUrl ?? ACTIVITY_PHOTO_PRESETS[0].url;
  const galleryCaption = report?.activityPhotoUrl
    ? lang === 'ar'
      ? report.activityPhotoCaptionAr ?? ACTIVITY_PHOTO_PRESETS[0].captionAr
      : report.activityPhotoCaptionFr ?? ACTIVITY_PHOTO_PRESETS[0].captionFr
    : lang === 'ar'
    ? ACTIVITY_PHOTO_PRESETS[0].captionAr
    : ACTIVITY_PHOTO_PRESETS[0].captionFr;

  const parentNavItems: {
    id: ParentTab;
    label: string;
    shortLabel: string;
    icon: React.ReactNode;
    badge?: number;
  }[] = [
    {
      id: 'feed',
      label: tr(lang, 'اليوميات', 'Journal du jour', 'Daily Feed'),
      shortLabel: tr(lang, 'اليوميات', 'Journal', 'Feed'),
      icon: <BookOpen className="w-4.5 h-4.5 shrink-0" />,
    },
    {
      id: 'academics',
      label: tr(lang, 'النتائج والواجبات', 'Notes & Devoirs', 'Grades & HW'),
      shortLabel: tr(lang, 'النتائج', 'Notes', 'Grades'),
      icon: <Award className="w-4.5 h-4.5 shrink-0" />,
    },
    {
      id: 'billing',
      label: tr(lang, 'الاشتراك والدفع', 'Frais & E-Pay', 'Tuition & Pay'),
      shortLabel: tr(lang, 'الدفع', 'Paiement', 'Tuition'),
      icon: <CreditCard className="w-4.5 h-4.5 shrink-0" />,
      badge: !isPaid ? 1 : undefined,
    },
    {
      id: 'announcements',
      label: tr(lang, 'الإشعارات', 'Notifications', 'Notifications'),
      shortLabel: tr(lang, 'الإشعارات', 'Alertes', 'Alerts'),
      icon: <Megaphone className="w-4.5 h-4.5 shrink-0" />,
      badge: relevantAnnouncements.length > 0 ? relevantAnnouncements.length : undefined,
    },
    {
      id: 'documents',
      label: tr(lang, 'الوثائق والخدمات', 'Documents & Services', 'Docs & Services'),
      shortLabel: tr(lang, 'الوثائق', 'Docs', 'Docs'),
      icon: <FileCheck2 className="w-4.5 h-4.5 shrink-0" />,
      badge: readyDocsCount > 0 ? readyDocsCount : undefined,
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
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-blue-100 hover:text-white flex items-center justify-center shrink-0"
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
            className="w-9 h-9 rounded-lg bg-white/15 hover:bg-white/25 text-blue-100 hover:text-white flex items-center justify-center"
            title={lang === 'ar' ? 'توسيع القائمة' : 'Agrandir'}
          >
            <PanelLeftOpen className="w-4 h-4" />
          </button>
        )}

        {!collapsed ? (
          <div className="w-full rounded-xl bg-white/12 border border-white/15 p-2.5 flex items-center gap-2.5">
            <SchoolBadge school={childSchool} size="sm" />
            <div className="min-w-0">
              <p className="text-xs font-bold text-white truncate">{schoolShort}</p>
              <p className="text-[10px] text-teal-200/90 truncate">
                {lang === 'ar' ? 'فضاء ولي الأمر' : 'Espace Parent'}
              </p>
            </div>
          </div>
        ) : (
          <SchoolBadge school={childSchool} size="sm" />
        )}
      </div>

      <nav className="space-y-1.5 flex-1">
        {parentNavItems.map((item) => {
          const active = mobileTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              title={collapsed ? item.label : undefined}
              onClick={() => {
                setMobileTab(item.id);
                setMobileNavOpen(false);
              }}
              className={`group relative w-full flex items-center rounded-xl text-sm font-bold transition-all ${
                collapsed ? 'justify-center px-0 py-3' : 'justify-between gap-2.5 px-3.5 py-2.5'
              } ${
                active
                  ? 'bg-gradient-to-l from-[#0D9488] to-[#0F766E] text-white shadow-md shadow-teal-950/30 ring-1 ring-teal-300/35'
                  : 'text-blue-100/90 hover:bg-white/10 hover:text-teal-200'
              }`}
            >
              <span className={`flex items-center ${collapsed ? 'justify-center' : 'gap-2.5 truncate'}`}>
                {item.icon}
                {!collapsed && <span className="truncate">{item.label}</span>}
              </span>
              {!collapsed && item.badge !== undefined && (
                <span
                  className={`px-2 py-0.5 rounded-full text-[11px] font-extrabold tabular-nums ${
                    active ? 'bg-white/25 text-white' : 'bg-[#F59E0B] text-slate-950'
                  }`}
                >
                  {item.badge}
                </span>
              )}
              {collapsed && item.badge !== undefined && (
                <span className="absolute top-1.5 end-1.5 w-2.5 h-2.5 rounded-full bg-[#F59E0B] ring-2 ring-[#1C3275]" />
              )}
            </button>
          );
        })}
      </nav>

      {!collapsed && (
        <div className="mt-5 rounded-2xl bg-white/10 border border-white/15 p-3.5 flex items-center gap-2.5">
          <Avatar name={childName} src={child.avatarUrl} size="sm" tone="teal" />
          <div className="min-w-0">
            <p className="text-xs font-extrabold text-white truncate">{childName}</p>
            <p className="text-[10px] text-teal-200/90 truncate">{className}</p>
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
          <aside className="relative z-10 flex flex-col w-[280px] max-w-[85vw] h-full bg-gradient-to-b from-[#1E3A8A] via-[#1C3275] to-[#172554] text-white p-5 shadow-2xl overflow-y-auto border-e border-white/10">
            {renderSidebarContent(false, true)}
          </aside>
        </div>
      )}

      <div className="flex flex-col lg:flex-row gap-6 items-start">
        {/* Desktop Collapsible Parent Sidebar */}
        <aside
          className={`hidden lg:flex flex-col shrink-0 rounded-3xl bg-gradient-to-b from-[#1E3A8A] via-[#1C3275] to-[#172554] text-white border border-white/10 shadow-xl shadow-[#172554]/22 sticky top-20 transition-all duration-300 no-print ${
            sidebarCollapsed ? 'w-[78px] p-3.5' : 'w-[252px] p-5'
          }`}
        >
          {renderSidebarContent(sidebarCollapsed, false)}
        </aside>

        {/* Main Parent Workspace */}
        <div className="flex-1 min-w-0 w-full space-y-6 pb-24 lg:pb-6">
          {/* Welcoming Teal-Blue Gradient Banner + Multi-School Child Switcher */}
          <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#0D9488] via-[#0E7490] to-[#1E3A8A] p-5 sm:p-6 text-white shadow-lg shadow-[#1E3A8A]/18">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-14 -end-12 w-52 h-52 rounded-full bg-white/12 blur-2xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-16 -start-10 w-44 h-44 rounded-full bg-amber-300/15 blur-2xl"
            />

            <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div className="flex items-start sm:items-center gap-3 min-w-0">
                <button
                  type="button"
                  onClick={() => setMobileNavOpen(true)}
                  className="lg:hidden mt-1 sm:mt-0 w-10 h-10 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center shrink-0"
                  aria-label="Menu"
                >
                  <Menu className="w-5 h-5" />
                </button>
                <SchoolBadge
                  school={childSchool}
                  size="lg"
                  className="mt-0.5 sm:mt-0 ring-2 ring-white/35"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-teal-100 truncate">
                    {t.greeting}، {parentName} · {t.multiSchoolHint}
                  </p>
                  <h1 className="text-xl sm:text-2xl font-extrabold text-white truncate mt-0.5">
                    {schoolName}
                  </h1>
                </div>
              </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
            {demoChildren.map((c) => {
              const active = c.id === child.id;
              const label = lang === 'ar' ? c.fullNameAr : c.fullNameFr;
              const sch = schools.find((s) => s.id === c.schoolId);
              const schLabel = sch ? (lang === 'ar' ? sch.shortNameAr : sch.shortNameFr) : '';
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setSelectedChildId(c.id)}
                  className={`flex items-center gap-2.5 h-12 ps-2 pe-3.5 rounded-2xl border text-start whitespace-nowrap shrink-0 transition-all ${
                    active
                      ? 'keep-light bg-white text-slate-900 border-white shadow-md'
                      : 'bg-white/15 backdrop-blur-xs text-white border-white/25 hover:bg-white/25'
                  }`}
                >
                  <Avatar name={label} src={c.avatarUrl} size="sm" className="!w-8 !h-8 !text-[10px]" />
                  <div className="leading-tight">
                    <p className={`text-xs font-bold ${active ? 'text-slate-900' : 'text-white'}`}>
                      {label}
                    </p>
                    {schLabel && (
                      <p
                        className={`text-[10px] font-medium ${
                          active ? 'text-[#0F766E]' : 'text-teal-100'
                        }`}
                      >
                        {schLabel}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
            {onOpenPreReg && (
              <button
                type="button"
                onClick={() => onOpenPreReg(childSchool.id)}
                className="flex items-center gap-1.5 h-12 px-3.5 rounded-2xl bg-amber-400 hover:bg-amber-300 text-slate-950 text-xs font-extrabold whitespace-nowrap shrink-0 shadow-md transition-colors"
              >
                <UserPlus className="w-4 h-4 shrink-0" />
                <span>{tr(lang, '+ تسجيل طفل جديد', '+ Nouvel enfant', '+ Register Child')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Hero child card */}
      <section className="rounded-3xl card-surface overflow-hidden">
        <div className="relative h-36 sm:h-48 w-full bg-gradient-to-br from-[#1E3A8A] to-[#0D9488]">
          {!bannerFailed && (
            <img
              src={NURSERY_HERO_IMAGE}
              alt={schoolName}
              referrerPolicy="no-referrer"
              onError={() => setBannerFailed(true)}
              className="w-full h-full object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent" />
          <div className="absolute bottom-4 inset-x-5 sm:inset-x-6 flex items-end justify-between gap-4">
            <div className="flex items-end gap-3.5 min-w-0">
              <Avatar
                name={childName}
                src={child.avatarUrl}
                size="xl"
                tone="teal"
                className="ring-4 ring-white shadow-lg"
              />
              <div className="text-white pb-0.5 min-w-0">
                <div className="inline-flex items-center gap-1.5 rounded-full bg-white/20 backdrop-blur-xs px-2.5 py-0.5 text-[11px] font-bold text-white mb-1">
                  <span>{schoolShort}</span>
                  <span>·</span>
                  <span>{lang === 'ar' ? childSchool.wilayaAr : childSchool.wilayaFr}</span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold truncate">{childName}</h2>
                <p className="text-xs sm:text-sm text-white/90 truncate">
                  {className} · {t.educator}: {teacherName}
                </p>
              </div>
            </div>

            <div className="hidden sm:flex items-center gap-2 rounded-xl bg-white/95 backdrop-blur-sm px-3.5 py-2 text-xs font-bold text-slate-900 shadow-sm shrink-0">
              <CheckCircle2
                className={`w-4 h-4 ${
                  child.attendance === 'absent'
                    ? 'text-red-600'
                    : child.attendance === 'late'
                    ? 'text-[#D97706]'
                    : 'text-[#0D9488]'
                }`}
              />
              <span>{t.statusLabels[child.attendance]}</span>
              {child.attendance !== 'absent' && child.checkInTime !== '—' && (
                <span className="text-slate-500 tabular-nums">· {child.checkInTime}</span>
              )}
            </div>
          </div>
        </div>

        {/* Mobile attendance strip */}
        <div className="sm:hidden px-5 py-3 flex items-center justify-between text-xs font-bold border-t border-slate-100">
          <div className="flex items-center gap-2 text-slate-800">
            <CheckCircle2
              className={`w-4 h-4 ${
                child.attendance === 'absent'
                  ? 'text-red-600'
                  : child.attendance === 'late'
                  ? 'text-[#D97706]'
                  : 'text-[#0D9488]'
              }`}
            />
            <span>{t.statusLabels[child.attendance]}</span>
          </div>
          {child.attendance !== 'absent' && child.checkInTime !== '—' && (
            <span className="text-slate-500 tabular-nums">
              {t.arrivedAt} {child.checkInTime}
            </span>
          )}
        </div>
      </section>

      {/* Live Bus Transport Status Banner */}
      {childBusRoute && childAssignment && (
        <section
          className={`rounded-2xl border p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-slide-up ${
            childAssignment.status === 'arrived'
              ? 'bg-[#F0FDFA] border-[#0D9488]/30 text-[#0F766E]'
              : childAssignment.status === 'boarded'
              ? 'bg-amber-50/90 border-amber-300/80 text-amber-900'
              : 'card-surface text-slate-800'
          }`}
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 ${
                childAssignment.status === 'arrived'
                  ? 'bg-[#0D9488] text-white'
                  : childAssignment.status === 'boarded'
                  ? 'bg-[#F59E0B] text-slate-950'
                  : 'bg-[#1E3A8A]/10 text-[#1E3A8A]'
              }`}
            >
              <Bus className="w-5 h-5" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-extrabold flex flex-wrap items-center gap-2">
                <span>
                  {childAssignment.status === 'arrived'
                    ? lang === 'ar'
                      ? 'وصل بأمان إلى المؤسسة'
                      : 'Arrivé en toute sécurité'
                    : childAssignment.status === 'boarded'
                    ? lang === 'ar'
                      ? 'صعد إلى الحافلة المدرسية'
                      : 'À bord du bus scolaire'
                    : lang === 'ar'
                    ? 'في انتظار الحافلة'
                    : 'En attente du bus'}
                </span>
                <span className="tabular-nums opacity-75">· {childAssignment.updatedAt}</span>
              </p>
              <p className="text-xs opacity-85 truncate mt-0.5">
                {lang === 'ar' ? childBusRoute.nameAr : childBusRoute.nameFr} ·{' '}
                {lang === 'ar' ? childBusRoute.driverAr : childBusRoute.driverFr}
              </p>
            </div>
          </div>
          <a
            href={`tel:${childBusRoute.driverPhone}`}
            dir="ltr"
            className="inline-flex items-center justify-center gap-1.5 h-9 px-3.5 rounded-xl bg-white/80 hover:bg-white border border-current/15 text-xs font-bold tabular-nums shrink-0 transition-colors"
          >
            <Phone className="w-3.5 h-3.5" />
            <span>{childBusRoute.driverPhone}</span>
          </a>
        </section>
      )}

      {/* Main workspace grid controlled cleanly by the Parent Sidebar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left/Start: Interactive Daily Timeline + Activity Photo Gallery */}
        <div className={`lg:col-span-7 space-y-6 ${mobileTab === 'feed' ? 'block' : 'hidden'}`}>
          {/* Activity Photo Gallery Card */}
          {report?.sent && !galleryFailed && (
            <section className="rounded-3xl card-surface overflow-hidden group">
              <div className="relative h-52 sm:h-64 w-full bg-slate-100 overflow-hidden">
                <img
                  src={galleryPhotoUrl}
                  alt={galleryCaption}
                  referrerPolicy="no-referrer"
                  onError={() => setGalleryFailed(true)}
                  className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/70 via-transparent to-transparent" />
                <div className="absolute top-4 start-4 inline-flex items-center gap-1.5 rounded-full bg-white/90 backdrop-blur-sm px-3 py-1.5 text-xs font-bold text-[#1E3A8A] shadow-sm">
                  <Camera className="w-3.5 h-3.5 text-[#0D9488]" />
                  <span>{t.photoGalleryBadge}</span>
                </div>
                <div className="absolute bottom-4 inset-x-5 text-white">
                  <p className="text-[11px] font-semibold text-teal-200">{t.photoGalleryTitle}</p>
                  <p className="text-sm sm:text-base font-bold leading-snug mt-0.5">
                    {galleryCaption}
                  </p>
                </div>
              </div>
            </section>
          )}

          {/* Interactive Chronological Daily Timeline */}
          <section className="rounded-3xl card-surface p-5 sm:p-6 space-y-6">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
                  <Clock className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">{t.timelineTitle}</h3>
                  {report?.sent && (
                    <p className="text-xs text-slate-500 tabular-nums">
                      {t.sentAt} {report.sentAt} · {formatShortDate(report.date, lang)}
                    </p>
                  )}
                </div>
              </div>

              {report?.sent && (
                <div className="flex items-center gap-1.5 text-xs font-bold text-[#92400E] bg-[#F59E0B]/15 px-3 py-1.5 rounded-full shrink-0">
                  {report.mood === 'energetic' ? (
                    <Zap className="w-4 h-4 text-[#D97706]" />
                  ) : (
                    <Smile className="w-4 h-4 text-[#D97706]" />
                  )}
                  <span>{teacherT.moods[report.mood]}</span>
                </div>
              )}
            </div>

            {!report?.sent ? (
              <div className="py-10 text-center space-y-2">
                <BookOpen className="w-10 h-10 text-slate-300 mx-auto" />
                <p className="text-base font-bold text-slate-700">{t.reportNotSentTitle}</p>
                <p className="text-sm text-slate-500 max-w-sm mx-auto">{t.reportNotSentDesc}</p>
              </div>
            ) : (
              <>
                {/* Vertical Chronological Timeline */}
                <ol className="relative space-y-5 before:absolute before:top-4 before:bottom-4 before:start-5 before:w-0.5 before:bg-slate-200/90">
                  {/* 1. Arrival */}
                  <li className="relative flex items-start gap-4">
                    <span className="relative z-10 w-10 h-10 rounded-full bg-[#0D9488] text-white flex items-center justify-center shrink-0 ring-4 ring-white shadow-sm">
                      <CheckCircle2 className="w-5 h-5" />
                    </span>
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{t.timelineArrival}</p>
                        <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                          {child.checkInTime === '—' ? '08:15' : child.checkInTime}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">{t.statusLabels[child.attendance]}</p>
                    </div>
                  </li>

                  {/* 2. Breakfast */}
                  <li className="relative flex items-start gap-4">
                    <span className="relative z-10 w-10 h-10 rounded-full bg-[#F59E0B] text-white flex items-center justify-center shrink-0 ring-4 ring-white shadow-sm">
                      <Coffee className="w-5 h-5" />
                    </span>
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{t.timelineBreakfast}</p>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">09:00</span>
                      </div>
                      <p className="text-xs font-bold text-[#B45309] mt-0.5">
                        {teacherT.mealLevels[report.breakfast]}
                      </p>
                    </div>
                  </li>

                  {/* 3. Activities */}
                  <li className="relative flex items-start gap-4">
                    <span className="relative z-10 w-10 h-10 rounded-full bg-[#1E3A8A] text-white flex items-center justify-center shrink-0 ring-4 ring-white shadow-sm">
                      <Palette className="w-5 h-5" />
                    </span>
                    <div className="flex-1 pt-0.5 space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{t.timelineActivities}</p>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">10:30</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {report.activities.map((actId) => (
                          <span
                            key={actId}
                            className="px-2.5 py-1 rounded-lg bg-[#0D9488]/10 text-[#0F766E] text-xs font-bold"
                          >
                            {getActivityLabel(actId)}
                          </span>
                        ))}
                        {report.customActivity && (
                          <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-xs font-semibold">
                            {report.customActivity}
                          </span>
                        )}
                      </div>
                    </div>
                  </li>

                  {/* 4. Lunch */}
                  <li className="relative flex items-start gap-4">
                    <span className="relative z-10 w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center shrink-0 ring-4 ring-white shadow-sm">
                      <Utensils className="w-5 h-5" />
                    </span>
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{t.timelineLunch}</p>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">12:15</span>
                      </div>
                      <p className="text-xs font-bold text-[#0F766E] mt-0.5">
                        {teacherT.mealLevels[report.lunch]}
                      </p>
                    </div>
                  </li>

                  {/* 5. Nap */}
                  <li className="relative flex items-start gap-4">
                    <span className="relative z-10 w-10 h-10 rounded-full bg-indigo-900 text-white flex items-center justify-center shrink-0 ring-4 ring-white shadow-sm">
                      <Moon className="w-5 h-5" />
                    </span>
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{t.timelineNap}</p>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">13:00</span>
                      </div>
                      <p className="text-xs font-bold text-[#1E3A8A] mt-0.5">
                        {teacherT.napDurations[report.napDuration]}
                        {report.napDuration !== 'none' &&
                          ` · ${teacherT.napQuality[report.napQuality]}`}
                      </p>
                    </div>
                  </li>

                  {/* 6. Snack */}
                  <li className="relative flex items-start gap-4">
                    <span className="relative z-10 w-10 h-10 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 ring-4 ring-white shadow-sm">
                      <Cookie className="w-5 h-5" />
                    </span>
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-sm font-bold text-slate-900">{t.timelineSnack}</p>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">14:45</span>
                      </div>
                      <p className="text-xs font-bold text-[#B45309] mt-0.5">
                        {teacherT.mealLevels[report.snack]}
                      </p>
                    </div>
                  </li>

                  {/* 7. Personal Note */}
                  <li className="relative flex items-start gap-4">
                    <span className="relative z-10 w-10 h-10 rounded-full bg-[#0D9488] text-white flex items-center justify-center shrink-0 ring-4 ring-white shadow-sm">
                      <MessageCircleHeart className="w-5 h-5" />
                    </span>
                    <div className="flex-1 pt-0.5">
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <p className="text-sm font-bold text-slate-900">{t.timelineNote}</p>
                        <span className="text-xs font-semibold text-slate-400 tabular-nums">
                          {report.sentAt}
                        </span>
                      </div>
                      <div className="rounded-2xl bg-[#FFFBEB] border border-[#F59E0B]/30 p-3.5 text-sm text-slate-800 leading-relaxed">
                        <p>{lang === 'ar' ? report.noteAr : report.noteFr}</p>
                        <p className="text-xs font-semibold text-[#92400E] mt-2">— {teacherName}</p>
                      </div>
                    </div>
                  </li>
                </ol>

                {/* Acknowledge action */}
                <button
                  type="button"
                  onClick={() => onAcknowledgeReport(child.id)}
                  disabled={report.acknowledgedByParent}
                  className={`w-full h-12 rounded-2xl text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    report.acknowledgedByParent
                      ? 'bg-[#0D9488]/12 text-[#0F766E] cursor-default'
                      : 'bg-[#1E3A8A] text-white hover:bg-[#162B66] shadow-sm active:scale-[0.99]'
                  }`}
                >
                  <Heart
                    className={`w-4 h-4 ${
                      report.acknowledgedByParent ? 'fill-[#0D9488] text-[#0D9488]' : ''
                    }`}
                  />
                  <span>
                    {report.acknowledgedByParent ? t.acknowledgedDone : t.acknowledgeBtn}
                  </span>
                </button>
              </>
            )}
          </section>

          {/* Portfolio Memory Gallery with PDF Print Export */}
          <section className="rounded-3xl card-surface p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'ar' ? 'ملف الذكريات والإنجازات' : 'Portfolio & souvenirs'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'لحظات وأعمال طفلك الفنية المميزة'
                      : 'Moments marquants et activités artistiques'}
                  </p>
                </div>
              </div>
              {canPortfolioPdf ? (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554] transition-colors no-print"
                >
                  <FileDown className="w-3.5 h-3.5" />
                  <span>{lang === 'ar' ? 'تصدير PDF' : 'Export PDF'}</span>
                </button>
              ) : (
                <span className="px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  {lang === 'ar' ? SAAS_PLANS.enterprise.nameAr : SAAS_PLANS.enterprise.nameFr}
                </span>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {visiblePortfolio.map((item) => (
                <article
                  key={item.id}
                  className="rounded-2xl overflow-hidden border border-slate-200/80 bg-slate-50/70 flex flex-col"
                >
                  <div className="aspect-[4/3] bg-slate-200 overflow-hidden">
                    <img
                      src={item.imageUrl}
                      alt={lang === 'ar' ? item.titleAr : item.titleFr}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="p-3 space-y-1 flex-1">
                    <div className="flex items-center justify-between gap-1 text-[10px] font-bold">
                      <span className="text-[#0F766E]">
                        {lang === 'ar' ? item.categoryAr : item.categoryFr}
                      </span>
                      <span className="text-slate-400 tabular-nums">
                        {formatShortDate(item.date, lang)}
                      </span>
                    </div>
                    <h4 className="text-xs font-extrabold text-slate-900 line-clamp-1">
                      {lang === 'ar' ? item.titleAr : item.titleFr}
                    </h4>
                    <p className="text-[11px] text-slate-500 line-clamp-2 leading-relaxed">
                      {lang === 'ar' ? item.noteAr : item.noteFr}
                    </p>
                  </div>
                </article>
              ))}
            </div>
          </section>
        </div>

        {/* Right/End: Contextual panels driven by the active Parent Sidebar tab */}
        <div className={`${mobileTab === 'feed' ? 'lg:col-span-5' : 'lg:col-span-12'} space-y-6`}>
          {/* Digital Student Card */}
          <section
            className={`rounded-3xl bg-gradient-to-br from-[#1E3A8A] via-[#1E3A8A] to-[#0D9488] p-5 sm:p-6 text-white shadow-lg shadow-[#1E3A8A]/18 space-y-5 ${
              mobileTab === 'billing' ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <IdCard className="w-5 h-5 text-amber-300 shrink-0" />
                <span className="text-xs font-bold text-blue-100">{t.studentCardTitle}</span>
              </div>
              <BrandMark variant="icon" theme="dark" className="w-9 h-9" />
            </div>

            <div className="flex items-center gap-4">
              <Avatar
                name={childName}
                src={child.avatarUrl}
                size="lg"
                tone="teal"
                className="ring-3 ring-white/30"
              />
              <div className="min-w-0 flex-1">
                <h3 className="text-lg font-extrabold truncate">{childName}</h3>
                <p dir="ltr" className="text-xs font-mono text-teal-200 tabular-nums text-start mt-0.5">
                  {t.studentIdLabel}: {studentMatricule}
                </p>
              </div>
              <QRCodeMark seed={studentMatricule} size={58} darkColor="#1E3A8A" />
            </div>

            <div className="grid grid-cols-3 gap-3 pt-3 border-t border-white/15 text-xs">
              <div>
                <p className="text-blue-200/80">{t.branchLabel}</p>
                <p className="font-bold text-white mt-0.5 truncate">{schoolShort}</p>
              </div>
              <div>
                <p className="text-blue-200/80">{t.groupLabel}</p>
                <p className="font-bold text-white mt-0.5 truncate">{className}</p>
              </div>
              <div>
                <p className="text-blue-200/80">{t.educatorLabel}</p>
                <p className="font-bold text-white mt-0.5 truncate">{teacherName}</p>
              </div>
            </div>
          </section>

          {/* Subscription Invoice Card & Payment History */}
          <section
            className={`rounded-3xl card-surface p-5 sm:p-6 space-y-5 ${
              mobileTab === 'billing' ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
                  <Receipt className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">{t.invoiceTitle}</h3>
                  <p className="text-xs text-slate-500">{t.currentInvoice}</p>
                </div>
              </div>

              <span
                className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-bold shrink-0 ${
                  isPaid
                    ? 'bg-[#0D9488]/12 text-[#0F766E]'
                    : 'bg-red-500/10 text-red-700'
                }`}
              >
                {isPaid ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5" />
                )}
                <span>
                  {isPaid
                    ? child.paidOnline
                      ? tr(lang, 'مدفوع إلكترونياً', 'Payé en ligne', 'Paid Online')
                      : stT.paid
                    : t.statusDue}
                </span>
              </span>
            </div>

            <div className="rounded-2xl bg-slate-50 border border-[#E2E8F0] p-4 flex items-end justify-between gap-4">
              <div>
                <p className="text-xs text-slate-500">{t.amountDue}</p>
                <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                  {formatDZD(child.monthlyFee, lang)}
                </p>
              </div>
              <div className="text-end text-xs text-slate-500 space-y-0.5 tabular-nums">
                <p>{isPaid ? t.paidDate : t.dueDate}</p>
                <p className="font-bold text-slate-800">
                  {isPaid ? formatShortDate(child.lastPaymentDate, lang) : '05/12/2026'}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2.5">
              {!isPaid && (
                <button
                  type="button"
                  onClick={() => setShowPayModal(true)}
                  className="flex-1 h-11 px-4 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors flex items-center justify-center gap-2 whitespace-nowrap shadow-xs"
                >
                  <CreditCard className="w-4 h-4 shrink-0" />
                  <span>{t.payNow}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => handleOpenReceipt()}
                className={`${
                  isPaid ? 'w-full' : ''
                } h-11 px-4 rounded-xl border border-[#E2E8F0] bg-white text-slate-800 text-sm font-bold hover:border-[#0D9488] hover:text-[#0D9488] transition-colors flex items-center justify-center gap-2 whitespace-nowrap`}
              >
                <Printer className="w-4 h-4 shrink-0" />
                <span>{t.viewReceipt}</span>
              </button>
            </div>

            {history.length > 0 && (
              <div className="pt-3 border-t border-slate-100 space-y-2.5">
                <p className="text-xs font-bold text-slate-500">{t.paymentHistory}</p>
                <div className="divide-y divide-slate-100">
                  {history.map((inv) => (
                    <div
                      key={inv.id}
                      className="py-2.5 flex items-center justify-between text-xs gap-3"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-800 truncate">
                          {lang === 'ar' ? inv.monthLabelAr : inv.monthLabelFr}
                        </p>
                        <p className="text-slate-500 truncate">
                          {inv.invoiceNumber} · {lang === 'ar' ? inv.methodAr : inv.methodFr}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="font-extrabold text-[#0F766E] tabular-nums">
                          {formatDZD(inv.amount, lang)}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            handleOpenReceipt({
                              invoiceNumber: inv.invoiceNumber,
                              monthLabel: `${inv.monthLabelAr} / ${inv.monthLabelFr}`,
                              amount: inv.amount,
                              paidDate: inv.paidDate,
                            })
                          }
                          className="p-1.5 rounded-lg text-slate-400 hover:text-[#1E3A8A] hover:bg-slate-100 transition-colors"
                          aria-label={t.viewReceipt}
                        >
                          <Printer className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </section>

          {/* School Announcements */}
          <section
            className={`rounded-3xl card-surface p-5 sm:p-6 space-y-4 ${
              mobileTab === 'announcements' ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
                <Megaphone className="w-5 h-5" />
              </span>
              <h3 className="text-base font-bold text-slate-900">{t.announcementsTitle}</h3>
            </div>

            {relevantAnnouncements.length === 0 ? (
              <p className="text-sm text-slate-500 py-4 text-center">{t.noAnnouncements}</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {relevantAnnouncements.map((ann) => (
                  <article key={ann.id} className="py-4 first:pt-1 last:pb-0 space-y-1.5">
                    <div className="flex items-center gap-2 text-xs text-slate-500">
                      {categoryIcon(ann.category)}
                      <span className="font-semibold text-slate-700">
                        {TRANSLATIONS[lang].admin.announcements.categories[ann.category]}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{formatShortDate(ann.date, lang)}</span>
                    </div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {lang === 'ar' ? ann.titleAr : ann.titleFr}
                    </h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed">
                      {lang === 'ar' ? ann.bodyAr : ann.bodyFr}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          {/* Secure QR Pick-up Pass & Authorized Persons */}
          <section
            className={`rounded-3xl card-surface p-5 sm:p-6 space-y-4 ${
              mobileTab === 'feed' ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'ar' ? 'بطاقة الاستلام الآمنة (QR)' : 'Pass de sortie sécurisé (QR)'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'اعرض الرمز للمربية عند استلام الطفل'
                      : 'Présentez ce code à la sortie'}
                  </p>
                </div>
              </div>
              {!canQrPickup && (
                <span className="px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                  {lang === 'ar' ? SAAS_PLANS.pro.nameAr : SAAS_PLANS.pro.nameFr}
                </span>
              )}
            </div>

            {canQrPickup && (
              <>
                <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 flex items-center gap-4">
                  <div className="p-2 rounded-xl bg-white border border-slate-200 shrink-0">
                    <QRCodeMark
                      seed={`${childSchool.code}-PICKUP-${child.id}`}
                      size={64}
                      darkColor="#1E3A8A"
                    />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <p className="text-xs font-extrabold text-[#1E3A8A]">{childName}</p>
                    <p dir="ltr" className="text-[11px] font-mono text-slate-500 text-start">
                      {childSchool.code}-PICKUP-{child.id.toUpperCase()}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {lang === 'ar'
                        ? 'يُسمح بالتسليم فقط للمصرح لهم أدناه'
                        : 'Remise limitée aux personnes listées'}
                    </p>
                  </div>
                </div>

                <div className="space-y-2">
                  {childPickups.map((p) => (
                    <div
                      key={p.id}
                      className="flex items-center justify-between gap-2 text-xs py-1.5 px-3 rounded-xl bg-slate-50/70 border border-slate-100"
                    >
                      <div className="min-w-0">
                        <p className="font-bold text-slate-900 truncate">
                          {lang === 'ar' ? p.nameAr : p.nameFr}
                        </p>
                        <p className="text-[10px] text-slate-500">
                          {lang === 'ar' ? p.relationAr : p.relationFr} · •••• {p.nationalIdLast4}
                        </p>
                      </div>
                      <span dir="ltr" className="font-mono text-[11px] text-[#0F766E] tabular-nums shrink-0">
                        {p.phone}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Absence Request Card */}
          <section
            className={`rounded-3xl card-surface p-5 sm:p-6 space-y-4 ${
              mobileTab === 'feed' ? 'block' : 'hidden'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
                  <CalendarClock className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'ar' ? 'طلب استئذان غياب' : "Demande d'absence"}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'أبلغ الإدارة مسبقاً بغياب طفلك'
                      : "Informez la direction à l'avance"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAbsenceModal(true)}
                className="h-9 px-3.5 rounded-xl bg-[#F59E0B] text-slate-950 text-xs font-extrabold hover:bg-[#D97706] hover:text-white transition-colors shrink-0"
              >
                {lang === 'ar' ? 'إرسال طلب' : 'Signaler'}
              </button>
            </div>
            {childAbsences.length > 0 && (
              <div className="space-y-2">
                {childAbsences.map((req) => (
                  <div
                    key={req.id}
                    className="rounded-xl bg-slate-50 border border-slate-200/80 px-3 py-2 flex items-center justify-between gap-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="font-bold text-slate-800 truncate">
                        {lang === 'ar' ? req.reasonAr : req.reasonFr}
                      </p>
                      <p className="text-[10px] text-slate-500 tabular-nums">
                        {formatShortDate(req.date, lang)}
                      </p>
                    </div>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                        req.status === 'approved'
                          ? 'bg-[#0D9488]/12 text-[#0F766E]'
                          : 'bg-amber-100 text-amber-800'
                      }`}
                    >
                      {req.status === 'approved'
                        ? lang === 'ar'
                          ? 'مقبول'
                          : 'Approuvée'
                        : lang === 'ar'
                        ? 'قيد المراجعة'
                        : 'En attente'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Published Term Report Card & Rich Homework Attachments */}
          <section
            className={`rounded-3xl card-surface p-5 sm:p-6 space-y-5 ${
              mobileTab === 'academics' ? 'block' : 'hidden'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-9 h-9 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
                  <Award className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-slate-900">
                    {lang === 'ar' ? 'كشف النقاط الفصلي والواجبات' : 'Bulletin & devoirs'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {className} · {TERM_META[currentTerm][lang]}
                    {childPublishedMeta
                      ? ` · ${formatShortDate(childPublishedMeta.publishedAt, lang)}`
                      : ''}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
                  {(['t1', 't2', 't3'] as const).map((tk) => (
                    <button
                      key={tk}
                      type="button"
                      onClick={() => setTerm(tk)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all ${
                        currentTerm === tk
                          ? 'bg-[#1E3A8A] text-white shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {lang === 'ar' ? TERM_META[tk].shortAr : TERM_META[tk].shortFr}
                    </button>
                  ))}
                </div>
                {canGrades && !primaryEvals[child.id] && isGeneralTermPublished && (
                  <button
                    type="button"
                    onClick={() => setShowReportCard(true)}
                    className="h-9 px-3 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] inline-flex items-center gap-1.5 shrink-0"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'طباعة / PDF' : 'PDF'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Official Algerian Primary Results & Instant Academic Notifications */}
            {(() => {
              const pEval = primaryEvals[child.id];
              const childNotifs = parentNotifications.filter((n) => n.studentId === child.id);
              if (!pEval && childNotifs.length === 0) return null;
              const pOutcome = pEval
                ? computePrimaryAnnualOutcome(pEval.level, pEval, tamazightEnabled)
                : null;
              const pMeta = pEval ? PRIMARY_LEVEL_META[pEval.level] : null;
              const pDec = pOutcome ? DECISION_META[pOutcome.finalDecision] : null;
              const isPrimaryTermPublished = Boolean(pEval?.publishedTerms[currentTerm]);

              return (
                <div className="space-y-3">
                  {pEval && pOutcome && pMeta && pDec && !isPrimaryTermPublished && (
                    <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-5 text-center space-y-2">
                      <span className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                        <Clock className="w-5.5 h-5.5" />
                      </span>
                      <p className="text-sm font-extrabold text-amber-900">
                        {tr(
                          lang,
                          'قيد المراجعة من طرف الإدارة',
                          'En cours de révision par la direction',
                          'Under review by administration'
                        )}
                      </p>
                      <p className="text-xs text-amber-800/90 max-w-md mx-auto">
                        {tr(
                          lang,
                          `كشف نقاط ${TERM_META[currentTerm].ar} (${pMeta.labelAr}) لم يُنشر بعد من طرف الإدارة. سيظهر تلقائياً هنا مع إشعار فوري فور المصادقة عليه.`,
                          `Le bulletin ${TERM_META[currentTerm].shortFr} (${pMeta.labelFr}) n’a pas encore été publié par la direction.`,
                          `The ${TERM_META[currentTerm].en} report card (${pMeta.labelEn}) has not been published by the school admin yet.`
                        )}
                      </p>
                    </div>
                  )}
                  {pEval && pOutcome && pMeta && pDec && isPrimaryTermPublished && (
                    <div className="rounded-2xl bg-gradient-to-br from-blue-50/90 to-teal-50/80 border border-[#1E3A8A]/20 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <p className="text-xs font-extrabold text-[#1E3A8A]">
                            {tr(lang, pMeta.labelAr, pMeta.labelFr, pMeta.labelEn)}
                          </p>
                          <p className="text-[11px] text-slate-600">
                            {pMeta.baseSubjectCountText}
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowPrimaryReport(true)}
                          className="h-8 px-3 rounded-xl bg-[#1E3A8A] text-white text-[11px] font-bold hover:bg-[#172554] inline-flex items-center gap-1.5"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>{tr(lang, 'الكشف الابتدائي (A4)', 'Bulletin Primaire', 'Primary Card')}</span>
                        </button>
                      </div>

                      {pEval.level === '1ap' ? (
                        <div className="space-y-2 text-xs">
                          <div className="flex flex-wrap gap-1.5">
                            {Object.entries(pEval.masteryByTerm[currentTerm] ?? {}).map(([sid, g]) => (
                              <span
                                key={sid}
                                className={`px-2 py-0.5 rounded-lg border text-[11px] font-extrabold ${MASTERY_META[g].badgeClass}`}
                              >
                                {sid}: {g}
                              </span>
                            ))}
                          </div>
                          <p className="text-slate-700 font-semibold">
                            {tr(
                              lang,
                              `بدون معدل رقمي · الغيابات: ${pEval.absenceHoursByTerm[currentTerm] ?? 0} ساعة · ${pEval.generalRemarkByTerm[currentTerm] ?? ''}`,
                              `Sans moyenne · Absences : ${pEval.absenceHoursByTerm[currentTerm] ?? 0} h`,
                              `No numeric average · Absences: ${pEval.absenceHoursByTerm[currentTerm] ?? 0} hrs`
                            )}
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-3">
                          <div className="flex flex-wrap items-center justify-between gap-3">
                            <div className="flex flex-wrap items-center gap-2 text-xs font-bold text-slate-700 tabular-nums">
                              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                                T1: {(pOutcome.t1.average ?? 0).toFixed(2)}/10
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                                T2: {(pOutcome.t2.average ?? 0).toFixed(2)}/10
                              </span>
                              <span className="px-2.5 py-1 rounded-lg bg-white border border-slate-200">
                                T3: {(pOutcome.t3.average ?? 0).toFixed(2)}/10
                              </span>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-lg font-extrabold text-[#1E3A8A] tabular-nums">
                                {(pOutcome.postRemedialAverage ?? pOutcome.annualAverage ?? 0).toFixed(2)}/10
                              </span>
                              <span className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold ${pDec.badgeClass}`}>
                                {tr(lang, pDec.ar, pDec.fr, pDec.en)}
                              </span>
                            </div>
                          </div>

                          {/* Subject-by-subject breakdown matching official Algerian rules */}
                          <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
                            <table className="w-full text-[11px]">
                              <thead>
                                <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-extrabold">
                                  <th className="py-2 px-3 text-start">{tr(lang, 'المادة', 'Matière', 'Subject')}</th>
                                  <th className="py-2 px-2 text-center">{tr(lang, 'التقويم المستمر', 'CC', 'CA')}</th>
                                  <th className="py-2 px-2 text-center">{tr(lang, 'نقطة الاختبار', 'Examen', 'Exam')}</th>
                                  <th className="py-2 px-2.5 text-center bg-blue-50/70">{tr(lang, 'معدل المادة (/10)', 'Moy. (/10)', 'Avg (/10)')}</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-slate-100">
                                {getSubjectsForLevel(pEval.level, currentTerm, tamazightEnabled).map((subj) => {
                                  const isExempt = pEval.exemptSubjectIds.includes(subj.id);
                                  const bd = getPrimarySubjectBreakdown(pEval.level, currentTerm, pEval, subj.id);
                                  return (
                                    <tr key={subj.id}>
                                      <td className="py-1.5 px-3 font-bold text-slate-900">
                                        {lang === 'ar' ? subj.displayNameAr : lang === 'en' ? subj.nameEn : subj.nameFr}
                                      </td>
                                      {isExempt ? (
                                        <td colSpan={3} className="py-1.5 px-2 text-center text-amber-800 font-bold">
                                          {tr(lang, 'مُعفى', 'Dispensé', 'Exempt')}
                                        </td>
                                      ) : bd.mode === 'descriptive_only' ? (
                                        <td colSpan={3} className="py-1.5 px-2 text-center text-[#1E3A8A] font-semibold">
                                          {pEval.englishT1Remark || tr(lang, 'تقييم وصفي فقط', 'Descriptif uniquement', 'Descriptive only')}
                                        </td>
                                      ) : (
                                        <>
                                          <td className="py-1.5 px-2 text-center tabular-nums text-slate-700">
                                            {bd.mode === 'exam_only' || bd.caScore === null ? (
                                              <span className="text-slate-400 font-bold">—</span>
                                            ) : (
                                              bd.caScore.toFixed(2)
                                            )}
                                          </td>
                                          <td className="py-1.5 px-2 text-center tabular-nums text-slate-700">
                                            {bd.mode === 'ca_only' || bd.examScore === null ? (
                                              <span className="text-slate-400 font-bold">—</span>
                                            ) : (
                                              bd.examScore.toFixed(2)
                                            )}
                                          </td>
                                          <td className="py-1.5 px-2.5 text-center tabular-nums bg-blue-50/40 font-extrabold">
                                            <span className={(bd.subjectAverage ?? 0) >= 5 ? 'text-[#1E3A8A]' : 'text-red-600'}>
                                              {(bd.subjectAverage ?? 0).toFixed(2)}/10
                                            </span>
                                          </td>
                                        </>
                                      )}
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}

                      {pOutcome.remedialEligible && pOutcome.remedialSubjects.length > 0 && (
                        <div className="rounded-xl bg-amber-50 border border-amber-300 p-3 text-xs space-y-1">
                          <p className="font-extrabold text-amber-900">
                            {tr(
                              lang,
                              'مواد الامتحان الاستدراكي (المعدل < 5.00):',
                              'Matières de rattrapage (< 5.00) :',
                              'Remedial Exam Subjects (< 5.00):'
                            )}
                          </p>
                          <div className="flex flex-wrap gap-1.5">
                            {pOutcome.remedialSubjects.map((rs) => (
                              <span
                                key={rs.subjectId}
                                className="px-2 py-0.5 rounded-lg bg-white border border-amber-300 font-bold text-amber-900 tabular-nums"
                              >
                                {lang === 'ar' ? rs.nameAr : rs.nameFr}: {rs.oldAnnual.toFixed(2)}
                                {rs.remedialScore !== undefined && ` → ${rs.finalAnnual.toFixed(2)}`}
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {pEval.level === '5ap' && pEval.competency5ap && (
                        <div className="rounded-xl bg-teal-50 border border-teal-200 px-3 py-2 text-xs font-bold text-[#0F766E] flex items-center justify-between gap-2">
                          <span>
                            {tr(
                              lang,
                              'كشف تقييم المكتسبات نهاية السنة (5AP):',
                              'Évaluation des acquis (5AP) :',
                              'End-of-Year Competency (5AP):'
                            )}{' '}
                            {tr(lang, pEval.competency5ap.statusAr, pEval.competency5ap.statusFr, pEval.competency5ap.statusEn)}
                          </span>
                          <span className="tabular-nums">
                            {pEval.competency5ap.masteredCount}/{pEval.competency5ap.totalCount}
                          </span>
                        </div>
                      )}
                    </div>
                  )}

                  {childNotifs.length > 0 && (
                    <div className="space-y-1.5">
                      {childNotifs.slice(0, 3).map((n) => (
                        <div
                          key={n.id}
                          className="rounded-xl bg-emerald-50/70 border border-emerald-200 px-3.5 py-2.5 text-xs space-y-0.5"
                        >
                          <p className="font-extrabold text-emerald-900">
                            {tr(lang, n.titleAr, n.titleFr, n.titleEn)}
                          </p>
                          <p className="text-emerald-800">
                            {tr(lang, n.bodyAr, n.bodyFr, n.bodyEn)}
                          </p>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })()}

            {currentTerm === 't3' && !primaryEvals[child.id] && isGeneralTermPublished && childAnnualSummary.hasNumeric && (
              <div
                className={`rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  childAnnualSummary.promoted
                    ? 'bg-emerald-50 border-emerald-200'
                    : 'bg-amber-50 border-amber-200'
                }`}
              >
                <div className="space-y-1">
                  <p className="text-xs font-extrabold text-slate-900">
                    {lang === 'ar'
                      ? 'المعدل السنوي النهائي (الفصول الثلاثة)'
                      : 'Moyenne annuelle finale (T1 + T2 + T3)'}
                  </p>
                  <div className="flex flex-wrap items-center gap-2 text-[11px] font-bold text-slate-600 tabular-nums">
                    <span>T1: {childAnnualSummary.t1Avg.toFixed(2)}</span>
                    <span>·</span>
                    <span>T2: {childAnnualSummary.t2Avg.toFixed(2)}</span>
                    <span>·</span>
                    <span>T3: {childAnnualSummary.t3Avg.toFixed(2)}</span>
                  </div>
                </div>
                <div className="sm:text-end space-y-1">
                  <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums leading-none">
                    {childAnnualSummary.annualAverage.toFixed(2)}/20
                  </p>
                  <span
                    className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                      childAnnualSummary.promoted
                        ? 'bg-emerald-600 text-white'
                        : 'bg-amber-500 text-slate-950'
                    }`}
                  >
                    {childAnnualSummary.promoted
                      ? lang === 'ar'
                        ? 'ناجح ومنتقل'
                        : 'Admis(e)'
                      : lang === 'ar'
                      ? 'يحتاج دعم'
                      : 'Soutien recommandé'}
                  </span>
                </div>
              </div>
            )}

            {!canGrades ? (
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? `متاح ضمن ${SAAS_PLANS.enterprise.nameAr} لمتابعة الواجبات وطباعة الكشوف.`
                  : `Disponible dans le ${SAAS_PLANS.enterprise.nameFr}.`}
              </p>
            ) : (
              <>
                {/* Inline Published Term Report Card (ONLY shown if School Admin published it) */}
                {!primaryEvals[child.id] && (
                  isGeneralTermPublished && childReportCard.rows.length > 0 ? (
                    <div className="rounded-2xl border border-slate-200 overflow-hidden bg-white">
                      <div className="px-3.5 py-2.5 bg-[#1E3A8A]/[0.05] border-b border-slate-200 flex items-center justify-between gap-2 text-xs">
                        <span className="font-extrabold text-[#1E3A8A]">
                          {TERM_META[currentTerm][lang]} — 2026/2027
                        </span>
                        {childReportCard.hasNumeric ? (
                          <span className="font-extrabold text-[#0F766E] tabular-nums">
                            {lang === 'ar' ? 'المعدل: ' : 'Moy. : '}
                            {childReportCard.average.toFixed(2)}/20
                          </span>
                        ) : (
                          <span className="font-bold text-[#0F766E]">
                            {lang === 'ar' ? 'تقييم مهارات' : 'Qualitatif'}
                          </span>
                        )}
                      </div>
                      <div className="divide-y divide-slate-100">
                        {childReportCard.rows.map(({ subject, entry, exemption }) => (
                          <div
                            key={subject.id}
                            className={`px-3.5 py-2.5 flex items-start justify-between gap-2.5 text-xs ${
                              exemption ? 'bg-amber-50/50' : ''
                            }`}
                          >
                            <div className="min-w-0">
                              <p className="font-bold text-slate-900">
                                {lang === 'ar' ? subject.nameAr : subject.nameFr}
                                <span className="ms-1.5 text-[10px] font-semibold text-slate-400 tabular-nums">
                                  ({lang === 'ar' ? `م ${subject.coefficient}` : `C.${subject.coefficient}`})
                                </span>
                              </p>
                              <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                                {exemption
                                  ? lang === 'ar'
                                    ? exemption.reasonAr
                                    : exemption.reasonFr
                                  : (lang === 'ar' ? entry?.remarkAr : entry?.remarkFr) || '—'}
                              </p>
                            </div>
                            <div className="shrink-0 text-end">
                              {exemption ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-extrabold">
                                  <ShieldOff className="w-2.5 h-2.5" />
                                  <span>{lang === 'ar' ? 'مُعفى' : 'Dispensé'}</span>
                                </span>
                              ) : subject.evaluationMode === 'qualitative' ? (
                                entry?.qualitative ? (
                                  <span
                                    className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                      QUALITATIVE_META[entry.qualitative].badgeClass
                                    }`}
                                  >
                                    {QUALITATIVE_META[entry.qualitative][lang]}
                                  </span>
                                ) : (
                                  <span className="text-slate-400">—</span>
                                )
                              ) : typeof entry?.score === 'number' ? (
                                <span className="font-extrabold text-[#1E3A8A] tabular-nums">
                                  {entry.score.toFixed(1)}/
                                  {subject.evaluationMode === 'numeric10' ? 10 : 20}
                                </span>
                              ) : (
                                <span className="text-slate-400">—</span>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="rounded-2xl bg-amber-50/90 border border-amber-200 p-5 text-center space-y-2">
                      <span className="w-11 h-11 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
                        <Clock className="w-5.5 h-5.5" />
                      </span>
                      <p className="text-sm font-extrabold text-amber-900">
                        {tr(
                          lang,
                          'قيد المراجعة من طرف الإدارة',
                          'En cours de révision par la direction',
                          'Under review by administration'
                        )}
                      </p>
                      <p className="text-xs text-amber-800/90 max-w-md mx-auto">
                        {tr(
                          lang,
                          `كشف نقاط ${TERM_META[currentTerm].ar} لم يُنشر بعد من طرف الإدارة. سيتم عرضه تلقائياً هنا فور المصادقة عليه.`,
                          `Le bulletin ${TERM_META[currentTerm].shortFr} n’a pas encore été publié par la direction.`,
                          `The ${TERM_META[currentTerm].en} report card has not been published by the school admin yet.`
                        )}
                      </p>
                    </div>
                  )
                )}

                {/* Rich Homework Cards with Multi-Format Attachments */}
                <div className="space-y-2.5 pt-2 border-t border-slate-100">
                  <p className="text-xs font-extrabold text-slate-700">
                    {lang === 'ar' ? 'الواجبات المنزلية والمرفقات' : 'Devoirs & pièces jointes'}
                  </p>
                  {childHomework.length === 0 ? (
                    <p className="text-xs text-slate-500">
                      {lang === 'ar' ? 'لا توجد واجبات جديدة حالياً.' : 'Aucun devoir publié.'}
                    </p>
                  ) : (
                    childHomework.slice(0, 4).map((hw) => (
                      <div
                        key={hw.id}
                        className="rounded-2xl bg-slate-50 border border-slate-200/70 p-3.5 space-y-2"
                      >
                        <div className="flex items-center justify-between gap-2 text-[10px] font-bold">
                          <span className="text-[#1E3A8A]">
                            {lang === 'ar' ? hw.subjectAr : hw.subjectFr}
                          </span>
                          <span className="text-slate-400 tabular-nums">
                            {formatShortDate(hw.dueDate, lang)}
                          </span>
                        </div>
                        <p className="text-xs font-extrabold text-slate-900">
                          {lang === 'ar' ? hw.titleAr : hw.titleFr}
                        </p>
                        <p className="text-[11px] text-slate-600 leading-relaxed">
                          {lang === 'ar' ? hw.descriptionAr : hw.descriptionFr}
                        </p>
                        {hw.attachments && hw.attachments.length > 0 && (
                          <div className="pt-1">
                            <AttachmentChips
                              attachments={hw.attachments}
                              lang={lang}
                              onPreview={setPreviewAttachment}
                              compact
                            />
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </section>

          {/* Parent Administrative Document Requests Tab */}
          <section
            className={`space-y-5 ${mobileTab === 'documents' ? 'block' : 'hidden'}`}
          >
            <div className="rounded-3xl card-surface p-5 sm:p-6 space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3">
                  <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
                    <FileCheck2 className="w-5.5 h-5.5" />
                  </span>
                  <div>
                    <h3 className="text-lg font-extrabold text-slate-900">
                      {lang === 'ar' ? 'طلب شهادة مدرسية رسمية' : 'Demander un certificat de scolarité'}
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                      {lang === 'ar'
                        ? `اطلب شهادة مدرسية للتلميذ(ة) ${childName} وستصلك جاهزة للطباعة A4 بمجرد مصادقة الإدارة.`
                        : `Demandez un certificat pour ${childName} et téléchargez-le en PDF A4 dès validation.`}
                    </p>
                  </div>
                </div>
                <span className="px-3 py-1 rounded-xl bg-teal-50 border border-teal-200 text-[#0F766E] text-xs font-extrabold shrink-0">
                  {childName}
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <input
                  type="text"
                  value={docNote}
                  onChange={(e) => setDocNote(e.target.value)}
                  placeholder={
                    lang === 'ar'
                      ? 'ملاحظة اختيارية (مثال: لملف المنحة أو التأمين)...'
                      : 'Motif optionnel (allocation, assurance)...'
                  }
                  className="flex-1 h-11 px-4 rounded-xl border border-slate-200 bg-slate-50/60 text-sm text-slate-900 outline-none focus:border-[#0D9488]"
                />
                <button
                  type="button"
                  onClick={() => {
                    onRequestDocument?.({
                      docType: 'school_certificate',
                      studentId: child.id,
                      note: docNote.trim() || undefined,
                    });
                    setDocNote('');
                  }}
                  className="h-11 px-6 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-extrabold inline-flex items-center justify-center gap-2 whitespace-nowrap shadow-sm"
                >
                  <Send className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'طلب شهادة مدرسية' : 'Envoyer la demande'}</span>
                </button>
              </div>
            </div>

            <div className="rounded-3xl card-surface overflow-hidden">
              <div className="p-5 border-b border-slate-100 flex items-center justify-between">
                <h4 className="text-base font-extrabold text-slate-900">
                  {lang === 'ar' ? 'حالة طلباتي والوثائق المنجزة' : 'Suivi des demandes & certificats'}
                </h4>
                <span className="px-2.5 py-0.5 rounded-full bg-slate-100 text-slate-700 text-xs font-bold tabular-nums">
                  {childDocRequests.length}
                </span>
              </div>
              {childDocRequests.length === 0 ? (
                <div className="py-10 text-center text-sm text-slate-500">
                  {lang === 'ar'
                    ? 'لا توجد طلبات شهادات مدرسية لهذا التلميذ حالياً.'
                    : 'Aucune demande de certificat pour cet élève.'}
                </div>
              ) : (
                <div className="divide-y divide-slate-100">
                  {childDocRequests.map((req) => (
                    <div
                      key={req.id}
                      className="p-4 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                    >
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <p className="text-sm font-extrabold text-slate-900">
                            {lang === 'ar' ? 'شهادة مدرسية رسمية' : 'Certificat de scolarité'}
                          </p>
                          {req.status === 'pending' ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-bold">
                              <Clock className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'قيد الانتظار لدى الإدارة' : 'En attente'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                              <CheckCircle2 className="w-3 h-3" />
                              <span>{lang === 'ar' ? 'جاهزة للطباعة A4' : 'Prêt'}</span>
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
                          <span>{lang === 'ar' ? 'عرض وطباعة PDF' : 'Voir / PDF'}</span>
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </section>

          {/* Optional Online Pre-Registration Shortcut */}
          {onOpenPreReg && (
            <button
              type="button"
              onClick={() => onOpenPreReg(childSchool.id)}
              className={`w-full rounded-2xl card-surface hover:border-[#0D9488] p-4 flex items-center justify-between gap-3 text-start transition-colors no-print ${
                mobileTab === 'billing' ? 'flex' : 'hidden'
              }`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="w-9 h-9 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
                  <UserPlus className="w-4.5 h-4.5" />
                </span>
                <div className="min-w-0">
                  <p className="text-sm font-bold text-slate-900 truncate">
                    {lang === 'ar'
                      ? 'تسجيل طفل آخر عبر الإنترنت'
                      : 'Pré-inscrire un autre enfant'}
                  </p>
                  <p className="text-[11px] text-slate-500 truncate">{schoolName}</p>
                </div>
              </div>
            </button>
          )}
        </div>
      </div>

      {/* Official Scolify Brand About Footer Card */}
      <BrandAboutFooter lang={lang} />
        </div>
      </div>

      {/* Sticky Frosted-Glass Mobile Bottom Navigation Bar (5 thumb-friendly icons + badges) */}
      <nav
        aria-label={tr(lang, 'التنقل السريع للأولياء', 'Navigation rapide parent', 'Parent quick navigation')}
        className="lg:hidden fixed bottom-0 inset-x-0 z-50 h-[68px] pb-safe bg-white/90 dark:bg-slate-900/90 backdrop-blur-xl border-t border-slate-200/80 dark:border-slate-700/80 shadow-[0_-4px_24px_rgba(15,23,42,0.08)] grid grid-cols-5 no-print"
      >
        {parentNavItems.map((tab) => {
          const active = mobileTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setMobileTab(tab.id);
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className={`relative flex flex-col items-center justify-center gap-1 px-1 transition-all ${
                active
                  ? 'text-[#0D9488] dark:text-teal-300'
                  : 'text-slate-500 dark:text-slate-400 hover:text-slate-800'
              }`}
            >
              {active && (
                <span className="absolute top-0 inset-x-4 h-0.5 rounded-full bg-gradient-to-r from-[#0D9488] to-[#1E3A8A]" />
              )}
              <span
                className={`relative p-1.5 rounded-xl transition-colors ${
                  active ? 'bg-[#0D9488]/12 dark:bg-teal-500/20' : ''
                }`}
              >
                {tab.icon}
                {tab.badge !== undefined && tab.badge > 0 && (
                  <span
                    className={`absolute -top-0.5 -end-1 min-w-[16px] h-4 px-1 rounded-full text-[9px] font-extrabold flex items-center justify-center tabular-nums ring-2 ring-white dark:ring-slate-900 ${
                      tab.id === 'billing'
                        ? 'bg-red-500 text-white'
                        : 'bg-[#F59E0B] text-slate-950'
                    }`}
                  >
                    {tab.badge}
                  </span>
                )}
              </span>
              <span className="text-[10px] font-extrabold leading-none truncate max-w-[68px]">
                {tab.shortLabel}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Bilingual Printable Receipt Modal */}
      <ReceiptModal
        open={receiptTarget !== null}
        onClose={() => setReceiptTarget(null)}
        student={child}
        classGroup={childClass}
        school={childSchool}
        lang={lang}
        invoiceNumber={receiptTarget?.invoiceNumber}
        monthLabel={receiptTarget?.monthLabel}
        amountOverride={receiptTarget?.amount}
        paidDate={receiptTarget?.paidDate}
        paidOnline={receiptTarget?.paidOnline}
        transactionRef={receiptTarget?.transactionRef}
      />

      {/* Realistic Algerian SATIM-style E-Payment Gateway (Edahabia / CIB) */}
      <EPaymentGatewayModal
        open={showPayModal}
        onClose={() => setShowPayModal(false)}
        lang={lang}
        studentName={childName}
        schoolName={schoolName}
        description={t.currentInvoice}
        amount={child.monthlyFee}
        onSuccess={handleEPaySuccess}
        onPrintReceipt={(res) => {
          setShowPayModal(false);
          handleOpenReceipt({
            invoiceNumber: res.transactionRef,
            amount: res.amount,
            paidDate: TODAY_ISO,
            paidOnline: true,
            transactionRef: res.transactionRef,
          });
        }}
      />

      {/* Absence Request Modal */}
      {showAbsenceModal && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 no-print animate-fade-in"
          onClick={() => setShowAbsenceModal(false)}
        >
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (!absenceReason.trim()) return;
              onSubmitAbsence(child.id, childSchool.id, absenceDate || TODAY_ISO, absenceReason.trim());
              setAbsenceReason('');
              setShowAbsenceModal(false);
            }}
            className="w-full sm:max-w-md rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h3 className="text-lg font-extrabold text-slate-900">
                  {lang === 'ar' ? 'إرسال طلب استئذان غياب' : "Signaler une absence"}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">{childName}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowAbsenceModal(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'تاريخ الغياب' : "Date d'absence"}
              </span>
              <input
                type="date"
                required
                value={absenceDate}
                onChange={(e) => setAbsenceDate(e.target.value)}
                className="w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 tabular-nums outline-none focus:border-[#0D9488]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-xs font-semibold text-slate-700">
                {lang === 'ar' ? 'سبب الغياب *' : 'Motif *'}
              </span>
              <textarea
                rows={3}
                required
                value={absenceReason}
                onChange={(e) => setAbsenceReason(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'مثال: موعد طبي / ظرف عائلي'
                    : 'Ex : Rendez-vous médical'
                }
                className="w-full p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:border-[#0D9488]"
              />
            </label>
            <button
              type="submit"
              className="w-full h-11 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <Send className="w-4 h-4" />
              <span>{lang === 'ar' ? 'إرسال الطلب للإدارة' : 'Envoyer la demande'}</span>
            </button>
          </form>
        </div>
      )}

      {/* Printable Term Report Card Modal */}
      <ReportCardModal
        open={showReportCard}
        onClose={() => setShowReportCard(false)}
        student={child}
        school={childSchool}
        classGroup={childClass}
        grades={childGrades}
        reportCard={childReportCard.rows.length > 0 ? childReportCard : undefined}
        annualSummary={currentTerm === 't3' ? childAnnualSummary : undefined}
        termLabel={`${TERM_META[currentTerm][lang]} — 2026/2027`}
        lang={lang}
      />

      {/* Official Algerian Primary School Report Card (1AP–5AP) */}
      <PrimaryReportCardModal
        open={showPrimaryReport}
        onClose={() => setShowPrimaryReport(false)}
        student={child}
        school={childSchool}
        classGroup={childClass}
        record={primaryEvals[child.id] ?? null}
        term={currentTerm}
        tamazightEnabled={tamazightEnabled}
        lang={lang}
      />

      <FulfilledDocumentModal
        request={viewingDocRequest}
        school={childSchool}
        student={child}
        classGroup={childClass}
        lang={lang}
        onClose={() => setViewingDocRequest(null)}
      />

      {/* Interactive Homework File Preview Modal */}
      <AttachmentPreviewModal
        attachment={previewAttachment}
        onClose={() => setPreviewAttachment(null)}
        lang={lang}
      />
    </div>
  );
};
