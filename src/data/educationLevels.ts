import type { EducationalStageScope, School } from '../types';

export interface EducationLevelOption {
  id: string;
  category: 'kindergarten' | 'primary';
  ar: string;
  fr: string;
  shortAr: string;
  shortFr: string;
  minAge: number;
  maxAge: number;
  defaultAge: number;
}

/**
 * Official standardized Algerian kindergarten levels (4 core categories)
 * plus secondary primary school levels for private schools.
 */
export const ALGERIAN_EDUCATION_LEVELS: EducationLevelOption[] = [
  {
    id: 'creche',
    category: 'kindergarten',
    ar: 'قسم الرضّع (الحضانة) — من 3 أشهر إلى أقل من سنتين',
    fr: 'Crèche / Nourrissons — de 3 mois à moins de 2 ans',
    shortAr: 'قسم الرضّع (الحضانة)',
    shortFr: 'Crèche (3 mois - 2 ans)',
    minAge: 1,
    maxAge: 2,
    defaultAge: 1,
  },
  {
    id: 'ps',
    category: 'kindergarten',
    ar: 'القسم الصغير (Petite Section) — من سنتين إلى 3 سنوات',
    fr: 'Petite Section — de 2 à 3 ans',
    shortAr: 'القسم الصغير (PS)',
    shortFr: 'Petite Section (PS)',
    minAge: 2,
    maxAge: 3,
    defaultAge: 3,
  },
  {
    id: 'ms',
    category: 'kindergarten',
    ar: 'القسم المتوسط (Moyenne Section) — من 3 إلى 4 سنوات',
    fr: 'Moyenne Section — de 3 à 4 ans',
    shortAr: 'القسم المتوسط (MS)',
    shortFr: 'Moyenne Section (MS)',
    minAge: 3,
    maxAge: 4,
    defaultAge: 4,
  },
  {
    id: 'gs',
    category: 'kindergarten',
    ar: 'القسم الكبير / التحضيري (Grande Section / Préscolaire) — من 4 إلى 5 سنوات',
    fr: 'Grande Section / Préscolaire — de 4 à 5 ans',
    shortAr: 'القسم الكبير / التحضيري (GS)',
    shortFr: 'Grande Section (GS)',
    minAge: 4,
    maxAge: 5,
    defaultAge: 5,
  },
  // Secondary primary school levels (private schools)
  {
    id: '1ap',
    category: 'primary',
    ar: 'السنة الأولى ابتدائي (1AP) — 6 سنوات',
    fr: '1ère Année Primaire (1AP) — 6 ans',
    shortAr: '1 ابتدائي (1AP)',
    shortFr: '1AP',
    minAge: 6,
    maxAge: 6,
    defaultAge: 6,
  },
  {
    id: '2ap',
    category: 'primary',
    ar: 'السنة الثانية ابتدائي (2AP) — 7 سنوات',
    fr: '2ème Année Primaire (2AP) — 7 ans',
    shortAr: '2 ابتدائي (2AP)',
    shortFr: '2AP',
    minAge: 7,
    maxAge: 7,
    defaultAge: 7,
  },
  {
    id: '3ap',
    category: 'primary',
    ar: 'السنة الثالثة ابتدائي (3AP) — 8 سنوات',
    fr: '3ème Année Primaire (3AP) — 8 ans',
    shortAr: '3 ابتدائي (3AP)',
    shortFr: '3AP',
    minAge: 8,
    maxAge: 8,
    defaultAge: 8,
  },
  {
    id: '4ap',
    category: 'primary',
    ar: 'السنة الرابعة ابتدائي (4AP) — 9 سنوات',
    fr: '4ème Année Primaire (4AP) — 9 ans',
    shortAr: '4 ابتدائي (4AP)',
    shortFr: '4AP',
    minAge: 9,
    maxAge: 9,
    defaultAge: 9,
  },
  {
    id: '5ap',
    category: 'primary',
    ar: 'السنة الخامسة ابتدائي (5AP) — 10 سنوات',
    fr: '5ème Année Primaire (5AP) — 10 ans',
    shortAr: '5 ابتدائي (5AP)',
    shortFr: '5AP',
    minAge: 10,
    maxAge: 10,
    defaultAge: 10,
  },
];

export const KINDERGARTEN_LEVELS = ALGERIAN_EDUCATION_LEVELS.filter(
  (l) => l.category === 'kindergarten'
);

export const PRIMARY_LEVELS = ALGERIAN_EDUCATION_LEVELS.filter(
  (l) => l.category === 'primary'
);

export function inferLevelFromAge(ageYears: number): EducationLevelOption {
  if (ageYears < 2) return ALGERIAN_EDUCATION_LEVELS[0];
  if (ageYears <= 2) return ALGERIAN_EDUCATION_LEVELS[1];
  if (ageYears === 3) return ALGERIAN_EDUCATION_LEVELS[1];
  if (ageYears === 4) return ALGERIAN_EDUCATION_LEVELS[2];
  if (ageYears === 5) return ALGERIAN_EDUCATION_LEVELS[3];
  if (ageYears === 6) return ALGERIAN_EDUCATION_LEVELS[4];
  if (ageYears === 7) return ALGERIAN_EDUCATION_LEVELS[5];
  if (ageYears === 8) return ALGERIAN_EDUCATION_LEVELS[6];
  if (ageYears === 9) return ALGERIAN_EDUCATION_LEVELS[7];
  return ALGERIAN_EDUCATION_LEVELS[8];
}

export function findLevelByLabel(label?: string): EducationLevelOption | undefined {
  if (!label) return undefined;
  const q = label.trim().toLowerCase();
  return ALGERIAN_EDUCATION_LEVELS.find(
    (l) =>
      l.id === q ||
      l.ar.toLowerCase() === q ||
      l.fr.toLowerCase() === q ||
      l.shortAr.toLowerCase() === q ||
      l.shortFr.toLowerCase() === q
  );
}

export interface StageScopeMeta {
  id: EducationalStageScope;
  titleAr: string;
  titleFr: string;
  titleEn: string;
  badgeAr: string;
  badgeFr: string;
  badgeEn: string;
  descAr: string;
  descFr: string;
  descEn: string;
  badgeClass: string;
  levelCount: number;
}

export const STAGE_SCOPE_OPTIONS: StageScopeMeta[] = [
  {
    id: 'kindergarten_only',
    titleAr: 'رياض الأطفال وما قبل التمدرس فقط',
    titleFr: 'Crèche & Préscolaire uniquement',
    titleEn: 'Kindergarten & Preschool Only',
    badgeAr: 'روضة وتحظيري',
    badgeFr: 'Crèche / Présc.',
    badgeEn: 'Kindergarten',
    descAr: 'يفتح فقط 4 مستويات: الرضّع، القسم الصغير، المتوسط، والكبير/التحضيري.',
    descFr: '4 niveaux : Crèche, Petite, Moyenne et Grande Section.',
    descEn: 'Unlocks 4 levels: Nursery, PS, MS, and GS/Preschool.',
    badgeClass: 'bg-teal-50 text-[#0F766E] border border-teal-200',
    levelCount: 4,
  },
  {
    id: 'primary_only',
    titleAr: 'التعليم الابتدائي فقط (1AP – 5AP)',
    titleFr: 'Cycle Primaire uniquement (1AP – 5AP)',
    titleEn: 'Primary School Only (1AP – 5AP)',
    badgeAr: 'ابتدائي',
    badgeFr: 'Primaire',
    badgeEn: 'Primary',
    descAr: 'يفتح فقط 5 مستويات: من السنة الأولى ابتدائي (1AP) إلى الخامسة (5AP).',
    descFr: '5 niveaux : de la 1ère à la 5ème Année Primaire.',
    descEn: 'Unlocks 5 levels: Grade 1 (1AP) through Grade 5 (5AP).',
    badgeClass: 'bg-blue-50 text-[#1E3A8A] border border-blue-200',
    levelCount: 5,
  },
  {
    id: 'both',
    titleAr: 'رياض الأطفال + التعليم الابتدائي معاً',
    titleFr: 'Crèche & Primaire combinés',
    titleEn: 'Kindergarten & Primary Combined',
    badgeAr: 'روضة + ابتدائي',
    badgeFr: 'Crèche + Primaire',
    badgeEn: 'KG + Primary',
    descAr: 'يفتح جميع المستويات الـ 9 (الحضانة والتحضيري + الطور الابتدائي 1AP–5AP).',
    descFr: 'Débloque les 9 niveaux complets (Crèche + 1AP–5AP).',
    descEn: 'Unlocks all 9 levels combined (Nursery/GS + 1AP–5AP).',
    badgeClass: 'bg-indigo-50 text-indigo-800 border border-indigo-200',
    levelCount: 9,
  },
];

export function getSchoolStageScope(
  school?: Pick<School, 'educationalStage'> | null
): EducationalStageScope {
  return school?.educationalStage ?? 'both';
}

export function getStageScopeMeta(
  scope?: EducationalStageScope
): StageScopeMeta {
  const target = scope ?? 'both';
  return STAGE_SCOPE_OPTIONS.find((o) => o.id === target) ?? STAGE_SCOPE_OPTIONS[2];
}

export function getAllowedLevelsForStage(scope?: EducationalStageScope) {
  const resolved = scope ?? 'both';
  const allowKindergarten = resolved === 'kindergarten_only' || resolved === 'both';
  const allowPrimary = resolved === 'primary_only' || resolved === 'both';
  const kindergarten = allowKindergarten ? KINDERGARTEN_LEVELS : [];
  const primary = allowPrimary ? PRIMARY_LEVELS : [];
  const all = [...kindergarten, ...primary];
  return {
    scope: resolved,
    allowKindergarten,
    allowPrimary,
    kindergarten,
    primary,
    all,
    defaultLevel: all[0] ?? ALGERIAN_EDUCATION_LEVELS[0],
  };
}
