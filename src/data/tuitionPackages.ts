import type { AdminNotification, School, TuitionPackage } from '../types';

export function buildDefaultPackagesForSchool(schoolId: string): TuitionPackage[] {
  return [
    {
      id: `${schoolId}-pkg-basic`,
      schoolId,
      code: 'basic',
      nameAr: 'باقة التمدرس الأساسي',
      nameFr: 'Forfait Scolarité de Base',
      nameEn: 'Tuition Only Package',
      descAr: 'تعليم ومتابعة بيداغوجية كاملة داخل الفوج مع تقارير يومية للأولياء.',
      descFr: 'Enseignement et suivi pédagogique complet avec rapports quotidiens aux parents.',
      descEn: 'Full classroom instruction and pedagogical tracking with daily parent reports.',
      includesTuition: true,
      includesCanteen: false,
      includesTransport: false,
      monthlyPrice: 6000,
      termPrice: 17000,
      active: true,
    },
    {
      id: `${schoolId}-pkg-canteen`,
      schoolId,
      code: 'canteen',
      nameAr: 'باقة التمدرس + الإطعام',
      nameFr: 'Forfait Scolarité + Cantine',
      nameEn: 'Tuition + Canteen Package',
      descAr: 'تشمل التمدرس اليومي بالإضافة إلى وجبات غذائية متوازنة (فطور، غداء ولمجة).',
      descFr: 'Inclut la scolarité ainsi que les repas équilibrés (petit-déjeuner, déjeuner, goûter).',
      descEn: 'Includes daily schooling plus balanced meals (breakfast, lunch, and afternoon snack).',
      includesTuition: true,
      includesCanteen: true,
      includesTransport: false,
      monthlyPrice: 9500,
      termPrice: 27000,
      active: true,
    },
    {
      id: `${schoolId}-pkg-all`,
      schoolId,
      code: 'all_inclusive',
      nameAr: 'الباقة الشاملة: تمدرس + إطعام + نقل',
      nameFr: 'Forfait Tout Inclus : Scolarité + Cantine + Transport',
      nameEn: 'All-Inclusive: Tuition + Canteen + Transport',
      descAr: 'رعاية متكاملة تشمل التمدرس، الإطعام الصحي، وخدمة النقل المدرسي ذهاباً وإياباً.',
      descFr: 'Prise en charge complète : scolarité, cantine équilibrée et transport scolaire A/R.',
      descEn: 'Complete care covering schooling, healthy canteen meals, and round-trip bus transport.',
      includesTuition: true,
      includesCanteen: true,
      includesTransport: true,
      monthlyPrice: 12000,
      termPrice: 34000,
      active: true,
    },
  ];
}

export function buildInitialTuitionPackages(schools: School[]): TuitionPackage[] {
  return schools.flatMap((school) => buildDefaultPackagesForSchool(school.id));
}

export const INITIAL_ADMIN_NOTIFICATIONS: AdminNotification[] = [
  {
    id: 'notif-seed-1',
    schoolId: 'sch-baraem',
    type: 'epayment',
    titleAr: 'دفعة إلكترونية جديدة (البطاقة الذهبية)',
    titleFr: 'Nouveau paiement en ligne (Edahabia)',
    titleEn: 'New Online Payment (Edahabia)',
    bodyAr: 'تم استلام دفعة إلكترونية من ولي التلميذ آدم بن عيسى بقيمة 12,000 دج.',
    bodyFr: 'Paiement en ligne reçu du parent de Adem Benaïssa d’un montant de 12 000 DA.',
    bodyEn: 'Online payment received from Adem Benaissa’s parent for 12,000 DZD.',
    amount: 12000,
    reference: 'SATIM-2026-841920',
    createdAt: '2026-12-27T09:15:00Z',
    read: false,
  },
  {
    id: 'notif-seed-2',
    schoolId: 'sch-najah',
    type: 'epayment',
    titleAr: 'دفعة إلكترونية جديدة (بطاقة CIB)',
    titleFr: 'Nouveau paiement en ligne (CIB)',
    titleEn: 'New Online Payment (CIB)',
    bodyAr: 'تم استلام دفعة إلكترونية من ولي التلميذة لينا قاسمي بقيمة 9,500 دج.',
    bodyFr: 'Paiement en ligne reçu du parent de Lina Kasmi d’un montant de 9 500 DA.',
    bodyEn: 'Online payment received from Lina Kasmi’s parent for 9,500 DZD.',
    amount: 9500,
    reference: 'SATIM-2026-773104',
    createdAt: '2026-12-26T14:40:00Z',
    read: false,
  },
];

export function generateSatimRef(): string {
  const num = Math.floor(100000 + Math.random() * 899999);
  return `SATIM-2026-${num}`;
}
