import type {
  ClassGroup,
  CurriculumSubject,
  MasteryGrade,
  PrimaryAssessmentMode,
  PrimaryDecision,
  PrimaryDomainDef,
  PrimaryLevelCode,
  PrimaryStudentEval,
  Student,
  TermKey,
} from '../types';

export interface PrimarySubjectDef {
  id: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  arabicFieldT1?: string;
  arabicFieldT23?: string;
  optionalTamazight?: boolean;
  domainsCount?: number;
}

/**
 * 5 Core Knowledge Subjects across 2AP–5AP:
 * NO Continuous Assessment — Term Exam Score IS directly the Subject Average (do NOT divide by 2).
 */
export const EXAM_ONLY_CORE_SUBJECT_IDS = new Set([
  'islamic',
  'civic',
  'history',
  'geography',
  'science',
]);

/**
 * Awakening Subjects:
 * Direct Continuous Assessment ONLY — NO Term Exam (CA = Subject Average).
 */
export const CA_ONLY_AWAKENING_SUBJECT_IDS = new Set(['art', 'music', 'pe']);

export function getPrimarySubjectAssessmentMode(
  level: PrimaryLevelCode,
  term: TermKey,
  subjectId: string
): PrimaryAssessmentMode {
  if (level === '1ap') return 'descriptive_only';
  if (level === '3ap' && term === 't1' && subjectId === 'english') {
    return 'descriptive_only';
  }
  if (EXAM_ONLY_CORE_SUBJECT_IDS.has(subjectId)) return 'exam_only';
  if (CA_ONLY_AWAKENING_SUBJECT_IDS.has(subjectId)) return 'ca_only';
  return 'ca_and_exam';
}

export function getPrimarySubjectRuleHint(
  mode: PrimaryAssessmentMode,
  subjectId: string,
  lang: 'ar' | 'fr' | 'en'
): string {
  if (mode === 'exam_only') {
    return lang === 'ar'
      ? 'اختبار فقط (بدون تقويم مستمر)'
      : lang === 'en'
      ? 'Exam only (no CA)'
      : 'Examen seul (sans CC)';
  }
  if (mode === 'ca_only') {
    return lang === 'ar'
      ? 'تقويم مستمر فقط (بدون اختبار)'
      : lang === 'en'
      ? 'CA only (no exam)'
      : 'CC seul (sans examen)';
  }
  if (mode === 'descriptive_only') {
    return lang === 'ar'
      ? 'تقييم وصفي فقط'
      : lang === 'en'
      ? 'Descriptive only'
      : 'Descriptif uniquement';
  }
  const domains = subjectId === 'math' ? 4 : 3;
  return lang === 'ar'
    ? `${domains} ميادين: (تقويم + اختبار) ÷ 2`
    : lang === 'en'
    ? `${domains} domains: (CA + Exam) ÷ 2`
    : `${domains} domaines : (CC + Exam) ÷ 2`;
}

export const PRIMARY_LEVEL_META: Record<
  PrimaryLevelCode,
  {
    code: PrimaryLevelCode;
    labelAr: string;
    labelFr: string;
    labelEn: string;
    shortAr: string;
    shortFr: string;
    isMasteryOnly: boolean;
    allowsRemedial: boolean;
    hasCompetencyExam: boolean;
    baseSubjectCountText: string;
  }
> = {
  '1ap': {
    code: '1ap',
    labelAr: 'السنة الأولى ابتدائي (1AP)',
    labelFr: '1ère Année Primaire (1AP)',
    labelEn: 'Grade 1 Primary (1AP)',
    shortAr: '1 ابتدائي',
    shortFr: '1AP',
    isMasteryOnly: true,
    allowsRemedial: false,
    hasCompetencyExam: false,
    baseSubjectCountText: '6 مواد (مستويات تملّك أ/ب/ج/د — بدون معدل)',
  },
  '2ap': {
    code: '2ap',
    labelAr: 'السنة الثانية ابتدائي (2AP)',
    labelFr: '2ème Année Primaire (2AP)',
    labelEn: 'Grade 2 Primary (2AP)',
    shortAr: '2 ابتدائي',
    shortFr: '2AP',
    isMasteryOnly: false,
    allowsRemedial: true,
    hasCompetencyExam: false,
    baseSubjectCountText: '6 مواد (/10)',
  },
  '3ap': {
    code: '3ap',
    labelAr: 'السنة الثالثة ابتدائي (3AP)',
    labelFr: '3ème Année Primaire (3AP)',
    labelEn: 'Grade 3 Primary (3AP)',
    shortAr: '3 ابتدائي',
    shortFr: '3AP',
    isMasteryOnly: false,
    allowsRemedial: true,
    hasCompetencyExam: false,
    baseSubjectCountText: 'ف1: 8 مواد + إنجليزية وصفية | ف2–ف3: 9 مواد (/10)',
  },
  '4ap': {
    code: '4ap',
    labelAr: 'السنة الرابعة ابتدائي (4AP)',
    labelFr: '4ème Année Primaire (4AP)',
    labelEn: 'Grade 4 Primary (4AP)',
    shortAr: '4 ابتدائي',
    shortFr: '4AP',
    isMasteryOnly: false,
    allowsRemedial: true,
    hasCompetencyExam: false,
    baseSubjectCountText: '11 مادة (أو 12 مع الأمازيغية) /10',
  },
  '5ap': {
    code: '5ap',
    labelAr: 'السنة الخامسة ابتدائي (5AP)',
    labelFr: '5ème Année Primaire (5AP)',
    labelEn: 'Grade 5 Primary (5AP)',
    shortAr: '5 ابتدائي',
    shortFr: '5AP',
    isMasteryOnly: false,
    allowsRemedial: false,
    hasCompetencyExam: true,
    baseSubjectCountText: '11/12 مادة (/10) + كشف تقييم المكتسبات',
  },
};

export const PRIMARY_LEVEL_LIST: PrimaryLevelCode[] = [
  '1ap',
  '2ap',
  '3ap',
  '4ap',
  '5ap',
];

export const MASTERY_META: Record<
  MasteryGrade,
  {
    labelAr: string;
    labelFr: string;
    labelEn: string;
    badgeClass: string;
  }
> = {
  أ: {
    labelAr: 'أ — تملّك أقصى',
    labelFr: 'A — Maîtrise maximale',
    labelEn: 'A — Full Mastery',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
  },
  ب: {
    labelAr: 'ب — تملّك مقبول',
    labelFr: 'B — Maîtrise satisfaisante',
    labelEn: 'B — Good Mastery',
    badgeClass: 'bg-blue-100 text-[#1E3A8A] border-blue-300',
  },
  ج: {
    labelAr: 'ج — تملّك جزئي',
    labelFr: 'C — Maîtrise partielle',
    labelEn: 'C — Partial Mastery',
    badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
  },
  د: {
    labelAr: 'د — تملّك محدود',
    labelFr: 'D — Maîtrise limitée',
    labelEn: 'D — Limited Mastery',
    badgeClass: 'bg-red-100 text-red-700 border-red-300',
  },
};

export const DECISION_META: Record<
  PrimaryDecision,
  {
    ar: string;
    fr: string;
    en: string;
    badgeClass: string;
  }
> = {
  mastery_only: {
    ar: 'بدون معدل (تقييم بمستويات التملّك)',
    fr: 'Sans moyenne (niveaux de maîtrise)',
    en: 'No Average (Mastery Only)',
    badgeClass: 'bg-indigo-100 text-[#1E3A8A] border border-indigo-200',
  },
  promoted: {
    ar: 'ينتقل إلى القسم الأعلى',
    fr: 'Admis en classe supérieure',
    en: 'Promoted to Next Grade',
    badgeClass: 'bg-emerald-600 text-white border border-emerald-700',
  },
  promoted_after_remedial: {
    ar: 'ينتقل بعد الاستدراك',
    fr: 'Admis après rattrapage',
    en: 'Promoted after Remedial',
    badgeClass: 'bg-teal-600 text-white border border-teal-700',
  },
  remedial: {
    ar: 'مدعو للامتحان الاستدراكي',
    fr: 'Admissible au rattrapage',
    en: 'Eligible for Remedial Exam',
    badgeClass: 'bg-amber-500 text-slate-950 border border-amber-600',
  },
  retained: {
    ar: 'يعيد السنة',
    fr: 'Redouble l’année',
    en: 'Retained (Repeat Year)',
    badgeClass: 'bg-red-600 text-white border border-red-700',
  },
};

export const CORE_1AP_2AP_SUBJECTS: PrimarySubjectDef[] = [
  {
    id: 'arabic',
    nameAr: 'اللغة العربية (الكتابة والإملاء)',
    nameFr: 'Langue Arabe (Écriture & Dictée)',
    nameEn: 'Arabic Language (Writing & Dictation)',
  },
  {
    id: 'math',
    nameAr: 'الرياضيات',
    nameFr: 'Mathématiques',
    nameEn: 'Mathematics',
  },
  {
    id: 'islamic',
    nameAr: 'التربية الإسلامية',
    nameFr: 'Éducation Islamique',
    nameEn: 'Islamic Education',
  },
  {
    id: 'art',
    nameAr: 'التربية التشكيلية',
    nameFr: 'Éducation Artistique',
    nameEn: 'Visual Arts',
  },
  {
    id: 'music',
    nameAr: 'التربية الموسيقية',
    nameFr: 'Éducation Musicale',
    nameEn: 'Music Education',
  },
  {
    id: 'pe',
    nameAr: 'التربية البدنية والرياضية',
    nameFr: 'Éducation Physique & Sportive',
    nameEn: 'Physical Education',
  },
];

export const SUBJECTS_3AP: PrimarySubjectDef[] = [
  {
    id: 'arabic',
    nameAr: 'اللغة العربية',
    nameFr: 'Langue Arabe',
    nameEn: 'Arabic Language',
    arabicFieldT1: 'اللغة العربية (الإنتاج الكتابي)',
    arabicFieldT23: 'اللغة العربية (الإنتاج الكتابي)',
  },
  {
    id: 'math',
    nameAr: 'الرياضيات',
    nameFr: 'Mathématiques',
    nameEn: 'Mathematics',
  },
  {
    id: 'islamic',
    nameAr: 'التربية الإسلامية',
    nameFr: 'Éducation Islamique',
    nameEn: 'Islamic Education',
  },
  {
    id: 'civic',
    nameAr: 'التربية المدنية',
    nameFr: 'Éducation Civique',
    nameEn: 'Civic Education',
  },
  {
    id: 'science',
    nameAr: 'التربية العلمية والتكنولوجية',
    nameFr: 'Sciences & Technologie',
    nameEn: 'Science & Technology',
  },
  {
    id: 'art',
    nameAr: 'التربية التشكيلية',
    nameFr: 'Éducation Artistique',
    nameEn: 'Visual Arts',
  },
  {
    id: 'music',
    nameAr: 'التربية الموسيقية',
    nameFr: 'Éducation Musicale',
    nameEn: 'Music Education',
  },
  {
    id: 'pe',
    nameAr: 'التربية البدنية والرياضية',
    nameFr: 'Éducation Physique & Sportive',
    nameEn: 'Physical Education',
  },
  {
    id: 'english',
    nameAr: 'اللغة الإنجليزية',
    nameFr: 'Langue Anglaise',
    nameEn: 'English Language',
  },
];

export const SUBJECTS_4AP_5AP: PrimarySubjectDef[] = [
  {
    id: 'arabic',
    nameAr: 'اللغة العربية',
    nameFr: 'Langue Arabe',
    nameEn: 'Arabic Language',
  },
  {
    id: 'math',
    nameAr: 'الرياضيات',
    nameFr: 'Mathématiques',
    nameEn: 'Mathematics',
  },
  {
    id: 'french',
    nameAr: 'اللغة الفرنسية',
    nameFr: 'Langue Française',
    nameEn: 'French Language',
  },
  {
    id: 'islamic',
    nameAr: 'التربية الإسلامية',
    nameFr: 'Éducation Islamique',
    nameEn: 'Islamic Education',
  },
  {
    id: 'civic',
    nameAr: 'التربية المدنية',
    nameFr: 'Éducation Civique',
    nameEn: 'Civic Education',
  },
  {
    id: 'history',
    nameAr: 'التاريخ',
    nameFr: 'Histoire',
    nameEn: 'History',
  },
  {
    id: 'geography',
    nameAr: 'الجغرافيا',
    nameFr: 'Géographie',
    nameEn: 'Geography',
  },
  {
    id: 'science',
    nameAr: 'التربية العلمية والتكنولوجية',
    nameFr: 'Sciences & Technologie',
    nameEn: 'Science & Technology',
  },
  {
    id: 'art',
    nameAr: 'التربية التشكيلية',
    nameFr: 'Éducation Artistique',
    nameEn: 'Visual Arts',
  },
  {
    id: 'music',
    nameAr: 'التربية الموسيقية',
    nameFr: 'Éducation Musicale',
    nameEn: 'Music Education',
  },
  {
    id: 'pe',
    nameAr: 'التربية البدنية والرياضية',
    nameFr: 'Éducation Physique & Sportive',
    nameEn: 'Physical Education',
  },
  {
    id: 'tamazight',
    nameAr: 'اللغة الأمازيغية',
    nameFr: 'Langue Tamazight',
    nameEn: 'Tamazight Language',
    optionalTamazight: true,
  },
];

export function round2(val: number): number {
  return Math.round((val + Number.EPSILON) * 100) / 100;
}

/**
 * Official Algerian Primary Continuous Assessment (CA) sub-domains:
 * - Arabic: 3 domains
 * - Mathematics: 4 domains
 * - Languages (French, English, Tamazight): 3 domains
 * - Core 5 (Islamic, Civic, History, Geography, Science): Exam-only (no domains)
 * - Awakening (Art, Music, PE): Direct CA-only (no domains)
 */
export const PRIMARY_SUBJECT_DOMAINS: Record<string, PrimaryDomainDef[]> = {
  arabic: [
    {
      id: 'oral',
      nameAr: 'فهم المنطوق والتعبير الشفوي',
      nameFr: 'Compréhension & Expression orale',
      nameEn: 'Listening & Speaking',
    },
    {
      id: 'reading',
      nameAr: 'القراءة وفهم المكتوب',
      nameFr: 'Lecture & Compréhension écrite',
      nameEn: 'Reading Comprehension',
    },
    {
      id: 'writing',
      nameAr: 'الإنتاج الكتابي',
      nameFr: 'Production écrite',
      nameEn: 'Written Production',
    },
  ],
  math: [
    {
      id: 'numbers',
      nameAr: 'الأعداد والحساب',
      nameFr: 'Nombres et Calcul',
      nameEn: 'Numbers & Arithmetic',
    },
    {
      id: 'geometry',
      nameAr: 'الفضاء والهندسة',
      nameFr: 'Espace et Géométrie',
      nameEn: 'Space & Geometry',
    },
    {
      id: 'measures',
      nameAr: 'المقادير والقياس',
      nameFr: 'Grandeurs et Mesures',
      nameEn: 'Measures & Quantities',
    },
    {
      id: 'data',
      nameAr: 'تنظيم المعطيات',
      nameFr: 'Organisation des données',
      nameEn: 'Data Handling',
    },
  ],
  french: [
    {
      id: 'oral',
      nameAr: 'فهم المنطوق والتعبير الشفوي',
      nameFr: 'Compréhension & Production orale',
      nameEn: 'Oral Comprehension & Speaking',
    },
    {
      id: 'reading',
      nameAr: 'القراءة وفهم المكتوب',
      nameFr: 'Lecture & Compréhension écrite',
      nameEn: 'Reading Comprehension',
    },
    {
      id: 'writing',
      nameAr: 'الإنتاج الكتابي',
      nameFr: 'Production écrite',
      nameEn: 'Written Production',
    },
  ],
  english: [
    {
      id: 'oral',
      nameAr: 'الاستماع والتحدث',
      nameFr: 'Écoute & Expression orale',
      nameEn: 'Listening & Speaking',
    },
    {
      id: 'reading',
      nameAr: 'القراءة وفهم النص',
      nameFr: 'Lecture & Compréhension',
      nameEn: 'Reading Comprehension',
    },
    {
      id: 'writing',
      nameAr: 'الكتابة والتهجئة',
      nameFr: 'Écriture & Orthographe',
      nameEn: 'Writing & Spelling',
    },
  ],
  tamazight: [
    {
      id: 'oral',
      nameAr: 'التواصل الشفوي',
      nameFr: 'Communication orale',
      nameEn: 'Oral Communication',
    },
    {
      id: 'reading',
      nameAr: 'القراءة وفهم المكتوب',
      nameFr: 'Lecture & Compréhension',
      nameEn: 'Reading Comprehension',
    },
    {
      id: 'writing',
      nameAr: 'الإنتاج الكتابي',
      nameFr: 'Production écrite',
      nameEn: 'Written Production',
    },
  ],
};

export interface CurriculumLevelSubject extends PrimarySubjectDef {
  displayNameAr: string;
  isDescriptiveOnly: boolean;
  assessmentMode: PrimaryAssessmentMode;
  evaluationMode: 'numeric10' | 'qualitative';
  coefficient: number;
  order: number;
  domains: PrimaryDomainDef[];
}

/**
 * Returns level-specific Continuous Assessment sub-domains:
 * - For 2AP Arabic, 3rd sub-domain is strictly "الكتابة والإملاء".
 * - For 3AP, 4AP, and 5AP Arabic, 3rd sub-domain is strictly "الإنتاج الكتابي".
 */
export function getSubjectDomainsForLevel(
  level: PrimaryLevelCode,
  subjectId: string
): PrimaryDomainDef[] {
  const base = PRIMARY_SUBJECT_DOMAINS[subjectId] ?? [];
  if (subjectId === 'arabic' && level === '2ap') {
    return base.map((dom) =>
      dom.id === 'writing'
        ? {
            id: 'writing',
            nameAr: 'الكتابة والإملاء',
            nameFr: 'Écriture & Dictée',
            nameEn: 'Writing & Dictation',
          }
        : dom
    );
  }
  return base;
}

/**
 * Deterministic official Algerian curriculum mapper for 1AP–5AP.
 * Returns exact subjects, assessment modes, and CA sub-domains for any level and term.
 */
export function getCurriculumForLevel(
  level: PrimaryLevelCode,
  term: TermKey,
  hasTamazight: boolean
): CurriculumLevelSubject[] {
  const baseSubjects = getSubjectsForLevel(level, term, hasTamazight);
  return baseSubjects.map((s, idx) => {
    const domains =
      s.assessmentMode === 'ca_and_exam'
        ? getSubjectDomainsForLevel(level, s.id)
        : [];
    return {
      ...s,
      domains,
      evaluationMode: s.isDescriptiveOnly ? 'qualitative' : 'numeric10',
      coefficient: 1,
      order: idx + 1,
    };
  });
}

export function detectPrimaryLevelFromClass(
  cls?: Partial<
    Pick<
      ClassGroup,
      | 'primaryLevel'
      | 'educationLevelAr'
      | 'educationLevelFr'
      | 'ageRangeAr'
      | 'ageRangeFr'
      | 'nameAr'
      | 'nameFr'
    >
  > | null
): PrimaryLevelCode | null {
  if (!cls) return null;
  if (cls.primaryLevel && PRIMARY_LEVEL_LIST.includes(cls.primaryLevel)) {
    return cls.primaryLevel;
  }
  const blob = [
    cls.educationLevelAr,
    cls.educationLevelFr,
    cls.ageRangeAr,
    cls.ageRangeFr,
    cls.nameAr,
    cls.nameFr,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();

  if (blob.includes('1ap') || blob.includes('أولى ابتدائي') || blob.includes('الأولى ابتدائي') || blob.includes('1ère année primaire')) return '1ap';
  if (blob.includes('2ap') || blob.includes('ثانية ابتدائي') || blob.includes('الثانية ابتدائي') || blob.includes('2ème année primaire')) return '2ap';
  if (blob.includes('3ap') || blob.includes('ثالثة ابتدائي') || blob.includes('الثالثة ابتدائي') || blob.includes('3ème année primaire')) return '3ap';
  if (blob.includes('4ap') || blob.includes('رابعة ابتدائي') || blob.includes('الرابعة ابتدائي') || blob.includes('4ème année primaire')) return '4ap';
  if (blob.includes('5ap') || blob.includes('خامسة ابتدائي') || blob.includes('الخامسة ابتدائي') || blob.includes('5ème année primaire')) return '5ap';
  return null;
}

/**
 * Automatically builds CurriculumSubject entries for a newly created/updated 1AP–5AP class.
 */
export function buildCurriculumSubjectsForClass(
  cls: ClassGroup,
  hasTamazightOverride?: boolean
): CurriculumSubject[] {
  const level = detectPrimaryLevelFromClass(cls);
  if (!level) return [];
  const includeTamazight = hasTamazightOverride ?? Boolean(cls.hasTamazight);
  const mapped = getCurriculumForLevel(level, 't3', includeTamazight);
  return mapped.map((subj) => ({
    id: `subj-${cls.id}-${subj.id}`,
    schoolId: cls.schoolId,
    classId: cls.id,
    subjectCode: subj.id,
    nameAr: subj.nameAr,
    nameFr: subj.nameFr,
    coefficient: subj.coefficient,
    evaluationMode: subj.evaluationMode,
    assessmentMode: subj.assessmentMode,
    caDomains: subj.domains.length > 0 ? subj.domains : undefined,
    order: subj.order,
  }));
}

export function getSubjectsForLevel(
  level: PrimaryLevelCode,
  term: TermKey,
  tamazightEnabled: boolean
): (PrimarySubjectDef & {
  displayNameAr: string;
  isDescriptiveOnly: boolean;
  assessmentMode: PrimaryAssessmentMode;
})[] {
  let raw: PrimarySubjectDef[] = [];
  if (level === '1ap') {
    raw = CORE_1AP_2AP_SUBJECTS.map((s) =>
      s.id === 'arabic'
        ? { ...s, nameAr: 'اللغة العربية', nameFr: 'Langue Arabe', nameEn: 'Arabic Language' }
        : s
    );
  } else if (level === '2ap') {
    raw = CORE_1AP_2AP_SUBJECTS;
  } else if (level === '3ap') {
    raw = SUBJECTS_3AP;
  } else {
    raw = SUBJECTS_4AP_5AP.filter((s) => !s.optionalTamazight || tamazightEnabled);
  }

  return raw.map((s) => {
    const displayNameAr =
      level === '3ap' && s.id === 'arabic'
        ? term === 't1'
          ? s.arabicFieldT1 ?? s.nameAr
          : s.arabicFieldT23 ?? s.nameAr
        : s.nameAr;

    const assessmentMode = getPrimarySubjectAssessmentMode(level, term, s.id);
    const isDescriptiveOnly = assessmentMode === 'descriptive_only';

    return {
      ...s,
      displayNameAr,
      isDescriptiveOnly,
      assessmentMode,
    };
  });
}

export interface PrimarySubjectScoreBreakdown {
  mode: PrimaryAssessmentMode;
  caScore: number | null;
  examScore: number | null;
  subjectAverage: number | null;
}

function clamp10(v: number): number {
  return Math.max(0, Math.min(10, v));
}

export function getPrimarySubjectBreakdown(
  level: PrimaryLevelCode,
  term: TermKey,
  record: PrimaryStudentEval,
  subjectId: string
): PrimarySubjectScoreBreakdown {
  const mode = getPrimarySubjectAssessmentMode(level, term, subjectId);
  if (mode === 'descriptive_only') {
    return { mode, caScore: null, examScore: null, subjectAverage: null };
  }

  const fallbackRaw = record.scoresByTerm[term]?.[subjectId];
  const fallback =
    typeof fallbackRaw === 'number' && !Number.isNaN(fallbackRaw) ? clamp10(fallbackRaw) : 0;

  if (mode === 'exam_only') {
    // 5 Core Knowledge Subjects: NO Continuous Assessment.
    // Subject_Average = Exam_Score directly (NEVER divide by 2).
    const examRaw = record.examScoresByTerm?.[term]?.[subjectId];
    const examScore =
      typeof examRaw === 'number' && !Number.isNaN(examRaw) ? clamp10(examRaw) : fallback;
    return {
      mode,
      caScore: null,
      examScore: round2(examScore),
      subjectAverage: round2(examScore),
    };
  }

  if (mode === 'ca_only') {
    // Awakening Subjects: Direct Continuous Assessment only (NO exam).
    const caRaw = record.caScoresByTerm?.[term]?.[subjectId];
    const caScore =
      typeof caRaw === 'number' && !Number.isNaN(caRaw) ? clamp10(caRaw) : fallback;
    return {
      mode,
      caScore: round2(caScore),
      examScore: null,
      subjectAverage: round2(caScore),
    };
  }

  // Languages & Mathematics: (Continuous Assessment + Term Exam) / 2
  // When per-domain CA scores are recorded, CA score is the exact average of those sub-domains.
  const domainDefs = PRIMARY_SUBJECT_DOMAINS[subjectId] ?? [];
  const domainScores = record.caDomainScoresByTerm?.[term]?.[subjectId];
  let caFromDomains: number | undefined;
  if (domainDefs.length > 0 && domainScores) {
    const validVals = domainDefs
      .map((d) => domainScores[d.id])
      .filter((v): v is number => typeof v === 'number' && !Number.isNaN(v))
      .map(clamp10);
    if (validVals.length > 0) {
      caFromDomains = round2(validVals.reduce((a, b) => a + b, 0) / validVals.length);
    }
  }

  const caRaw = record.caScoresByTerm?.[term]?.[subjectId];
  const examRaw = record.examScoresByTerm?.[term]?.[subjectId];
  const caScore =
    caFromDomains !== undefined
      ? caFromDomains
      : typeof caRaw === 'number' && !Number.isNaN(caRaw)
      ? clamp10(caRaw)
      : fallback;
  const examScore =
    typeof examRaw === 'number' && !Number.isNaN(examRaw) ? clamp10(examRaw) : fallback;

  return {
    mode,
    caScore: round2(caScore),
    examScore: round2(examScore),
    subjectAverage: round2((caScore + examScore) / 2),
  };
}

export interface PrimaryTermResult {
  isMasteryOnly: boolean;
  sum: number;
  denominator: number;
  average: number | null;
}

export function computePrimaryTermResult(
  level: PrimaryLevelCode,
  term: TermKey,
  record: PrimaryStudentEval,
  tamazightEnabled: boolean
): PrimaryTermResult {
  if (level === '1ap') {
    return { isMasteryOnly: true, sum: 0, denominator: 0, average: null };
  }
  const subjects = getSubjectsForLevel(level, term, tamazightEnabled);
  let sum = 0;
  let count = 0;

  subjects.forEach((subj) => {
    if (subj.isDescriptiveOnly) return;
    if (record.exemptSubjectIds.includes(subj.id)) return;
    const { subjectAverage } = getPrimarySubjectBreakdown(level, term, record, subj.id);
    sum += subjectAverage ?? 0;
    count += 1;
  });

  const average = count > 0 ? round2(sum / count) : 0;
  return {
    isMasteryOnly: false,
    sum: round2(sum),
    denominator: count,
    average,
  };
}

export interface PrimarySubjectAnnual {
  subjectId: string;
  nameAr: string;
  nameFr: string;
  nameEn: string;
  t1?: number;
  t2?: number;
  t3?: number;
  oldAnnual: number;
  remedialScore?: number;
  finalAnnual: number;
  needsRemedial: boolean;
}

export interface PrimaryAnnualOutcome {
  isMasteryOnly: boolean;
  t1: PrimaryTermResult;
  t2: PrimaryTermResult;
  t3: PrimaryTermResult;
  annualAverage: number | null;
  postRemedialAverage: number | null;
  initialDecision: PrimaryDecision;
  finalDecision: PrimaryDecision;
  remedialSubjects: PrimarySubjectAnnual[];
  allSubjectAnnuals: PrimarySubjectAnnual[];
  hasRemedialScores: boolean;
  remedialEligible: boolean;
}

export function computePrimaryAnnualOutcome(
  level: PrimaryLevelCode,
  record: PrimaryStudentEval,
  tamazightEnabled: boolean
): PrimaryAnnualOutcome {
  const t1 = computePrimaryTermResult(level, 't1', record, tamazightEnabled);
  const t2 = computePrimaryTermResult(level, 't2', record, tamazightEnabled);
  const t3 = computePrimaryTermResult(level, 't3', record, tamazightEnabled);

  if (level === '1ap') {
    return {
      isMasteryOnly: true,
      t1,
      t2,
      t3,
      annualAverage: null,
      postRemedialAverage: null,
      initialDecision: 'mastery_only',
      finalDecision: 'mastery_only',
      remedialSubjects: [],
      allSubjectAnnuals: [],
      hasRemedialScores: false,
      remedialEligible: false,
    };
  }

  const a1 = t1.average ?? 0;
  const a2 = t2.average ?? 0;
  const a3 = t3.average ?? 0;
  const annualAverage = round2((a1 + a2 + a3) / 3);

  const levelSubjects = getSubjectsForLevel(level, 't3', tamazightEnabled).filter(
    (s) => !record.exemptSubjectIds.includes(s.id)
  );

  const allSubjectAnnuals: PrimarySubjectAnnual[] = levelSubjects.map((s) => {
    const is3apEnglish = level === '3ap' && s.id === 'english';
    const s1 = is3apEnglish
      ? undefined
      : (getPrimarySubjectBreakdown(level, 't1', record, s.id).subjectAverage ?? 0);
    const s2 = getPrimarySubjectBreakdown(level, 't2', record, s.id).subjectAverage ?? 0;
    const s3 = getPrimarySubjectBreakdown(level, 't3', record, s.id).subjectAverage ?? 0;
    const vals = is3apEnglish ? [s2, s3] : [s1 ?? 0, s2, s3];
    const oldAnnual = round2(vals.reduce((x, y) => x + y, 0) / vals.length);

    const remRaw = record.remedialScores?.[s.id];
    const hasRem = typeof remRaw === 'number' && !Number.isNaN(remRaw);
    const remedialScore = hasRem ? Math.max(0, Math.min(10, remRaw)) : undefined;
    // Strict rule: replace subject annual average ONLY if remedial score is strictly higher
    const finalAnnual =
      remedialScore !== undefined ? round2(Math.max(oldAnnual, remedialScore)) : oldAnnual;

    return {
      subjectId: s.id,
      nameAr: s.nameAr,
      nameFr: s.nameFr,
      nameEn: s.nameEn,
      t1: s1,
      t2: s2,
      t3: s3,
      oldAnnual,
      remedialScore,
      finalAnnual,
      needsRemedial: oldAnnual < 5.0,
    };
  });

  const allowsRemedial = PRIMARY_LEVEL_META[level].allowsRemedial;
  const remedialEligible =
    allowsRemedial && annualAverage >= 4.5 && annualAverage < 5.0;

  let initialDecision: PrimaryDecision = 'retained';
  if (annualAverage >= 5.0) {
    initialDecision = 'promoted';
  } else if (remedialEligible) {
    initialDecision = 'remedial';
  } else {
    initialDecision = 'retained';
  }

  const remedialSubjects = remedialEligible
    ? allSubjectAnnuals.filter((s) => s.needsRemedial)
    : [];

  const hasRemedialScores = remedialSubjects.some(
    (s) => s.remedialScore !== undefined
  );

  let postRemedialAverage: number | null = null;
  let finalDecision: PrimaryDecision = initialDecision;

  if (remedialEligible && hasRemedialScores && allSubjectAnnuals.length > 0) {
    const sumFinal = allSubjectAnnuals.reduce((acc, s) => acc + s.finalAnnual, 0);
    postRemedialAverage = round2(sumFinal / allSubjectAnnuals.length);
    if (postRemedialAverage >= 5.0) {
      finalDecision = 'promoted_after_remedial';
    } else {
      finalDecision = 'retained';
    }
  }

  return {
    isMasteryOnly: false,
    t1,
    t2,
    t3,
    annualAverage,
    postRemedialAverage,
    initialDecision,
    finalDecision,
    remedialSubjects,
    allSubjectAnnuals,
    hasRemedialScores,
    remedialEligible,
  };
}

function seedDomainScoresFromCa(
  subjectId: string,
  caValue: number
): Record<string, number> | undefined {
  const defs = PRIMARY_SUBJECT_DOMAINS[subjectId];
  if (!defs || defs.length === 0) return undefined;
  const out: Record<string, number> = {};
  defs.forEach((d, idx) => {
    const offset = idx === 0 ? 0.25 : idx === 1 ? -0.25 : 0;
    out[d.id] = clamp10(round2(caValue + offset));
  });
  // Adjust last domain so exact mean matches caValue when possible
  if (defs.length >= 2) {
    const sumRest = defs
      .slice(0, defs.length - 1)
      .reduce((acc, d) => acc + out[d.id], 0);
    const needed = round2(caValue * defs.length - sumRest);
    if (needed >= 0 && needed <= 10) {
      out[defs[defs.length - 1].id] = needed;
    }
  }
  return out;
}

export const SMART_1AP_REMARKS = {
  excellent: 'نتائج ممتازة وتملك أقصى للموارد والكفاءات المستهدفة، واصل هذا التألق والاجتهاد.',
  good: 'نتائج جيدة وتملك مقبول لمعظم الكفاءات المستهدفة، واصل العمل لتحقيق الأفضل.',
  partial: 'تملك جزئي لبعض الموارد الأساسية، يحتاج إلى مزيد من التركيز والمرافقة لتثبيت مكتسباته.',
  limited: 'تملك محدود للموارد والكفاءات، يتطلب دعماً بيداغوجياً مستمراً ومتابعة دقيقة بالتنسيق مع الأولياء.',
} as const;

const SMART_1AP_REMARK_VALUES = new Set<string>(Object.values(SMART_1AP_REMARKS));

export function isSmart1APRemark(text?: string): boolean {
  if (!text) return true;
  return SMART_1AP_REMARK_VALUES.has(text.trim());
}

/**
 * Deterministic smart general remark generator for 1AP based on mastery ratings (أ، ب، ج، د)
 * across the 6 official subjects (arabic, math, islamic, art, music, pe).
 */
export function generateSmart1APRemark(
  mastery: Record<string, MasteryGrade> | undefined,
  exemptIds: string[] = []
): string {
  const coreIds = CORE_1AP_2AP_SUBJECTS.map((s) => s.id).filter(
    (id) => !exemptIds.includes(id)
  );
  if (coreIds.length === 0) return SMART_1AP_REMARKS.good;

  let countA = 0;
  let countB = 0;
  let countC = 0;
  let countD = 0;

  coreIds.forEach((id) => {
    const val = mastery?.[id] ?? 'أ';
    if (val === 'أ') countA += 1;
    else if (val === 'ب') countB += 1;
    else if (val === 'ج') countC += 1;
    else if (val === 'د') countD += 1;
  });

  const total = coreIds.length;
  // Majority د (limited mastery)
  if (
    countD >= Math.ceil(total / 2) ||
    (countD > 0 && countD >= countA && countD >= countB && countD >= countC)
  ) {
    return SMART_1AP_REMARKS.limited;
  }
  // Presence of ج or non-majority د (partial mastery)
  if (countC > 0 || countD > 0) {
    return SMART_1AP_REMARKS.partial;
  }
  // Majority أ (4 or more out of 6) with no ج/د
  if (countA / total >= 4 / 6) {
    return SMART_1AP_REMARKS.excellent;
  }
  // Mix of أ and ب (mostly ب, no ج/د)
  return SMART_1AP_REMARKS.good;
}

export function buildEmptyPrimaryEval(
  student: Student,
  level: PrimaryLevelCode
): PrimaryStudentEval {
  const defaultMastery: Record<string, MasteryGrade> = {};
  const defaultScores: Record<string, number> = {};
  const defaultCa: Record<string, number> = {};
  const defaultDomains: Record<string, Record<string, number>> = {};
  const defaultExam: Record<string, number> = {};
  getCurriculumForLevel(level, 't3', true).forEach((s) => {
    defaultMastery[s.id] = 'أ';
    defaultScores[s.id] = level === '1ap' ? 0 : 7;
    if (level !== '1ap') {
      if (s.assessmentMode === 'ca_and_exam' || s.assessmentMode === 'ca_only') {
        defaultCa[s.id] = 7;
      }
      if (s.assessmentMode === 'ca_and_exam' && s.domains.length > 0) {
        const seeded = seedDomainScoresFromCa(s.id, 7);
        if (seeded) defaultDomains[s.id] = seeded;
      }
      if (s.assessmentMode === 'ca_and_exam' || s.assessmentMode === 'exam_only') {
        defaultExam[s.id] = 7;
      }
    }
  });

  const cloneDomains = () => {
    const out: Record<string, Record<string, number>> = {};
    Object.entries(defaultDomains).forEach(([sid, map]) => {
      out[sid] = { ...map };
    });
    return out;
  };

  return {
    studentId: student.id,
    schoolId: student.schoolId,
    level,
    masteryByTerm: {
      t1: { ...defaultMastery },
      t2: { ...defaultMastery },
      t3: { ...defaultMastery },
    },
    scoresByTerm: {
      t1: { ...defaultScores },
      t2: { ...defaultScores },
      t3: { ...defaultScores },
    },
    caScoresByTerm: {
      t1: { ...defaultCa },
      t2: { ...defaultCa },
      t3: { ...defaultCa },
    },
    caDomainScoresByTerm: {
      t1: cloneDomains(),
      t2: cloneDomains(),
      t3: cloneDomains(),
    },
    examScoresByTerm: {
      t1: { ...defaultExam },
      t2: { ...defaultExam },
      t3: { ...defaultExam },
    },
    englishT1Remark:
      level === '3ap'
        ? 'بداية ممتازة في اكتشاف الحروف والمفردات الأساسية.'
        : undefined,
    absenceHoursByTerm: { t1: 0, t2: 0, t3: 0 },
    generalRemarkByTerm:
      level === '1ap'
        ? {
            t1: generateSmart1APRemark(defaultMastery),
            t2: generateSmart1APRemark(defaultMastery),
            t3: generateSmart1APRemark(defaultMastery),
          }
        : {
            t1: 'تلميذ مجتهد ومواظب، يواصل التقدم.',
            t2: 'مشاركة فعّالة ونتائج مشجعة.',
            t3: 'نهاية سنة موفقة بإذن الله.',
          },
    generalRemarkManualByTerm: {},
    exemptSubjectIds: [],
    remedialScores: {},
    competency5ap:
      level === '5ap'
        ? {
            statusAr: 'مكتسبات متمكّن منها (أقصى)',
            statusFr: 'Acquis maîtrisés (Niveau maximal)',
            statusEn: 'Competencies Mastered (Full)',
            masteredCount: 7,
            totalCount: 8,
            noteAr: 'أداء مميز في امتحان تقييم المكتسبات نهاية الطور الابتدائي.',
          }
        : undefined,
    publishedTerms: { t1: false, t2: false, t3: false },
    publishedFinal: false,
  };
}

export function buildInitialPrimaryEvals(
  students: Student[],
  classes?: ClassGroup[]
): Record<string, PrimaryStudentEval> {
  const map: Record<string, PrimaryStudentEval> = {};
  const classById = new Map<string, ClassGroup>();
  (classes ?? []).forEach((c) => classById.set(c.id, c));
  const levelCounter: Record<PrimaryLevelCode, number> = {
    '1ap': 0,
    '2ap': 0,
    '3ap': 0,
    '4ap': 0,
    '5ap': 0,
  };

  students.forEach((st) => {
    const cls = classById.get(st.classId);
    const detected =
      detectPrimaryLevelFromClass(cls) ??
      detectPrimaryLevelFromClass({
        educationLevelAr: st.educationLevelAr,
        educationLevelFr: st.educationLevelFr,
      });

    // Only build primary evaluations for actual primary-level students when classes are provided
    if (classes && !detected) return;
    const level: PrimaryLevelCode = detected ?? '1ap';
    const idxInLevel = levelCounter[level]++;
    const base = buildEmptyPrimaryEval(st, level);

    // Slight realistic variance across classmates
    const delta = idxInLevel === 0 ? 0 : idxInLevel === 1 ? -0.5 : 0.5;
    const adj = (v: number) => clamp10(round2(v + delta));

    if (level === '1ap') {
      base.masteryByTerm = {
        t1:
          idxInLevel === 0
            ? { arabic: 'أ', math: 'أ', islamic: 'أ', art: 'ب', music: 'أ', pe: 'أ' }
            : idxInLevel === 1
            ? { arabic: 'أ', math: 'ب', islamic: 'ب', art: 'ب', music: 'ب', pe: 'أ' }
            : { arabic: 'ب', math: 'ج', islamic: 'أ', art: 'ب', music: 'ب', pe: 'أ' },
        t2:
          idxInLevel === 0
            ? { arabic: 'أ', math: 'أ', islamic: 'أ', art: 'أ', music: 'أ', pe: 'أ' }
            : idxInLevel === 1
            ? { arabic: 'أ', math: 'ب', islamic: 'أ', art: 'ب', music: 'ب', pe: 'أ' }
            : { arabic: 'ب', math: 'ب', islamic: 'أ', art: 'ج', music: 'ب', pe: 'أ' },
        t3:
          idxInLevel === 0
            ? { arabic: 'أ', math: 'أ', islamic: 'أ', art: 'أ', music: 'ب', pe: 'أ' }
            : { arabic: 'أ', math: 'ب', islamic: 'أ', art: 'أ', music: 'ب', pe: 'أ' },
      };
      base.absenceHoursByTerm = { t1: idxInLevel === 0 ? 4 : 2, t2: 2, t3: 0 };
      base.generalRemarkByTerm = {
        t1: generateSmart1APRemark(base.masteryByTerm.t1),
        t2: generateSmart1APRemark(base.masteryByTerm.t2),
        t3: generateSmart1APRemark(base.masteryByTerm.t3),
      };
      base.generalRemarkManualByTerm = {};
      base.teacherSubmittedTerms = {
        t1: { submittedAt: '2026-12-20T10:15:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
        t2: { submittedAt: '2026-12-26T14:30:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
      };
      base.publishedTerms = { t1: true, t2: false, t3: false };
      base.publishedMetaByTerm = {
        t1: { publishedAt: '2026-12-22T09:00:00.000Z', publishedByAr: 'الإدارة', publishedByFr: 'Direction' },
      };
    } else if (level === '2ap') {
      base.scoresByTerm = {
        t1: { arabic: adj(7.5), math: adj(8.0), islamic: adj(8.5), art: adj(9.0), music: adj(8.5), pe: adj(9.0) },
        t2: { arabic: adj(8.0), math: adj(8.25), islamic: adj(8.5), art: adj(9.0), music: adj(8.0), pe: adj(9.0) },
        t3: { arabic: adj(8.5), math: adj(8.5), islamic: adj(9.0), art: adj(9.0), music: adj(8.5), pe: adj(9.5) },
      };
      base.teacherSubmittedTerms = {
        t1: { submittedAt: '2026-12-20T10:20:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
        t2: idxInLevel === 0 ? { submittedAt: '2026-12-27T11:00:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr } : undefined,
      };
      base.publishedTerms = { t1: true, t2: false, t3: false };
      base.publishedMetaByTerm = {
        t1: { publishedAt: '2026-12-22T09:05:00.000Z', publishedByAr: 'الإدارة', publishedByFr: 'Direction' },
      };
      base.publishedFinal = false;
    } else if (level === '3ap') {
      // First 3AP student is a realistic Remedial Exam candidate (Annual Average ~ 4.75 / 10)
      if (idxInLevel === 0) {
        base.scoresByTerm = {
          t1: { arabic: 4.0, math: 3.5, islamic: 5.5, civic: 5.0, science: 4.0, art: 6.5, music: 6.0, pe: 6.5 },
          t2: { arabic: 4.25, math: 3.75, islamic: 5.0, civic: 4.5, science: 4.0, art: 6.0, music: 5.5, pe: 6.0, english: 4.0 },
          t3: { arabic: 4.5, math: 4.0, islamic: 5.5, civic: 5.0, science: 4.25, art: 6.0, music: 6.0, pe: 6.0, english: 4.25 },
        };
      } else {
        base.scoresByTerm = {
          t1: { arabic: adj(7.0), math: adj(6.75), islamic: adj(8.0), civic: adj(7.5), science: adj(7.25), art: adj(8.5), music: adj(8.0), pe: adj(8.5) },
          t2: { arabic: adj(7.25), math: adj(7.0), islamic: adj(8.0), civic: adj(7.75), science: adj(7.5), art: adj(8.5), music: adj(8.0), pe: adj(8.5), english: adj(7.5) },
          t3: { arabic: adj(7.75), math: adj(7.5), islamic: adj(8.5), civic: adj(8.0), science: adj(7.75), art: adj(9.0), music: adj(8.5), pe: adj(9.0), english: adj(8.0) },
        };
      }
      base.englishT1Remark = 'مستحسن — يشارك بحماس في الترديد الشفهي للألفاظ (غير محتسبة رقمياً في ف1).';
      base.teacherSubmittedTerms = {
        t1: { submittedAt: '2026-12-21T09:40:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
        t2: { submittedAt: '2026-12-27T15:10:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
      };
      // First student published in T1 for inspection, second left unpublished to showcase "قيد المراجعة من طرف الإدارة"
      base.publishedTerms = { t1: idxInLevel === 0, t2: false, t3: false };
      if (idxInLevel === 0) {
        base.publishedMetaByTerm = {
          t1: { publishedAt: '2026-12-23T10:00:00.000Z', publishedByAr: 'الإدارة', publishedByFr: 'Direction' },
        };
      }
      base.publishedFinal = false;
    } else if (level === '4ap') {
      base.scoresByTerm = {
        t1: { arabic: adj(7.0), math: adj(6.5), french: adj(6.0), islamic: adj(8.0), civic: adj(7.5), history: adj(6.5), geography: adj(7.0), science: adj(6.5), art: adj(8.5), music: adj(8.0), pe: adj(9.0), tamazight: adj(7.5) },
        t2: { arabic: adj(7.25), math: adj(6.75), french: adj(6.5), islamic: adj(8.0), civic: adj(7.5), history: adj(7.0), geography: adj(7.0), science: adj(7.0), art: adj(8.5), music: adj(8.0), pe: adj(9.0), tamazight: adj(7.5) },
        t3: { arabic: adj(7.5), math: adj(7.25), french: adj(7.0), islamic: adj(8.5), civic: adj(8.0), history: adj(7.5), geography: adj(7.5), science: adj(7.25), art: adj(9.0), music: adj(8.5), pe: adj(9.0), tamazight: adj(8.0) },
      };
      base.teacherSubmittedTerms = {
        t1: { submittedAt: '2026-12-21T11:30:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
      };
      base.publishedTerms = { t1: true, t2: false, t3: false };
      base.publishedMetaByTerm = {
        t1: { publishedAt: '2026-12-23T14:00:00.000Z', publishedByAr: 'الإدارة', publishedByFr: 'Direction' },
      };
      base.publishedFinal = false;
    } else {
      // 5AP
      base.scoresByTerm = {
        t1: { arabic: adj(7.5), math: adj(7.25), french: adj(7.0), islamic: adj(8.5), civic: adj(8.0), history: adj(7.5), geography: adj(7.5), science: adj(7.75), art: adj(9.0), music: adj(8.5), pe: adj(9.0), tamazight: adj(7.5) },
        t2: { arabic: adj(7.75), math: adj(7.5), french: adj(7.25), islamic: adj(8.5), civic: adj(8.0), history: adj(7.75), geography: adj(8.0), science: adj(8.0), art: adj(9.0), music: adj(8.5), pe: adj(9.0), tamazight: adj(8.0) },
        t3: { arabic: adj(8.25), math: adj(8.0), french: adj(7.75), islamic: adj(9.0), civic: adj(8.5), history: adj(8.0), geography: adj(8.25), science: adj(8.5), art: adj(9.5), music: adj(9.0), pe: adj(9.5), tamazight: adj(8.25) },
      };
      base.teacherSubmittedTerms = {
        t1: { submittedAt: '2026-12-21T12:00:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
        t2: { submittedAt: '2026-12-27T16:00:00.000Z', submittedByAr: cls?.teacherAr, submittedByFr: cls?.teacherFr },
      };
      base.publishedTerms = { t1: true, t2: false, t3: false };
      base.publishedMetaByTerm = {
        t1: { publishedAt: '2026-12-23T16:00:00.000Z', publishedByAr: 'الإدارة', publishedByFr: 'Direction' },
      };
      base.publishedFinal = false;
    }

    if (level !== '1ap') {
      const caMap: Record<TermKey, Record<string, number>> = { t1: {}, t2: {}, t3: {} };
      const domainMap: Record<TermKey, Record<string, Record<string, number>>> = {
        t1: {},
        t2: {},
        t3: {},
      };
      const examMap: Record<TermKey, Record<string, number>> = { t1: {}, t2: {}, t3: {} };
      (['t1', 't2', 't3'] as TermKey[]).forEach((tKey) => {
        Object.entries(base.scoresByTerm[tKey]).forEach(([subjId, avg]) => {
          const mode = getPrimarySubjectAssessmentMode(level, tKey, subjId);
          if (mode === 'exam_only') {
            examMap[tKey][subjId] = avg;
          } else if (mode === 'ca_only') {
            caMap[tKey][subjId] = avg;
          } else if (mode === 'ca_and_exam') {
            const ca = clamp10(round2(Math.min(10, avg + 0.5)));
            const exam = clamp10(round2(avg * 2 - ca));
            caMap[tKey][subjId] = ca;
            examMap[tKey][subjId] = exam;
            const doms = seedDomainScoresFromCa(subjId, ca);
            if (doms) domainMap[tKey][subjId] = doms;
            base.scoresByTerm[tKey][subjId] = round2((ca + exam) / 2);
          }
        });
      });
      base.caScoresByTerm = caMap;
      base.caDomainScoresByTerm = domainMap;
      base.examScoresByTerm = examMap;
    }

    map[st.id] = base;
  });

  return map;
}
