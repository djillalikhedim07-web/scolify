import type {
  ExpenseRecord,
  Language,
  MonthlyFinancialSnapshot,
  MonthlyStaffPayrollSnapshot,
  School,
  StaffMember,
  Student,
  SuperAdminMonthlySnapshot,
} from '../types';

export const CURRENT_OPEN_MONTH = '2026-12';

export const FINANCE_MONTH_OPTIONS: {
  key: string;
  labelAr: string;
  labelFr: string;
  shortAr: string;
  shortFr: string;
}[] = [
  { key: '2026-09', labelAr: 'سبتمبر 2026', labelFr: 'Septembre 2026', shortAr: 'سبتمبر', shortFr: 'Sept' },
  { key: '2026-10', labelAr: 'أكتوبر 2026', labelFr: 'Octobre 2026', shortAr: 'أكتوبر', shortFr: 'Oct' },
  { key: '2026-11', labelAr: 'نوفمبر 2026', labelFr: 'Novembre 2026', shortAr: 'نوفمبر', shortFr: 'Nov' },
  { key: '2026-12', labelAr: 'ديسمبر 2026 (الشهر الحالي)', labelFr: 'Décembre 2026 (Mois en cours)', shortAr: 'ديسمبر', shortFr: 'Déc' },
];

export function getFinanceMonthLabel(monthKey: string, lang: Language): string {
  const found = FINANCE_MONTH_OPTIONS.find((m) => m.key === monthKey);
  if (found) return lang === 'ar' ? found.labelAr : found.labelFr;
  return monthKey;
}

/**
 * Generates immutable historical snapshots for past closed months (Sept, Oct, Nov 2026)
 * so editing today's salaries or fees never retroactively alters closed financial records.
 */
export function buildInitialFinancialSnapshots(
  schools: School[],
  students: Student[],
  staff: StaffMember[],
  expenses: ExpenseRecord[]
): MonthlyFinancialSnapshot[] {
  const pastMonths: {
    key: string;
    labelAr: string;
    labelFr: string;
    closedAt: string;
    tuitionFactor: number;
    expenseFactor: number;
    salaryOffset: number;
    historicalDeductionDays: number;
  }[] = [
    {
      key: '2026-09',
      labelAr: 'سبتمبر 2026',
      labelFr: 'Septembre 2026',
      closedAt: '2026-09-30',
      tuitionFactor: 0.92,
      expenseFactor: 0.88,
      salaryOffset: -2000,
      historicalDeductionDays: 0,
    },
    {
      key: '2026-10',
      labelAr: 'أكتوبر 2026',
      labelFr: 'Octobre 2026',
      closedAt: '2026-10-31',
      tuitionFactor: 0.96,
      expenseFactor: 0.95,
      salaryOffset: -1000,
      historicalDeductionDays: 1,
    },
    {
      key: '2026-11',
      labelAr: 'نوفمبر 2026',
      labelFr: 'Novembre 2026',
      closedAt: '2026-11-30',
      tuitionFactor: 1.0,
      expenseFactor: 1.02,
      salaryOffset: 0,
      historicalDeductionDays: 0,
    },
  ];

  const snapshots: MonthlyFinancialSnapshot[] = [];

  for (const school of schools) {
    const schoolStudents = students.filter((s) => s.schoolId === school.id);
    const schoolStaff = staff.filter((m) => m.schoolId === school.id);
    const schoolExpenses = expenses.filter(
      (e) => e.schoolId === school.id && e.category !== 'salaries'
    );

    const livePaidTuition = schoolStudents
      .filter((s) => s.paymentStatus === 'paid')
      .reduce((sum, s) => sum + s.monthlyFee, 0);

    const liveNonPayrollExpenses = schoolExpenses.reduce((sum, e) => sum + e.amount, 0);

    for (const pm of pastMonths) {
      const paidTuition = Math.round((livePaidTuition * pm.tuitionFactor) / 500) * 500;
      const totalExpenses = Math.round((liveNonPayrollExpenses * pm.expenseFactor) / 500) * 500;

      const staffPayroll: MonthlyStaffPayrollSnapshot[] = schoolStaff.map((member, idx) => {
        const historicalBase = Math.max(20000, member.monthlySalary + pm.salaryOffset);
        const dailyRate = Math.round(historicalBase / 22);
        const dedDays = pm.historicalDeductionDays > 0 && idx === 1 ? pm.historicalDeductionDays : 0;
        const deductionAmount = dedDays * dailyRate;
        const netSalary = Math.max(0, historicalBase - deductionAmount);
        return {
          staffId: member.id,
          employeeIdCode: member.employeeIdCode ?? `EMP-2026-${String(idx + 1).padStart(3, '0')}`,
          fullNameAr: member.fullNameAr,
          fullNameFr: member.fullNameFr,
          roleAr: member.roleAr,
          roleFr: member.roleFr,
          baseSalary: historicalBase,
          deductionDays: dedDays,
          deductionAmount,
          netSalary,
          salaryStatus: 'paid',
          paidDate: pm.closedAt,
        };
      });

      const totalNetPayroll = staffPayroll.reduce((s, row) => s + row.netSalary, 0);
      const netProfit = paidTuition - (totalExpenses + totalNetPayroll);

      snapshots.push({
        id: `fin-${school.id}-${pm.key}`,
        schoolId: school.id,
        monthKey: pm.key,
        labelAr: pm.labelAr,
        labelFr: pm.labelFr,
        closedAt: pm.closedAt,
        locked: true,
        paidTuition,
        totalExpenses,
        totalNetPayroll,
        netProfit,
        studentCount: schoolStudents.length,
        expensesBreakdown: schoolExpenses.map((e) => ({
          id: `${e.id}-${pm.key}`,
          category: e.category,
          titleAr: e.titleAr,
          titleFr: e.titleFr,
          amount: Math.round((e.amount * pm.expenseFactor) / 100) * 100,
          date: `${pm.key}-15`,
        })),
        staffPayroll,
      });
    }
  }

  return snapshots;
}

export function buildInitialSuperAdminSnapshots(
  schools: School[],
  students: Student[]
): SuperAdminMonthlySnapshot[] {
  const pastMonths = [
    { key: '2026-09', labelAr: 'سبتمبر 2026', labelFr: 'Septembre 2026', closedAt: '2026-09-30', feeFactor: 0.9 },
    { key: '2026-10', labelAr: 'أكتوبر 2026', labelFr: 'Octobre 2026', closedAt: '2026-10-31', feeFactor: 0.95 },
    { key: '2026-11', labelAr: 'نوفمبر 2026', labelFr: 'Novembre 2026', closedAt: '2026-11-30', feeFactor: 1.0 },
  ];

  return pastMonths.map((pm) => {
    const breakdown = schools.map((sch) => {
      const stuCount = students.filter((s) => s.schoolId === sch.id).length;
      const isPaidInPast = sch.status === 'active' || pm.key === '2026-11';
      const frozenFee = isPaidInPast ? Math.round((sch.monthlySaaSFee * pm.feeFactor) / 100) * 100 : 0;
      return {
        schoolId: sch.id,
        nameAr: sch.shortNameAr,
        nameFr: sch.shortNameFr,
        wilayaAr: sch.wilayaAr,
        wilayaFr: sch.wilayaFr,
        plan: sch.plan,
        status: sch.status,
        monthlySaaSFee: frozenFee,
        studentCount: stuCount,
      };
    });

    const totalMRR = breakdown.reduce((sum, b) => sum + b.monthlySaaSFee, 0);
    const totalStudents = breakdown.reduce((sum, b) => sum + b.studentCount, 0);

    return {
      id: `sa-${pm.key}`,
      monthKey: pm.key,
      labelAr: pm.labelAr,
      labelFr: pm.labelFr,
      closedAt: pm.closedAt,
      locked: true,
      totalSchools: schools.length,
      totalStudents,
      totalMRR,
      schoolBreakdown: breakdown,
    };
  });
}
