import type { PlanType } from '../types';

export type FeatureKey =
  | 'transport'
  | 'canteen'
  | 'expenses'
  | 'prereg'
  | 'qrPickup'
  | 'grades'
  | 'portfolioPdf'
  | 'whatsappAuto';

export interface PlanDefinition {
  id: PlanType;
  priceDZD: number;
  studentLimit: number | null; // null = unlimited
  popular?: boolean;
  accent: 'teal' | 'navy' | 'amber';
  nameAr: string;
  nameFr: string;
  badgeAr: string;
  badgeFr: string;
  limitLabelAr: string;
  limitLabelFr: string;
  descAr: string;
  descFr: string;
  featuresAr: string[];
  featuresFr: string[];
  unlockedFeatures: FeatureKey[];
}

export const PLAN_RANK: Record<PlanType, number> = {
  starter: 1,
  pro: 2,
  enterprise: 3,
};

export const SAAS_PLANS: Record<PlanType, PlanDefinition> = {
  starter: {
    id: 'starter',
    priceDZD: 4500,
    studentLimit: 60,
    accent: 'teal',
    nameAr: 'الباقة الأساسية',
    nameFr: 'Pack Starter',
    badgeAr: 'Starter',
    badgeFr: 'Starter',
    limitLabelAr: 'حتى 60 تلميذاً',
    limitLabelFr: "Jusqu'à 60 élèves",
    descAr: 'مثالية للحضانات والروضات الصغيرة في بداية التحول الرقمي.',
    descFr: 'Idéal pour les petites crèches et garderies qui démarrent.',
    featuresAr: [
      'لوحة تحكم الإدارة الأساسية',
      'تسجيل الحضور والغياب اليومي',
      'إدارة الاشتراكات ووصولات الدفع (دج)',
      'التقارير اليومية للأولياء',
    ],
    featuresFr: [
      'Tableau de bord admin complet',
      'Suivi quotidien des présences',
      'Facturation & reçus PDF (DZD)',
      'Rapports quotidiens aux parents',
    ],
    unlockedFeatures: [],
  },
  pro: {
    id: 'pro',
    priceDZD: 8500,
    studentLimit: 200,
    popular: true,
    accent: 'navy',
    nameAr: 'الباقة الاحترافية',
    nameFr: 'Pack Pro',
    badgeAr: 'الأكثر طلباً',
    badgeFr: 'Populaire',
    limitLabelAr: 'حتى 200 تلميذ',
    limitLabelFr: "Jusqu'à 200 élèves",
    descAr: 'الحل المتكامل للروضات النشيطة مع النقل والمطعم والأمان الرقمي.',
    descFr: 'La solution complète avec transport, cantine, finances et QR.',
    featuresAr: [
      'كل مزايا الباقة الأساسية',
      'إدارة النقل المدرسي وإشعار الصعود/الوصول',
      'المطعم الأسبوعي وتنبيهات الحساسية الغذائية',
      'المصاريف وحساب صافي الربح تلقائياً',
      'رابط التسجيل المسبق عبر الإنترنت',
      'بطاقة الاستلام الآمنة برمز QR',
    ],
    featuresFr: [
      'Tout le pack Starter inclus',
      'Transport scolaire & suivi embarquement',
      'Cantine hebdomadaire & alertes allergies',
      'Dépenses & calcul du bénéfice net',
      'Lien de pré-inscription en ligne',
      'Pass de sortie sécurisé par QR Code',
    ],
    unlockedFeatures: ['transport', 'canteen', 'expenses', 'prereg', 'qrPickup'],
  },
  enterprise: {
    id: 'enterprise',
    priceDZD: 15000,
    studentLimit: null,
    accent: 'amber',
    nameAr: 'باقة المؤسسات',
    nameFr: 'Pack Enterprise',
    badgeAr: 'Enterprise',
    badgeFr: 'Enterprise',
    limitLabelAr: 'عدد غير محدود من التلاميذ',
    limitLabelFr: 'Élèves illimités',
    descAr: 'للمدارس الخاصة الكبرى وشبكات المؤسسات المتعددة عبر الولايات.',
    descFr: 'Pour les grandes écoles privées et réseaux multi-campus.',
    featuresAr: [
      'كل مزايا الباقة الاحترافية',
      'الواجبات المنزلية وكشوف النقاط الفصلية',
      'تصدير ملف ذكريات الطفل PDF',
      'تذكير آلي عبر واتساب و SMS للمتأخرات',
      'دعم أولوية وإعداد متعدد الفروع',
    ],
    featuresFr: [
      'Tout le pack Pro inclus',
      'Devoirs quotidiens & bulletins scolaires',
      'Export PDF du portfolio annuel',
      'Rappels automatisés WhatsApp / SMS',
      'Support prioritaire multi-campus',
    ],
    unlockedFeatures: [
      'transport',
      'canteen',
      'expenses',
      'prereg',
      'qrPickup',
      'grades',
      'portfolioPdf',
      'whatsappAuto',
    ],
  },
};

export const PLAN_ORDER: PlanType[] = ['starter', 'pro', 'enterprise'];

export function hasFeature(plan: PlanType, feature: FeatureKey): boolean {
  return SAAS_PLANS[plan].unlockedFeatures.includes(feature);
}

export function requiredPlanForFeature(feature: FeatureKey): PlanType {
  if (SAAS_PLANS.pro.unlockedFeatures.includes(feature)) return 'pro';
  return 'enterprise';
}
