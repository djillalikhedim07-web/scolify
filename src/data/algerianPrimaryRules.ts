import type {
  MasteryGrade,
  PrimaryAssessmentMode,
  PrimaryDecision,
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
    arabicFieldT1: 'اللغة العربية (الكتابة والإملاء)',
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
  const caRaw = record.caScoresByTerm?.[term]?.[subjectId];
  const examRaw = record.examScoresByTerm?.[term]?.[subjectId];
  const caScore =
    typeof caRaw === 'number' && !Number.isNaN(caRaw) ? clamp10(caRaw) : fallback;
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

export function buildEmptyPrimaryEval(
  student: Student,
  level: PrimaryLevelCode
): PrimaryStudentEval {
  const defaultMastery: Record<string, MasteryGrade> = {};
  const defaultScores: Record<string, number> = {};
  const defaultCa: Record<string, number> = {};
  const defaultExam: Record<string, number> = {};
  getSubjectsForLevel(level, 't3', false).forEach((s) => {
    defaultMastery[s.id] = 'أ';
    defaultScores[s.id] = level === '1ap' ? 0 : 7;
    if (level !== '1ap') {
      const mode = getPrimarySubjectAssessmentMode(level, 't3', s.id);
      if (mode === 'ca_and_exam' || mode === 'ca_only') {
        defaultCa[s.id] = 7;
      }
      if (mode === 'ca_and_exam' || mode === 'exam_only') {
        defaultExam[s.id] = 7;
      }
    }
  });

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
    generalRemarkByTerm: {
      t1: 'تلميذ مجتهد ومواظب، يواصل التقدم.',
      t2: 'مشاركة فعّالة ونتائج مشجعة.',
      t3: 'نهاية سنة موفقة بإذن الله.',
    },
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
    publishedTerms: { t1: true, t2: true, t3: false },
    publishedFinal: false,
  };
}

export function buildInitialPrimaryEvals(
  students: Student[]
): Record<string, PrimaryStudentEval> {
  const map: Record<string, PrimaryStudentEval> = {};
  const levelCycle: PrimaryLevelCode[] = ['1ap', '2ap', '3ap', '4ap', '5ap'];

  students.forEach((st, idx) => {
    const level = levelCycle[idx % levelCycle.length];
    const base = buildEmptyPrimaryEval(st, level);

    if (level === '1ap') {
      base.masteryByTerm = {
        t1: { arabic: 'أ', math: 'أ', islamic: 'أ', art: 'ب', music: 'أ', pe: 'أ' },
        t2: { arabic: 'أ', math: 'ب', islamic: 'أ', art: 'أ', music: 'أ', pe: 'أ' },
        t3: { arabic: 'أ', math: 'أ', islamic: 'أ', art: 'أ', music: 'ب', pe: 'أ' },
      };
      base.absenceHoursByTerm = { t1: 4, t2: 2, t3: 0 };
      base.generalRemarkByTerm = {
        t1: 'تلميذ(ة) نشيط(ة) ومتفاعل(ة) بإيجابية مع جميع الأنشطة الصفية.',
        t2: 'تحسن ملحوظ في القراءة والعد والحساب الذهني.',
        t3: 'تملّك ممتاز للمكتسبات الأساسية للطور الأول.',
      };
      base.publishedTerms = { t1: true, t2: true, t3: true };
    } else if (level === '2ap') {
      base.scoresByTerm = {
        t1: { arabic: 7.5, math: 8.0, islamic: 8.5, art: 9.0, music: 8.5, pe: 9.0 },
        t2: { arabic: 8.0, math: 8.25, islamic: 8.5, art: 9.0, music: 8.0, pe: 9.0 },
        t3: { arabic: 8.5, math: 8.5, islamic: 9.0, art: 9.0, music: 8.5, pe: 9.5 },
      };
      base.publishedTerms = { t1: true, t2: true, t3: true };
      base.publishedFinal = true;
    } else if (level === '3ap') {
      // Seed realistic Remedial Exam candidate (Annual Average ~ 4.75 / 10)
      base.scoresByTerm = {
        t1: { arabic: 4.0, math: 3.5, islamic: 5.5, civic: 5.0, science: 4.0, art: 6.5, music: 6.0, pe: 6.5 },
        t2: { arabic: 4.25, math: 3.75, islamic: 5.0, civic: 4.5, science: 4.0, art: 6.0, music: 5.5, pe: 6.0, english: 4.0 },
        t3: { arabic: 4.5, math: 4.0, islamic: 5.5, civic: 5.0, science: 4.25, art: 6.0, music: 6.0, pe: 6.0, english: 4.25 },
      };
      base.englishT1Remark = 'مستحسن — يشارك بحماس في الترديد الشفهي للألفاظ (غير محتسبة رقمياً في ف1).';
      base.publishedTerms = { t1: true, t2: true, t3: true };
      base.publishedFinal = true;
    } else if (level === '4ap') {
      base.scoresByTerm = {
        t1: { arabic: 7.0, math: 6.5, french: 6.0, islamic: 8.0, civic: 7.5, history: 6.5, geography: 7.0, science: 6.5, art: 8.5, music: 8.0, pe: 9.0, tamazight: 7.5 },
        t2: { arabic: 7.25, math: 6.75, french: 6.5, islamic: 8.0, civic: 7.5, history: 7.0, geography: 7.0, science: 7.0, art: 8.5, music: 8.0, pe: 9.0, tamazight: 7.5 },
        t3: { arabic: 7.5, math: 7.25, french: 7.0, islamic: 8.5, civic: 8.0, history: 7.5, geography: 7.5, science: 7.25, art: 9.0, music: 8.5, pe: 9.0, tamazight: 8.0 },
      };
      base.publishedTerms = { t1: true, t2: true, t3: true };
      base.publishedFinal = true;
    } else {
      // 5AP
      base.scoresByTerm = {
        t1: { arabic: 7.5, math: 7.25, french: 7.0, islamic: 8.5, civic: 8.0, history: 7.5, geography: 7.5, science: 7.75, art: 9.0, music: 8.5, pe: 9.0, tamazight: 7.5 },
        t2: { arabic: 7.75, math: 7.5, french: 7.25, islamic: 8.5, civic: 8.0, history: 7.75, geography: 8.0, science: 8.0, art: 9.0, music: 8.5, pe: 9.0, tamazight: 8.0 },
        t3: { arabic: 8.25, math: 8.0, french: 7.75, islamic: 9.0, civic: 8.5, history: 8.0, geography: 8.25, science: 8.5, art: 9.5, music: 9.0, pe: 9.5, tamazight: 8.25 },
      };
      base.publishedTerms = { t1: true, t2: true, t3: true };
      base.publishedFinal = true;
    }

    if (level !== '1ap') {
      const caMap: Record<TermKey, Record<string, number>> = { t1: {}, t2: {}, t3: {} };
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
            base.scoresByTerm[tKey][subjId] = round2((ca + exam) / 2);
          }
        });
      });
      base.caScoresByTerm = caMap;
      base.examScoresByTerm = examMap;
    }

    map[st.id] = base;
  });

  return map;
}
