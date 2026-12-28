import React, { useMemo, useState } from 'react';
import {
  Archive,
  Banknote,
  CalendarDays,
  Lock,
  Plus,
  ReceiptText,
  Trash2,
  TrendingDown,
  TrendingUp,
  Users,
} from 'lucide-react';
import type {
  ExpenseCategory,
  ExpenseRecord,
  Language,
  MonthlyFinancialSnapshot,
} from '../../types';
import { formatDZD, formatShortDate } from '../../i18n';
import { TODAY_ISO } from '../../data/initialData';
import {
  CURRENT_OPEN_MONTH,
  FINANCE_MONTH_OPTIONS,
} from '../../data/financialArchiveData';

interface ExpensesPanelProps {
  expenses: ExpenseRecord[];
  monthlyRevenue: number;
  totalNetPayroll: number;
  financialSnapshots?: MonthlyFinancialSnapshot[];
  lang: Language;
  onAddExpense: (exp: Omit<ExpenseRecord, 'id' | 'schoolId'>) => void;
  onDeleteExpense: (id: string) => void;
  onCloseFinancialMonth?: (monthKey: string) => void;
}

const CATEGORY_META: Record<
  ExpenseCategory,
  { ar: string; fr: string; color: string }
> = {
  salaries: { ar: 'رواتب الطاقم', fr: 'Salaires', color: '#1E3A8A' },
  rent: { ar: 'كراء المقر', fr: 'Loyer', color: '#0D9488' },
  utilities: { ar: 'كهرباء وماء وإنترنت', fr: 'Énergie & Internet', color: '#F59E0B' },
  supplies: { ar: 'مستلزمات ومطعم', fr: 'Fournitures & Cantine', color: '#6366F1' },
  other: { ar: 'مصاريف أخرى', fr: 'Autres', color: '#64748B' },
};

export const ExpensesPanel: React.FC<ExpensesPanelProps> = ({
  expenses,
  monthlyRevenue,
  totalNetPayroll,
  financialSnapshots = [],
  lang,
  onAddExpense,
  onDeleteExpense,
  onCloseFinancialMonth,
}) => {
  const [selectedMonth, setSelectedMonth] = useState<string>(CURRENT_OPEN_MONTH);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<ExpenseCategory>('supplies');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(TODAY_ISO);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>([
      ...FINANCE_MONTH_OPTIONS.map((m) => m.key),
      ...financialSnapshots.map((s) => s.monthKey),
      CURRENT_OPEN_MONTH,
    ]);
    return Array.from(keys)
      .sort()
      .map((key) => {
        const snap = financialSnapshots.find((s) => s.monthKey === key);
        const meta = FINANCE_MONTH_OPTIONS.find((m) => m.key === key);
        return {
          key,
          labelAr: snap
            ? `${snap.labelAr} — مؤرشَف`
            : meta?.labelAr ?? key,
          labelFr: snap
            ? `${snap.labelFr} — Archivé`
            : meta?.labelFr ?? key,
          locked: Boolean(snap),
        };
      });
  }, [financialSnapshots]);

  const activeSnapshot = useMemo(
    () => financialSnapshots.find((s) => s.monthKey === selectedMonth) ?? null,
    [financialSnapshots, selectedMonth]
  );

  const isLocked = Boolean(activeSnapshot);

  // Exclude manually duplicated 'salaries' expense items when summing live operating expenses
  // so Net Profit = Total Paid Tuition - (Total Operating Expenses + Total Net Payroll) strictly.
  const effectiveExpenses = useMemo(() => {
    if (activeSnapshot) return activeSnapshot.expensesBreakdown;
    return expenses.filter((e) => e.category !== 'salaries');
  }, [activeSnapshot, expenses]);

  const summary = useMemo(() => {
    const paidTuition = activeSnapshot ? activeSnapshot.paidTuition : monthlyRevenue;
    const totalExpenses = activeSnapshot
      ? activeSnapshot.totalExpenses
      : effectiveExpenses.reduce((sum, e) => sum + e.amount, 0);
    const payrollCost = activeSnapshot ? activeSnapshot.totalNetPayroll : totalNetPayroll;
    const netProfit = activeSnapshot
      ? activeSnapshot.netProfit
      : paidTuition - (totalExpenses + payrollCost);
    const margin = paidTuition > 0 ? ((netProfit / paidTuition) * 100).toFixed(1) : '0.0';
    const byCat = (Object.keys(CATEGORY_META) as ExpenseCategory[])
      .filter((c) => c !== 'salaries')
      .map((cat) => ({
        cat,
        total: effectiveExpenses
          .filter((e) => e.category === cat)
          .reduce((s, e) => s + e.amount, 0),
      }));
    return { paidTuition, totalExpenses, payrollCost, netProfit, margin, byCat };
  }, [activeSnapshot, monthlyRevenue, effectiveExpenses, totalNetPayroll]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (isLocked) return;
    const numericAmount = Number(amount);
    if (!title.trim() || !numericAmount || numericAmount <= 0) return;
    onAddExpense({
      category,
      titleAr: title.trim(),
      titleFr: title.trim(),
      amount: numericAmount,
      date: date || TODAY_ISO,
    });
    setTitle('');
    setAmount('');
  };

  const inputClass =
    'w-full h-10 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]';

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Month Selector & Archive Status Bar */}
      <section className="rounded-2xl card-surface p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2.5">
          <CalendarDays className="w-4 h-4 text-[#0D9488] shrink-0" />
          <label className="text-xs font-extrabold text-slate-700">
            {lang === 'ar' ? 'الفترة المالية:' : 'Période financière :'}
          </label>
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
              isLocked
                ? 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20'
                : 'bg-[#0D9488]/12 text-[#0F766E] border-[#0D9488]/25'
            }`}
          >
            {isLocked ? <Lock className="w-3 h-3" /> : <TrendingUp className="w-3 h-3" />}
            <span>
              {isLocked
                ? lang === 'ar'
                  ? `أرشيف مالي ثابت ومغلق (${activeSnapshot?.closedAt})`
                  : `Archive immuable (${activeSnapshot?.closedAt})`
                : lang === 'ar'
                ? 'الشهر الحالي مفتوح — حساب لحظي'
                : 'Mois ouvert — calcul en temps réel'}
            </span>
          </span>
        </div>

        {!isLocked && onCloseFinancialMonth && (
          <button
            type="button"
            onClick={() => onCloseFinancialMonth(selectedMonth)}
            className="inline-flex items-center justify-center gap-1.5 h-9 px-4 rounded-xl bg-[#F59E0B]/15 hover:bg-[#F59E0B] text-[#92400E] hover:text-slate-950 border border-[#F59E0B]/40 text-xs font-bold transition-colors whitespace-nowrap self-start lg:self-auto"
          >
            <Archive className="w-3.5 h-3.5 shrink-0" />
            <span>
              {lang === 'ar' ? 'إغلاق وأرشفة الشهر الحالي' : 'Clôturer & archiver le mois'}
            </span>
          </button>
        )}
      </section>

      {/* Immutable formula notice */}
      {isLocked && (
        <div className="rounded-xl bg-[#1E3A8A]/[0.06] border border-[#1E3A8A]/20 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#1E3A8A]">
          <Lock className="w-4 h-4 shrink-0" />
          <span>
            {lang === 'ar'
              ? 'هذه الأرقام محفوظة كلقطة تاريخية ثابتة (Snapshot) — تعديل الرواتب أو الرسوم اليوم لا يؤثر إطلاقاً على هذا الشهر المغلق.'
              : 'Ces chiffres sont figés en tant qu’archive historique — toute modification actuelle des salaires ou frais n’affecte jamais ce mois clôturé.'}
          </span>
        </div>
      )}

      {/* 4 Exact Financial KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'المداخيل المحصّلة' : 'Frais payés (Revenus)'}
            </p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-1">
              {formatDZD(summary.paidTuition, lang)}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Banknote className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'المصاريف التشغيلية' : 'Dépenses d’exploitation'}
            </p>
            <p className="text-xl sm:text-2xl font-extrabold text-red-600 tabular-nums mt-1">
              {formatDZD(summary.totalExpenses, lang)}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-red-500/10 text-red-600 flex items-center justify-center shrink-0">
            <TrendingDown className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'صافي كتلة الرواتب' : 'Masse salariale nette'}
            </p>
            <p className="text-xl sm:text-2xl font-extrabold text-[#B45309] tabular-nums mt-1">
              {formatDZD(summary.payrollCost, lang)}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#F59E0B]/15 text-[#B45309] flex items-center justify-center shrink-0">
            <Users className="w-5 h-5" />
          </span>
        </div>

        <div className="rounded-2xl card-surface p-5 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar'
                ? `صافي الربح (${summary.margin}%)`
                : `Bénéfice net (${summary.margin}%)`}
            </p>
            <p
              className={`text-xl sm:text-2xl font-extrabold tabular-nums mt-1 ${
                summary.netProfit >= 0 ? 'text-[#0D9488]' : 'text-red-600'
              }`}
            >
              {formatDZD(summary.netProfit, lang)}
            </p>
            <p className="text-[10px] text-slate-400 mt-0.5">
              {lang === 'ar'
                ? 'المداخيل − (المصاريف + الرواتب)'
                : 'Revenus − (Charges + Salaires)'}
            </p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
            <TrendingUp className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Add expense form (or locked archive breakdown) + Expense journal */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        <div className="rounded-2xl card-surface p-5 sm:p-6 space-y-4">
          {!isLocked ? (
            <form onSubmit={handleSubmit} className="space-y-4">
              <h2 className="text-base font-bold text-slate-900">
                {lang === 'ar' ? 'تسجيل مصروف جديد' : 'Enregistrer une dépense'}
              </h2>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'بيان المصروف *' : 'Libellé *'}
                </span>
                <input
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={lang === 'ar' ? 'مثال: فاتورة الكهرباء سونلغاز' : 'Ex : Facture Sonelgaz'}
                  className={inputClass}
                />
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الفئة' : 'Catégorie'}
                  </span>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
                    className={inputClass}
                  >
                    {(Object.keys(CATEGORY_META) as ExpenseCategory[])
                      .filter((c) => c !== 'salaries')
                      .map((cat) => (
                        <option key={cat} value={cat}>
                          {lang === 'ar' ? CATEGORY_META[cat].ar : CATEGORY_META[cat].fr}
                        </option>
                      ))}
                  </select>
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'المبلغ (دج) *' : 'Montant (DZD) *'}
                  </span>
                  <input
                    type="number"
                    dir="ltr"
                    required
                    min={100}
                    step={100}
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    placeholder="15000"
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'التاريخ' : 'Date'}
                </span>
                <input
                  type="date"
                  dir="ltr"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className={`${inputClass} tabular-nums`}
                />
              </label>
              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors flex items-center justify-center gap-2"
              >
                <Plus className="w-4 h-4" />
                <span>{lang === 'ar' ? 'إضافة المصروف' : 'Ajouter la dépense'}</span>
              </button>
            </form>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center gap-2 text-[#1E3A8A]">
                <Lock className="w-4 h-4" />
                <h2 className="text-base font-bold">
                  {lang === 'ar' ? 'سجل شهر مغلق (للقراءة فقط)' : 'Mois clôturé (lecture seule)'}
                </h2>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                {lang === 'ar'
                  ? 'لا يمكن إضافة أو حذف مصاريف في شهر مؤرشف ومغلق. اختر "ديسمبر 2026" للعودة إلى الشهر المفتوح.'
                  : 'Impossible de modifier les dépenses d’un mois archivé. Sélectionnez Décembre 2026 pour le mois en cours.'}
              </p>
            </div>
          )}

          {/* Breakdown bars */}
          <div className="pt-4 border-t border-slate-100 space-y-3">
            <p className="text-xs font-bold text-slate-600">
              {lang === 'ar' ? 'توزيع التكاليف (التشغيلية + الرواتب)' : 'Répartition des charges'}
            </p>
            {[
              ...summary.byCat,
              { cat: 'salaries' as ExpenseCategory, total: summary.payrollCost },
            ]
              .filter((row) => row.total > 0)
              .map((row) => {
                const denom = summary.totalExpenses + summary.payrollCost;
                const pct = denom > 0 ? Math.round((row.total / denom) * 100) : 0;
                const meta = CATEGORY_META[row.cat];
                return (
                  <div key={row.cat} className="space-y-1">
                    <div className="flex justify-between text-xs font-semibold">
                      <span className="text-slate-700">{lang === 'ar' ? meta.ar : meta.fr}</span>
                      <span className="tabular-nums text-slate-500">
                        {formatDZD(row.total, lang)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 rounded-full bg-slate-100 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{ width: `${pct}%`, backgroundColor: meta.color }}
                      />
                    </div>
                  </div>
                );
              })}
          </div>
        </div>

        {/* Expense list */}
        <section className="xl:col-span-2 rounded-2xl card-surface overflow-hidden">
          <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-2.5">
            <div className="flex items-center gap-2.5">
              <ReceiptText className="w-5 h-5 text-[#1E3A8A]" />
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'ar' ? 'سجل المصاريف التشغيلية' : 'Journal des dépenses'}
              </h3>
            </div>
            <span className="text-xs font-bold text-slate-500 tabular-nums">
              {effectiveExpenses.length} {lang === 'ar' ? 'بنود' : 'entrées'}
            </span>
          </div>
          {effectiveExpenses.length === 0 ? (
            <p className="py-12 px-6 text-center text-sm text-slate-500">
              {lang === 'ar' ? 'لم تُسجّل أي مصاريف تشغيلية.' : 'Aucune dépense enregistrée.'}
            </p>
          ) : (
            <div className="divide-y divide-slate-100">
              {effectiveExpenses.map((exp) => {
                const meta = CATEGORY_META[exp.category];
                return (
                  <div
                    key={exp.id}
                    className="px-5 sm:px-6 py-4 flex items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: meta.color }}
                        />
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {lang === 'ar' ? exp.titleAr : exp.titleFr}
                        </p>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                        {lang === 'ar' ? meta.ar : meta.fr} · {formatShortDate(exp.date, lang)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 shrink-0">
                      <span className="text-sm font-extrabold text-red-600 tabular-nums whitespace-nowrap">
                        − {formatDZD(exp.amount, lang)}
                      </span>
                      {!isLocked && (
                        <button
                          type="button"
                          onClick={() => onDeleteExpense(exp.id)}
                          className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                          aria-label="Delete"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
