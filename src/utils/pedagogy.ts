import type {
  AttachmentFormat,
  CurriculumSubject,
  EvaluationMode,
  GradeEntry,
  QualitativeRating,
  SubjectExemption,
} from '../types';

export const EVALUATION_MODE_META: Record<
  EvaluationMode,
  { ar: string; fr: string; en: string; shortAr: string; shortFr: string; maxScore?: number }
> = {
  numeric20: {
    ar: 'علامة عددية (/20)',
    fr: 'Note chiffrée (/20)',
    en: 'Numeric grade (/20)',
    shortAr: '/20',
    shortFr: '/20',
    maxScore: 20,
  },
  numeric10: {
    ar: 'علامة عددية (/10)',
    fr: 'Note chiffrée (/10)',
    en: 'Numeric grade (/10)',
    shortAr: '/10',
    shortFr: '/10',
    maxScore: 10,
  },
  qualitative: {
    ar: 'تقييم وصفي / مهارات',
    fr: 'Évaluation qualitative',
    en: 'Qualitative skills',
    shortAr: 'وصفي',
    shortFr: 'Qualitatif',
  },
};

export const QUALITATIVE_META: Record<
  QualitativeRating,
  { ar: string; fr: string; en: string; badgeClass: string }
> = {
  excellent: {
    ar: 'ممتاز',
    fr: 'Excellent',
    en: 'Excellent',
    badgeClass: 'bg-[#0D9488]/15 text-[#0F766E] border border-[#0D9488]/30',
  },
  very_good: {
    ar: 'جيد جداً',
    fr: 'Très bien',
    en: 'Very Good',
    badgeClass: 'bg-[#1E3A8A]/10 text-[#1E3A8A] border border-[#1E3A8A]/25',
  },
  developing: {
    ar: 'في طور الاكتساب',
    fr: "En cours d'acquisition",
    en: 'Developing',
    badgeClass: 'bg-[#F59E0B]/18 text-[#92400E] border border-[#F59E0B]/35',
  },
};

export interface ComputedReportRow {
  subject: CurriculumSubject;
  entry?: GradeEntry;
  exemption?: SubjectExemption;
  scoreOutOf20?: number;
  weightedOutOf20?: number;
}

export interface ComputedReportCard {
  rows: ComputedReportRow[];
  totalCoeff: number;
  nominalCoeff: number;
  weightedSum: number;
  average: number; // out of 20
  hasNumeric: boolean;
  exemptCount: number;
  qualitativeCount: number;
}

export function computeReportCard(
  subjects: CurriculumSubject[],
  studentEntries: Record<string, GradeEntry> | undefined,
  studentExemptions: SubjectExemption[]
): ComputedReportCard {
  const ordered = [...subjects].sort((a, b) => a.order - b.order);
  const exemptMap = new Map(studentExemptions.map((e) => [e.subjectId, e]));

  let totalCoeff = 0;
  let nominalCoeff = 0;
  let weightedSum = 0;
  let hasNumeric = false;
  let exemptCount = 0;
  let qualitativeCount = 0;

  const rows: ComputedReportRow[] = ordered.map((subject) => {
    const exemption = exemptMap.get(subject.id);
    const entry = studentEntries?.[subject.id];

    if (subject.evaluationMode !== 'qualitative') {
      nominalCoeff += subject.coefficient;
    } else {
      qualitativeCount += 1;
    }

    if (exemption) {
      exemptCount += 1;
      return { subject, entry, exemption };
    }

    if (subject.evaluationMode === 'qualitative') {
      return { subject, entry };
    }

    if (entry && typeof entry.score === 'number' && !Number.isNaN(entry.score)) {
      hasNumeric = true;
      const max = subject.evaluationMode === 'numeric10' ? 10 : 20;
      const clamped = Math.max(0, Math.min(max, entry.score));
      const normalized = subject.evaluationMode === 'numeric10' ? clamped * 2 : clamped;
      const weighted = normalized * subject.coefficient;
      totalCoeff += subject.coefficient;
      weightedSum += weighted;
      return {
        subject,
        entry: { ...entry, score: clamped },
        scoreOutOf20: normalized,
        weightedOutOf20: weighted,
      };
    }

    return { subject, entry };
  });

  const rawAvg = totalCoeff > 0 ? weightedSum / totalCoeff : 0;
  return {
    rows,
    totalCoeff,
    nominalCoeff,
    weightedSum,
    average: Math.round((rawAvg + Number.EPSILON) * 100) / 100,
    hasNumeric,
    exemptCount,
    qualitativeCount,
  };
}

export function getAppreciation(
  average: number,
  lang: 'ar' | 'fr' | 'en',
  hasNumeric: boolean
): string {
  if (!hasNumeric) {
    return lang === 'ar'
      ? 'تقييم نوعي — أداء تربوي ممتاز'
      : lang === 'en'
      ? 'Qualitative evaluation — Very satisfactory'
      : 'Évaluation qualitative — Très satisfaisant';
  }
  if (average >= 17) {
    return lang === 'ar'
      ? 'لوحة شرف — ممتاز جداً'
      : lang === 'en'
      ? 'Honor Roll — Excellent'
      : "Tableau d'honneur — Excellent";
  }
  if (average >= 15) {
    return lang === 'ar'
      ? 'تشجيع — جيد جداً'
      : lang === 'en'
      ? 'Encouragement — Very Good'
      : 'Encouragements — Très bien';
  }
  if (average >= 12) {
    return lang === 'ar'
      ? 'حسن — يواصل الاجتهاد'
      : lang === 'en'
      ? 'Good — Keep progressing'
      : 'Bien — Peut encore progresser';
  }
  return lang === 'ar'
    ? 'متوسط — يحتاج متابعة'
    : lang === 'en'
    ? 'Fair — Needs support'
    : 'Passable — À consolider';
}

export const TERM_META: Record<
  't1' | 't2' | 't3',
  { ar: string; fr: string; en: string; shortAr: string; shortFr: string }
> = {
  t1: { ar: 'الفصل الأول', fr: 'Trimestre 1', en: 'Term 1', shortAr: 'ف 1', shortFr: 'T1' },
  t2: { ar: 'الفصل الثاني', fr: 'Trimestre 2', en: 'Term 2', shortAr: 'ف 2', shortFr: 'T2' },
  t3: { ar: 'الفصل الثالث', fr: 'Trimestre 3', en: 'Term 3', shortAr: 'ف 3', shortFr: 'T3' },
};

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

export function computeAnnualSummary(
  t1: ComputedReportCard,
  t2: ComputedReportCard,
  t3: ComputedReportCard
): {
  annualAverage: number;
  hasNumeric: boolean;
  t1Avg: number;
  t2Avg: number;
  t3Avg: number;
  promoted: boolean;
  termsWithData: number;
  isCompleteYear: boolean;
} {
  const t1Avg = t1.hasNumeric ? round2(t1.average) : 0;
  const t2Avg = t2.hasNumeric ? round2(t2.average) : 0;
  const t3Avg = t3.hasNumeric ? round2(t3.average) : 0;

  const activeAvgs: number[] = [];
  if (t1.hasNumeric) activeAvgs.push(t1Avg);
  if (t2.hasNumeric) activeAvgs.push(t2Avg);
  if (t3.hasNumeric) activeAvgs.push(t3Avg);

  const isCompleteYear = activeAvgs.length === 3;
  // Strict Algerian Annual Average formula: (Term1_Avg + Term2_Avg + Term3_Avg) / 3
  const annualAverage = isCompleteYear
    ? round2((t1Avg + t2Avg + t3Avg) / 3)
    : activeAvgs.length > 0
    ? round2(activeAvgs.reduce((a, b) => a + b, 0) / activeAvgs.length)
    : 0;

  return {
    annualAverage,
    hasNumeric: activeAvgs.length > 0,
    t1Avg,
    t2Avg,
    t3Avg,
    promoted: activeAvgs.length > 0 && annualAverage >= 10,
    termsWithData: activeAvgs.length,
    isCompleteYear,
  };
}

export function detectAttachmentFormat(file: { name: string; type?: string }): AttachmentFormat {
  const mime = (file.type || '').toLowerCase();
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  if (mime.includes('pdf') || ext === 'pdf') return 'pdf';
  if (mime.startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp', 'gif'].includes(ext)) {
    return 'image';
  }
  if (
    mime.includes('word') ||
    mime.includes('document') ||
    ['doc', 'docx', 'odt', 'rtf'].includes(ext)
  ) {
    return 'docx';
  }
  if (mime.startsWith('audio/') || ['mp3', 'wav', 'm4a', 'ogg', 'aac'].includes(ext)) {
    return 'audio';
  }
  if (mime.startsWith('video/') || ['mp4', 'webm', 'mov'].includes(ext)) {
    return 'video';
  }
  return 'pdf';
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}
