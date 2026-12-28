import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Archive,
  ArrowLeft,
  ArrowRight,
  Banknote,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Crown,
  Edit3,
  GraduationCap,
  Lock,
  MapPin,
  PauseCircle,
  Plus,
  Search,
  ShieldCheck,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type {
  EducationalStageScope,
  Language,
  PlanType,
  School,
  SchoolStatus,
  Student,
  SuperAdminMonthlySnapshot,
} from '../../types';
import { ALGERIAN_WILAYAS, formatDZD, formatShortDate, TRANSLATIONS } from '../../i18n';
import { PLAN_ORDER, SAAS_PLANS } from '../../data/plans';
import { CURRENT_OPEN_MONTH, FINANCE_MONTH_OPTIONS } from '../../data/financialArchiveData';
import {
  getSchoolStageScope,
  getStageScopeMeta,
  STAGE_SCOPE_OPTIONS,
} from '../../data/educationLevels';
import { SchoolBadge } from '../SchoolBadge';

interface SuperAdminDashboardProps {
  schools: School[];
  students: Student[];
  superAdminSnapshots?: SuperAdminMonthlySnapshot[];
  lang: Language;
  onAddSchool: (school: Omit<School, 'id' | 'baselineOtherStudents' | 'baselineOtherGroups' | 'baselineOtherPresent' | 'baselineOtherRevenue' | 'revenueMultiplier'>) => void;
  onUpdateSchool?: (schoolId: string, patch: Partial<School>) => void;
  onApproveSchool: (schoolId: string) => void;
  onSuspendSchool: (schoolId: string) => void;
  onDeleteSchool: (schoolId: string) => void;
  onChangeSchoolPlan: (schoolId: string, plan: PlanType) => void;
  onOpenSchool: (schoolId: string) => void;
  onCloseSuperAdminMonth?: (monthKey: string) => void;
}

export const SuperAdminDashboard: React.FC<SuperAdminDashboardProps> = ({
  schools,
  students,
  superAdminSnapshots = [],
  lang,
  onAddSchool,
  onUpdateSchool,
  onApproveSchool,
  onSuspendSchool,
  onDeleteSchool,
  onChangeSchoolPlan,
  onOpenSchool,
  onCloseSuperAdminMonth,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(CURRENT_OPEN_MONTH);
  const t = TRANSLATIONS[lang].superadmin;
  const [search, setSearch] = useState('');
  const [planFilter, setPlanFilter] = useState<'all' | PlanType>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | SchoolStatus>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSchool, setEditingSchool] = useState<School | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<School | null>(null);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  // Add / Edit School form state
  const [nameAr, setNameAr] = useState('');
  const [nameFr, setNameFr] = useState('');
  const [wilayaCode, setWilayaCode] = useState('16');
  const [addressAr, setAddressAr] = useState('');
  const [directorAr, setDirectorAr] = useState('');
  const [phone, setPhone] = useState('+213 55');
  const [plan, setPlan] = useState<PlanType>('pro');
  const [status, setStatus] = useState<SchoolStatus>('active');
  const [educationalStage, setEducationalStage] = useState<EducationalStageScope>('both');

  const schoolStudentCount = (school: School) =>
    students.filter((s) => s.schoolId === school.id).length;

  const activeSnapshot = useMemo(
    () => superAdminSnapshots.find((s) => s.monthKey === selectedMonth) ?? null,
    [superAdminSnapshots, selectedMonth]
  );

  const monthOptions = useMemo(() => {
    const keys = new Set<string>([
      ...FINANCE_MONTH_OPTIONS.map((m) => m.key),
      ...superAdminSnapshots.map((s) => s.monthKey),
      CURRENT_OPEN_MONTH,
    ]);
    return Array.from(keys)
      .sort()
      .map((key) => {
        const snap = superAdminSnapshots.find((s) => s.monthKey === key);
        const meta = FINANCE_MONTH_OPTIONS.find((m) => m.key === key);
        return {
          key,
          labelAr: snap ? `${snap.labelAr} — مؤرشَف` : meta?.labelAr ?? key,
          labelFr: snap ? `${snap.labelFr} — Archivé` : meta?.labelFr ?? key,
          locked: Boolean(snap),
        };
      });
  }, [superAdminSnapshots]);

  const kpis = useMemo(() => {
    const totalSchools = activeSnapshot ? activeSnapshot.totalSchools : schools.length;
    const totalStudents = activeSnapshot
      ? activeSnapshot.totalStudents
      : schools.reduce((acc, sch) => acc + schoolStudentCount(sch), 0);
    const activeRevenue = activeSnapshot
      ? activeSnapshot.totalMRR
      : schools
          .filter((sch) => sch.status === 'active')
          .reduce((acc, sch) => acc + sch.monthlySaaSFee, 0);
    const pendingRenewals = schools.filter(
      (sch) =>
        sch.status === 'expired' ||
        sch.status === 'pending_approval' ||
        sch.status === 'suspended'
    ).length;
    const pendingApprovals = schools.filter(
      (sch) => sch.status === 'pending_approval' || Boolean(sch.pendingPlan)
    ).length;
    return { totalSchools, totalStudents, activeRevenue, pendingRenewals, pendingApprovals };
  }, [activeSnapshot, schools, students]);

  const chartData = useMemo(() => {
    if (activeSnapshot) {
      return activeSnapshot.schoolBreakdown.map((b) => ({
        name: lang === 'ar' ? b.nameAr : b.nameFr,
        wilaya: lang === 'ar' ? b.wilayaAr : b.wilayaFr,
        revenue: b.monthlySaaSFee,
        students: b.studentCount,
        status: b.status,
        accent:
          b.status === 'suspended'
            ? '#DC2626'
            : b.plan === 'enterprise'
            ? '#1E3A8A'
            : b.plan === 'pro'
            ? '#0D9488'
            : '#64748B',
      }));
    }
    return schools.map((sch) => ({
      name: lang === 'ar' ? sch.shortNameAr : sch.shortNameFr,
      wilaya: lang === 'ar' ? sch.wilayaAr : sch.wilayaFr,
      revenue: sch.monthlySaaSFee,
      students: schoolStudentCount(sch),
      status: sch.status,
      accent:
        sch.status === 'suspended'
          ? '#DC2626'
          : sch.status === 'pending_approval' || sch.status === 'expired'
          ? '#F59E0B'
          : sch.plan === 'enterprise'
          ? '#1E3A8A'
          : sch.plan === 'pro'
          ? '#0D9488'
          : '#64748B',
    }));
  }, [activeSnapshot, schools, students, lang]);

  const filteredSchools = useMemo(() => {
    const q = search.trim().toLowerCase();
    return schools.filter((sch) => {
      if (planFilter !== 'all' && sch.plan !== planFilter) return false;
      if (statusFilter !== 'all' && sch.status !== statusFilter) return false;
      if (!q) return true;
      return (
        sch.nameAr.toLowerCase().includes(q) ||
        sch.nameFr.toLowerCase().includes(q) ||
        sch.wilayaAr.toLowerCase().includes(q) ||
        sch.wilayaFr.toLowerCase().includes(q) ||
        sch.directorAr.toLowerCase().includes(q) ||
        sch.directorFr.toLowerCase().includes(q)
      );
    });
  }, [schools, search, planFilter, statusFilter]);

  const openCreateSchoolModal = () => {
    setEditingSchool(null);
    setNameAr('');
    setNameFr('');
    setWilayaCode('16');
    setAddressAr('');
    setDirectorAr('');
    setPhone('+213 55');
    setPlan('pro');
    setStatus('active');
    setEducationalStage('both');
    setModalOpen(true);
  };

  const openEditSchoolModal = (sch: School) => {
    const matchedWilaya =
      ALGERIAN_WILAYAS.find((w) => w.ar === sch.wilayaAr || w.fr === sch.wilayaFr) ??
      ALGERIAN_WILAYAS[0];
    setEditingSchool(sch);
    setNameAr(sch.nameAr);
    setNameFr(sch.nameFr);
    setWilayaCode(matchedWilaya.code);
    setAddressAr(sch.addressAr);
    setDirectorAr(sch.directorAr);
    setPhone(sch.phone);
    setPlan(sch.plan);
    setStatus(sch.status);
    setEducationalStage(getSchoolStageScope(sch));
    setModalOpen(true);
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim() && !nameFr.trim()) return;
    const wilaya = ALGERIAN_WILAYAS.find((w) => w.code === wilayaCode) ?? ALGERIAN_WILAYAS[0];
    const cleanAr = nameAr.trim() || nameFr.trim();
    const cleanFr = nameFr.trim() || nameAr.trim();
    const shortAr = cleanAr.split('—')[0].trim().slice(0, 18);
    const shortFr = cleanFr.split('—')[0].trim().slice(0, 18);

    if (editingSchool) {
      onUpdateSchool?.(editingSchool.id, {
        nameAr: cleanAr,
        nameFr: cleanFr,
        shortNameAr: shortAr,
        shortNameFr: shortFr,
        wilayaAr: wilaya.ar,
        wilayaFr: wilaya.fr,
        addressAr: addressAr.trim() || wilaya.ar,
        addressFr: addressAr.trim() || wilaya.fr,
        phone: phone.trim() || editingSchool.phone,
        directorAr: directorAr.trim() || editingSchool.directorAr,
        directorFr: directorAr.trim() || editingSchool.directorFr,
        plan,
        monthlySaaSFee: SAAS_PLANS[plan].priceDZD,
        educationalStage,
      });
      setEditingSchool(null);
      setModalOpen(false);
      return;
    }

    const words = cleanFr.replace(/[^A-Za-z\s]/g, '').trim().split(/\s+/).filter(Boolean);
    const code =
      words.length >= 2
        ? `${words[0][0]}${words[1][0]}`.toUpperCase()
        : (words[0]?.slice(0, 2) || 'SC').toUpperCase();

    const accents: School['accentColor'][] = ['navy', 'teal', 'amber', 'slate'];
    const accentColor = accents[schools.length % accents.length];

    onAddSchool({
      nameAr: cleanAr,
      nameFr: cleanFr,
      shortNameAr: shortAr,
      shortNameFr: shortFr,
      code,
      wilayaAr: wilaya.ar,
      wilayaFr: wilaya.fr,
      addressAr: addressAr.trim() || wilaya.ar,
      addressFr: addressAr.trim() || wilaya.fr,
      phone: phone.trim() || '021 00 00 00',
      directorAr: directorAr.trim() || 'أ. إدارة المؤسسة',
      directorFr: directorAr.trim() || 'Direction',
      plan,
      monthlySaaSFee: SAAS_PLANS[plan].priceDZD,
      status,
      renewalDate: status === 'active' ? '2027-01-27' : '2026-12-27',
      accentColor,
      educationalStage,
    });

    setNameAr('');
    setNameFr('');
    setAddressAr('');
    setDirectorAr('');
    setPhone('+213 55');
    setPlan('pro');
    setStatus('active');
    setEducationalStage('both');
    setModalOpen(false);
  };

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;
  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-[#E2E8F0] bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D9488] outline-none transition-colors';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 animate-fade-in">
      {/* Executive Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#1E3A8A] bg-[#1E3A8A]/8 px-3 py-1 rounded-full">
            <ShieldCheck className="w-4 h-4 text-[#0D9488]" />
            <span>{t.badge}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            {t.title}
          </h1>
          <p className="text-sm text-slate-600 max-w-2xl">{t.subtitle}</p>
        </div>

        <button
          type="button"
          onClick={openCreateSchoolModal}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors shadow-sm self-start md:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-4 h-4 shrink-0" />
          <span>{t.addSchoolBtn}</span>
        </button>
      </div>

      {/* Immutable Monthly MRR Archive Bar */}
      <div className="rounded-2xl card-surface px-4 py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <CalendarDays className="w-4 h-4 text-[#0D9488] shrink-0" />
          <span className="text-xs font-extrabold text-slate-700">
            {lang === 'ar' ? 'أرشيف إيرادات المنصة (MRR):' : 'Archive MRR plateforme :'}
          </span>
          <select
            value={selectedMonth}
            onChange={(e) => setSelectedMonth(e.target.value)}
            className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-900"
          >
            {monthOptions.map((m) => (
              <option key={m.key} value={m.key}>
                {lang === 'ar' ? m.labelAr : m.labelFr}
              </option>
            ))}
          </select>
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold border ${
              activeSnapshot
                ? 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20'
                : 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/25'
            }`}
          >
            {activeSnapshot ? <Lock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
            <span>
              {activeSnapshot
                ? lang === 'ar'
                  ? `لقطة تاريخية ثابتة (${activeSnapshot.closedAt})`
                  : `Snapshot immuable (${activeSnapshot.closedAt})`
                : lang === 'ar'
                ? 'الشهر الحالي (بيانات مباشرة)'
                : 'Mois en cours (en direct)'}
            </span>
          </span>
        </div>

        {!activeSnapshot && onCloseSuperAdminMonth && (
          <button
            type="button"
            onClick={() => onCloseSuperAdminMonth(selectedMonth)}
            className="inline-flex items-center gap-1.5 h-9 px-4 rounded-xl bg-[#F59E0B]/15 hover:bg-[#F59E0B] text-[#92400E] hover:text-slate-950 border border-[#F59E0B]/40 text-xs font-bold transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Archive className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'ar' ? 'إغلاق وأرشفة الشهر' : 'Clôturer le mois'}</span>
          </button>
        )}
      </div>

      {/* 4 Platform-Wide KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-600">{t.kpi.schools}</p>
            <span className="w-10 h-10 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
              <Building2 className="w-5 h-5" />
            </span>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-slate-900 tabular-nums">
              {kpis.totalSchools}
            </p>
            <p className="text-xs text-slate-500 mt-1">{t.kpi.schoolsMeta}</p>
          </div>
        </div>

        <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-600">{t.kpi.students}</p>
            <span className="w-10 h-10 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
              <Users className="w-5 h-5" />
            </span>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-[#0D9488] tabular-nums">
              {kpis.totalStudents}
            </p>
            <p className="text-xs text-slate-500 mt-1">{t.kpi.studentsMeta}</p>
          </div>
        </div>

        <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-600">
              {lang === 'ar' ? 'الإيرادات الشهرية المتكررة (MRR)' : 'Revenu Mensuel Récurrent (MRR)'}
            </p>
            <span className="w-10 h-10 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
              <Banknote className="w-5 h-5" />
            </span>
          </div>
          <div>
            <p className="text-2xl sm:text-3xl font-extrabold text-[#1E3A8A] tabular-nums">
              {formatDZD(kpis.activeRevenue, lang)}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {lang === 'ar'
                ? 'مجموع اشتراكات الباقات النشطة شهرياً'
                : 'Total mensuel des abonnements actifs'}
            </p>
          </div>
        </div>

        <div className="rounded-2xl card-surface card-surface-hover p-5 flex flex-col justify-between gap-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-slate-600">{t.kpi.renewals}</p>
            <span className="w-10 h-10 rounded-xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </span>
          </div>
          <div>
            <p className="text-3xl font-extrabold text-[#D97706] tabular-nums">
              {kpis.pendingRenewals}
            </p>
            <p className="text-xs text-slate-500 mt-1">
              {kpis.pendingApprovals > 0
                ? lang === 'ar'
                  ? `${kpis.pendingApprovals} طلب باقة بانتظار الموافقة`
                  : `${kpis.pendingApprovals} demande(s) en attente`
                : t.kpi.renewalsMeta}
            </p>
          </div>
        </div>
      </div>

      {/* SaaS Revenue Chart by School */}
      <section className="rounded-2xl card-surface p-5 sm:p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.chart.title}</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.chart.subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center gap-3.5 text-xs font-semibold text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-full bg-[#1E3A8A]" />
              {lang === 'ar' ? SAAS_PLANS.enterprise.nameAr : SAAS_PLANS.enterprise.nameFr}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-full bg-[#0D9488]" />
              {lang === 'ar' ? SAAS_PLANS.pro.nameAr : SAAS_PLANS.pro.nameFr}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-full bg-slate-500" />
              {lang === 'ar' ? SAAS_PLANS.starter.nameAr : SAAS_PLANS.starter.nameFr}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-2 rounded-full bg-[#F59E0B]" />
              {t.table.statuses.expired}
            </span>
          </div>
        </div>

        <div className="h-[240px] w-full" dir="ltr">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={chartData} margin={{ top: 8, right: 12, left: 0, bottom: 4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="name"
                axisLine={false}
                tickLine={false}
                tick={{ fill: '#475569', fontSize: 12, fontWeight: 600 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                width={52}
                tick={{ fill: '#64748B', fontSize: 11 }}
                tickFormatter={(v: number) => `${Math.round(v / 1000)}k`}
              />
              <Tooltip
                cursor={{ fill: '#F1F5F9' }}
                content={({ active, payload }) => {
                  if (!active || !payload || payload.length === 0) return null;
                  const row = payload[0].payload as (typeof chartData)[number];
                  return (
                    <div
                      dir={lang === 'ar' ? 'rtl' : 'ltr'}
                      className="rounded-xl bg-[#1E3A8A] px-3.5 py-2.5 text-white shadow-xl text-xs min-w-[175px]"
                    >
                      <p className="font-bold">{row.name}</p>
                      <p className="text-blue-200 text-[11px] mb-2">{row.wilaya}</p>
                      <div className="space-y-1 tabular-nums">
                        <div className="flex justify-between gap-4">
                          <span className="text-blue-100">{t.chart.revenueLabel}</span>
                          <span className="font-extrabold text-teal-300">
                            {formatDZD(row.revenue, lang)}
                          </span>
                        </div>
                        <div className="flex justify-between gap-4">
                          <span className="text-blue-100">{t.chart.studentsLabel}</span>
                          <span className="font-bold">{row.students}</span>
                        </div>
                      </div>
                    </div>
                  );
                }}
              />
              <Bar dataKey="revenue" radius={[10, 10, 0, 0]} maxBarSize={64}>
                {chartData.map((entry, idx) => (
                  <Cell key={`cell-${idx}`} fill={entry.accent} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Registered Schools Table */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.table.title}</h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.table.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:flex-none">
              <Search className="w-4 h-4 text-slate-400 absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={t.table.searchPlaceholder}
                className="w-full h-10 ps-9 pe-3 rounded-xl border border-[#E2E8F0] bg-slate-50/60 focus:bg-white text-sm text-slate-900 focus:border-[#0D9488] outline-none"
              />
            </div>

            <select
              aria-label={t.table.filterPlan}
              value={planFilter}
              onChange={(e) => setPlanFilter(e.target.value as 'all' | PlanType)}
              className="h-10 px-3 rounded-xl border border-[#E2E8F0] bg-white text-xs sm:text-sm font-semibold text-slate-700 outline-none focus:border-[#0D9488]"
            >
              <option value="all">{TRANSLATIONS[lang].all} — {t.table.filterPlan}</option>
              {PLAN_ORDER.map((planId) => (
                <option key={planId} value={planId}>
                  {lang === 'ar' ? SAAS_PLANS[planId].nameAr : SAAS_PLANS[planId].nameFr}
                </option>
              ))}
            </select>

            <div className="flex flex-wrap items-center gap-1 p-1 rounded-xl bg-slate-100 border border-[#E2E8F0]">
              {(['all', 'active', 'pending_approval', 'suspended', 'expired'] as const).map((st) => {
                const active = statusFilter === st;
                const label =
                  st === 'all'
                    ? TRANSLATIONS[lang].all
                    : st === 'pending_approval'
                    ? lang === 'ar'
                      ? 'بانتظار الموافقة'
                      : 'En attente'
                    : t.table.statuses[st];
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(st)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                      active
                        ? 'bg-[#1E3A8A] text-white shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {filteredSchools.length === 0 ? (
          <div className="py-12 px-6 text-center">
            <p className="text-base font-bold text-slate-800">{t.table.emptyTitle}</p>
            <p className="text-sm text-slate-500 mt-1">{t.table.emptySubtitle}</p>
            <button
              type="button"
              onClick={() => {
                setSearch('');
                setPlanFilter('all');
                setStatusFilter('all');
              }}
              className="mt-4 h-10 px-4 rounded-xl bg-slate-100 text-slate-800 text-sm font-semibold hover:bg-slate-200"
            >
              {t.table.resetFilters}
            </button>
          </div>
        ) : (
          <>
            {/* Desktop Table */}
            <div className="hidden lg:block overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 text-xs font-semibold">
                    <th className="py-3.5 px-6 text-start">{t.table.columns.school}</th>
                    <th className="py-3.5 px-4 text-start">{t.table.columns.wilaya}</th>
                    <th className="py-3.5 px-4 text-center">{t.table.columns.students}</th>
                    <th className="py-3.5 px-4 text-center">{t.table.columns.plan}</th>
                    <th className="py-3.5 px-4 text-end">{t.table.columns.fee}</th>
                    <th className="py-3.5 px-4 text-center">{t.table.columns.status}</th>
                    <th className="py-3.5 px-6 text-end">{t.table.columns.actions}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredSchools.map((sch) => {
                    const isActive = sch.status === 'active';
                    const isPending = sch.status === 'pending_approval' || Boolean(sch.pendingPlan);
                    const isSuspended = sch.status === 'suspended';
                    const studentsCount = schoolStudentCount(sch);
                    const statusBadgeCls = isActive
                      ? 'bg-[#0D9488]/12 text-[#0F766E]'
                      : isPending
                      ? 'bg-amber-500/20 text-amber-900'
                      : isSuspended
                      ? 'bg-red-500/12 text-red-700'
                      : 'bg-[#F59E0B]/18 text-[#92400E]';
                    return (
                      <tr
                        key={sch.id}
                        className={`transition-colors ${
                          isSuspended
                            ? 'bg-red-50/40 hover:bg-red-50/70'
                            : isPending
                            ? 'bg-amber-50/55 hover:bg-amber-50/85'
                            : isActive
                            ? 'hover:bg-slate-50/80'
                            : 'bg-[#FFFBEB]/45 hover:bg-[#FFFBEB]/75'
                        }`}
                      >
                        <td className="py-4 px-6">
                          <div className="flex items-center gap-3">
                            <SchoolBadge school={sch} size="md" />
                            <div className="min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <p className="font-bold text-slate-900 truncate">
                                  {lang === 'ar' ? sch.nameAr : sch.nameFr}
                                </p>
                                {(() => {
                                  const sm = getStageScopeMeta(getSchoolStageScope(sch));
                                  return (
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold whitespace-nowrap ${sm.badgeClass}`}>
                                      {lang === 'ar' ? sm.badgeAr : lang === 'en' ? sm.badgeEn : sm.badgeFr}
                                    </span>
                                  );
                                })()}
                              </div>
                              <p className="text-xs text-slate-500 truncate">
                                {lang === 'ar' ? sch.directorAr : sch.directorFr} ·{' '}
                                <span dir="ltr" className="tabular-nums">{sch.phone}</span>
                              </p>
                            </div>
                          </div>
                        </td>
                        <td className="py-4 px-4">
                          <span className="inline-flex items-center gap-1.5 text-slate-700 font-medium whitespace-nowrap">
                            <MapPin className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                            <span>{lang === 'ar' ? sch.wilayaAr : sch.wilayaFr}</span>
                          </span>
                        </td>
                        <td className="py-4 px-4 text-center font-extrabold text-slate-900 tabular-nums">
                          {studentsCount}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <div className="inline-flex flex-col items-center gap-1">
                            <select
                              aria-label={t.table.columns.plan}
                              value={sch.plan}
                              onChange={(e) => onChangeSchoolPlan(sch.id, e.target.value as PlanType)}
                              className={`h-8 px-2.5 rounded-lg text-xs font-bold border outline-none cursor-pointer transition-colors ${
                                sch.plan === 'enterprise'
                                  ? 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/25'
                                  : sch.plan === 'pro'
                                  ? 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/30'
                                  : 'bg-slate-100 text-slate-700 border-slate-200'
                              }`}
                            >
                              {PLAN_ORDER.map((planId) => (
                                <option key={planId} value={planId}>
                                  {lang === 'ar' ? SAAS_PLANS[planId].nameAr : SAAS_PLANS[planId].nameFr}
                                </option>
                              ))}
                            </select>
                            {sch.pendingPlan && (
                              <span className="text-[10px] font-bold text-amber-800 whitespace-nowrap">
                                {lang === 'ar'
                                  ? `طلب: ${SAAS_PLANS[sch.pendingPlan].nameAr}`
                                  : `Demande : ${SAAS_PLANS[sch.pendingPlan].nameFr}`}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-4 px-4 text-end font-extrabold text-[#1E3A8A] tabular-nums whitespace-nowrap">
                          {formatDZD(sch.monthlySaaSFee, lang)}
                        </td>
                        <td className="py-4 px-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap ${statusBadgeCls}`}
                          >
                            {isActive ? (
                              <CheckCircle2 className="w-3.5 h-3.5" />
                            ) : isPending ? (
                              <Clock className="w-3.5 h-3.5" />
                            ) : (
                              <AlertTriangle className="w-3.5 h-3.5" />
                            )}
                            <span>{t.table.statuses[sch.status]}</span>
                          </span>
                          <p className="text-[10px] text-slate-400 mt-0.5 tabular-nums">
                            {t.table.renewalPrefix}: {formatShortDate(sch.renewalDate, lang)}
                          </p>
                        </td>
                        <td className="py-4 px-6 text-end">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            {!isActive ? (
                              <button
                                type="button"
                                onClick={() => onApproveSchool(sch.id)}
                                className="h-8 px-2.5 rounded-lg text-xs font-bold bg-[#0D9488] text-white hover:bg-[#0F766E] transition-colors flex items-center gap-1 whitespace-nowrap shadow-2xs"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>
                                  {lang === 'ar' ? 'موافقة وتفعيل' : 'Approuver & Activer'}
                                </span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={() => onSuspendSchool(sch.id)}
                                className="h-8 px-2.5 rounded-lg text-xs font-bold border border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-500 hover:text-slate-950 transition-colors flex items-center gap-1 whitespace-nowrap"
                              >
                                <PauseCircle className="w-3.5 h-3.5" />
                                <span>
                                  {lang === 'ar' ? 'تعطيل الخدمات' : 'Suspendre'}
                                </span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => onOpenSchool(sch.id)}
                              className="h-8 px-2.5 rounded-lg bg-[#1E3A8A] text-white hover:bg-[#162B66] text-xs font-bold transition-colors flex items-center gap-1 whitespace-nowrap"
                            >
                              <span>{t.table.openSchool}</span>
                              <ArrowIcon className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => openEditSchoolModal(sch)}
                              title={lang === 'ar' ? 'تعديل المؤسسة والأطوار' : 'Modifier l’établissement'}
                              aria-label={lang === 'ar' ? 'تعديل المؤسسة' : 'Modifier'}
                              className="h-8 w-8 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-[#1E3A8A] transition-colors flex items-center justify-center shrink-0"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                setDeleteTarget(sch);
                                setDeleteConfirmText('');
                              }}
                              title={lang === 'ar' ? 'حذف المؤسسة نهائياً' : 'Supprimer définitivement'}
                              aria-label={lang === 'ar' ? 'حذف المؤسسة' : 'Supprimer'}
                              className="h-8 w-8 rounded-lg border border-red-200 text-red-600 hover:bg-red-600 hover:text-white transition-colors flex items-center justify-center shrink-0"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="lg:hidden divide-y divide-slate-100">
              {filteredSchools.map((sch) => {
                const isActive = sch.status === 'active';
                const isPending = sch.status === 'pending_approval' || Boolean(sch.pendingPlan);
                const isSuspended = sch.status === 'suspended';
                return (
                  <div
                    key={sch.id}
                    className={`p-4 space-y-3 ${
                      isSuspended
                        ? 'bg-red-50/40'
                        : isPending
                        ? 'bg-amber-50/50'
                        : !isActive
                        ? 'bg-[#FFFBEB]/40'
                        : 'bg-white'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <SchoolBadge school={sch} size="md" />
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-bold text-slate-900 truncate">
                              {lang === 'ar' ? sch.nameAr : sch.nameFr}
                            </p>
                            {(() => {
                              const sm = getStageScopeMeta(getSchoolStageScope(sch));
                              return (
                                <span className={`px-2 py-0.5 rounded-full text-[9px] font-extrabold whitespace-nowrap ${sm.badgeClass}`}>
                                  {lang === 'ar' ? sm.badgeAr : lang === 'en' ? sm.badgeEn : sm.badgeFr}
                                </span>
                              );
                            })()}
                          </div>
                          <p className="text-xs text-slate-500 truncate">
                            {lang === 'ar' ? sch.wilayaAr : sch.wilayaFr} · {schoolStudentCount(sch)}{' '}
                            {t.chart.studentsLabel}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold shrink-0 ${
                          isActive
                            ? 'bg-[#0D9488]/12 text-[#0F766E]'
                            : isSuspended
                            ? 'bg-red-500/12 text-red-700'
                            : 'bg-[#F59E0B]/20 text-[#92400E]'
                        }`}
                      >
                        {t.table.statuses[sch.status]}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-xs pt-0.5">
                      <div>
                        <select
                          aria-label={t.table.columns.plan}
                          value={sch.plan}
                          onChange={(e) => onChangeSchoolPlan(sch.id, e.target.value as PlanType)}
                          className="h-8 px-2.5 rounded-lg border border-[#E2E8F0] bg-white text-xs font-bold text-slate-700 outline-none"
                        >
                          {PLAN_ORDER.map((planId) => (
                            <option key={planId} value={planId}>
                              {lang === 'ar' ? SAAS_PLANS[planId].nameAr : SAAS_PLANS[planId].nameFr}
                            </option>
                          ))}
                        </select>
                        {sch.pendingPlan && (
                          <p className="text-[10px] font-bold text-amber-800 mt-1">
                            {lang === 'ar'
                              ? `طلب: ${SAAS_PLANS[sch.pendingPlan].nameAr}`
                              : `Demande : ${SAAS_PLANS[sch.pendingPlan].nameFr}`}
                          </p>
                        )}
                      </div>
                      <span className="font-extrabold text-[#1E3A8A] tabular-nums">
                        {formatDZD(sch.monthlySaaSFee, lang)}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 pt-1">
                      {!isActive ? (
                        <button
                          type="button"
                          onClick={() => onApproveSchool(sch.id)}
                          className="flex-1 h-9 rounded-xl bg-[#0D9488] text-white text-xs font-bold"
                        >
                          {lang === 'ar' ? 'موافقة وتفعيل' : 'Approuver'}
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => onSuspendSchool(sch.id)}
                          className="flex-1 h-9 rounded-xl border border-amber-300 bg-amber-50 text-xs font-bold text-amber-800"
                        >
                          {lang === 'ar' ? 'تعطيل الخدمات' : 'Suspendre'}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onOpenSchool(sch.id)}
                        className="flex-1 h-9 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold flex items-center justify-center gap-1"
                      >
                        <span>{t.table.openSchool}</span>
                        <ArrowIcon className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEditSchoolModal(sch)}
                        className="h-9 w-9 rounded-xl border border-slate-200 text-slate-600 flex items-center justify-center shrink-0"
                        aria-label={lang === 'ar' ? 'تعديل المؤسسة' : 'Modifier'}
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setDeleteTarget(sch);
                          setDeleteConfirmText('');
                        }}
                        className="h-9 w-9 rounded-xl border border-red-200 text-red-600 flex items-center justify-center shrink-0"
                        aria-label={lang === 'ar' ? 'حذف المؤسسة' : 'Supprimer'}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </section>

      {/* Add New School Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/50 backdrop-blur-xs p-0 sm:p-4 animate-fade-in"
          onClick={() => setModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full sm:max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 sticky top-0 bg-white z-10">
              <h3 className="text-lg font-bold text-slate-900">
                {editingSchool
                  ? lang === 'ar'
                    ? 'تعديل بيانات المؤسسة والأطوار التربوية'
                    : lang === 'en'
                    ? 'Edit Institution & Educational Stages'
                    : 'Modifier l’établissement & cycles'
                  : t.modal.title}
              </h3>
              <button
                type="button"
                onClick={() => {
                  setModalOpen(false);
                  setEditingSchool(null);
                }}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">{t.modal.nameAr} *</span>
                  <input
                    type="text"
                    dir="rtl"
                    required
                    value={nameAr}
                    onChange={(e) => setNameAr(e.target.value)}
                    placeholder="مثال: روضة المستقبل — سطيف"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">{t.modal.nameFr}</span>
                  <input
                    type="text"
                    dir="ltr"
                    value={nameFr}
                    onChange={(e) => setNameFr(e.target.value)}
                    placeholder="Ex: Crèche Al-Mostakbal"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">{t.modal.wilaya}</span>
                  <select
                    value={wilayaCode}
                    onChange={(e) => setWilayaCode(e.target.value)}
                    className={inputClass}
                  >
                    {ALGERIAN_WILAYAS.map((w) => (
                      <option key={w.code} value={w.code}>
                        {w.code} — {lang === 'ar' ? w.ar : w.fr}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">{t.modal.directorAr}</span>
                  <input
                    type="text"
                    value={directorAr}
                    onChange={(e) => setDirectorAr(e.target.value)}
                    placeholder="أ. محمد بن علي"
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">{t.modal.addressAr}</span>
                  <input
                    type="text"
                    value={addressAr}
                    onChange={(e) => setAddressAr(e.target.value)}
                    className={inputClass}
                  />
                </label>
                <label className="space-y-1.5">
                  <span className="text-xs font-semibold text-slate-700">{t.modal.phone}</span>
                  <input
                    type="tel"
                    dir="ltr"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>

              {/* Educational Stages Scope Selector (Required) */}
              <div className="space-y-2 pt-1">
                <div className="flex items-center gap-1.5">
                  <GraduationCap className="w-4 h-4 text-[#1E3A8A]" />
                  <span className="text-xs font-extrabold text-slate-800">
                    {lang === 'ar'
                      ? 'الأطوار التربوية المعتمدة *'
                      : lang === 'en'
                      ? 'Educational Stages Scope *'
                      : 'Cycles éducatifs autorisés *'}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {STAGE_SCOPE_OPTIONS.map((opt) => {
                    const selected = educationalStage === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setEducationalStage(opt.id)}
                        className={`p-3 rounded-xl border text-start flex items-start justify-between gap-2 transition-all ${
                          selected
                            ? 'border-[#1E3A8A] bg-blue-50/70 ring-1 ring-[#1E3A8A]'
                            : 'border-[#E2E8F0] hover:bg-slate-50'
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                                selected ? 'border-[#1E3A8A]' : 'border-slate-300'
                              }`}
                            >
                              {selected && (
                                <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A8A]" />
                              )}
                            </span>
                            <p className="text-xs font-extrabold text-slate-900">
                              {lang === 'ar' ? opt.titleAr : lang === 'en' ? opt.titleEn : opt.titleFr}
                            </p>
                          </div>
                          <p className="text-[11px] text-slate-600 ps-5 leading-snug">
                            {lang === 'ar' ? opt.descAr : lang === 'en' ? opt.descEn : opt.descFr}
                          </p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${opt.badgeClass}`}>
                          {opt.levelCount} {lang === 'ar' ? 'مستويات' : 'niv.'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-2">
                <span className="text-xs font-semibold text-slate-700">{t.modal.plan}</span>
                <div className="grid grid-cols-1 gap-2">
                  {PLAN_ORDER.map((planId) => {
                    const p = SAAS_PLANS[planId];
                    const selected = plan === planId;
                    return (
                      <button
                        key={planId}
                        type="button"
                        onClick={() => setPlan(planId)}
                        className={`p-3 rounded-xl border text-start flex items-center justify-between gap-2 transition-all ${
                          selected
                            ? 'border-[#0D9488] bg-[#F0FDFA] text-[#0F766E] ring-1 ring-[#0D9488]'
                            : 'border-[#E2E8F0] text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {planId === 'enterprise' && (
                            <Crown className="w-4 h-4 text-[#F59E0B] shrink-0" />
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-extrabold truncate">
                              {lang === 'ar' ? p.nameAr : p.nameFr}
                            </p>
                            <p className="text-[11px] opacity-80 truncate">
                              {lang === 'ar' ? p.limitLabelAr : p.limitLabelFr}
                            </p>
                          </div>
                        </div>
                        <span className="text-xs font-extrabold tabular-nums shrink-0">
                          {formatDZD(p.priceDZD, lang)}/{lang === 'ar' ? 'شهر' : 'mois'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-11 px-5 rounded-xl border border-[#E2E8F0] text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  {TRANSLATIONS[lang].cancel}
                </button>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E]"
                >
                  {TRANSLATIONS[lang].save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Strict Type-to-Confirm Delete School Modal */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setDeleteTarget(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl bg-white shadow-2xl border border-red-200 p-6 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-11 h-11 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                  <Trash2 className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-extrabold text-red-700">
                    {lang === 'ar' ? 'حذف المؤسسة نهائياً' : 'Suppression définitive'}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'لا يمكن التراجع عن هذا الإجراء'
                      : 'Cette action est irréversible'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="rounded-xl bg-red-50 border border-red-200 p-3.5 text-xs text-red-900 leading-relaxed space-y-1.5">
              <p>
                {lang === 'ar'
                  ? 'سيتم حذف المؤسسة وجميع تلاميذها وموظفيها وأفواجها بشكل نهائي من المنصة.'
                  : 'L’établissement ainsi que tous ses élèves, groupes et personnels seront supprimés définitivement.'}
              </p>
              <p className="font-bold">
                {lang === 'ar'
                  ? 'للتأكيد، اكتب اسم المؤسسة بالضبط:'
                  : 'Pour confirmer, tapez le nom exact :'}
              </p>
              <p className="font-extrabold text-red-700 bg-white border border-red-200 rounded-lg px-2.5 py-1.5 select-all">
                {lang === 'ar' ? deleteTarget.nameAr : deleteTarget.nameFr}
              </p>
            </div>

            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder={lang === 'ar' ? 'اكتب اسم المؤسسة هنا...' : 'Tapez le nom de l’école...'}
              className="w-full h-11 px-3.5 rounded-xl border border-red-300 bg-white text-sm text-slate-900 focus:border-red-600 outline-none"
            />

            <div className="flex items-center justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDeleteTarget(null)}
                className="h-10 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {TRANSLATIONS[lang].cancel}
              </button>
              <button
                type="button"
                disabled={
                  deleteConfirmText.trim() !==
                    (lang === 'ar' ? deleteTarget.nameAr : deleteTarget.nameFr).trim() &&
                  deleteConfirmText.trim() !== deleteTarget.nameAr.trim() &&
                  deleteConfirmText.trim() !== deleteTarget.nameFr.trim()
                }
                onClick={() => {
                  onDeleteSchool(deleteTarget.id);
                  setDeleteTarget(null);
                  setDeleteConfirmText('');
                }}
                className="h-10 px-5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs font-bold disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                {lang === 'ar' ? 'حذف المؤسسة نهائياً' : 'Supprimer définitivement'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
