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
