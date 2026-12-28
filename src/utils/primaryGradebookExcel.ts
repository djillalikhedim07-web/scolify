import * as XLSX from 'xlsx';
import type {
  ClassGroup,
  Language,
  MasteryGrade,
  PrimaryAssessmentMode,
  PrimaryLevelCode,
  PrimaryStudentEval,
  School,
  Student,
  TermKey,
} from '../types';
import {
  buildEmptyPrimaryEval,
  computePrimaryAnnualOutcome,
  computePrimaryTermResult,
  DECISION_META,
  generateSmart1APRemark,
  getPrimarySubjectBreakdown,
  getSubjectsForLevel,
  PRIMARY_LEVEL_META,
  getSubjectDomainsForLevel,
  round2,
} from '../data/algerianPrimaryRules';
import { TERM_META } from './pedagogy';

export type GradebookColumnKind =
  | 'meta_id'
  | 'meta_name'
  | 'mastery'
  | 'domain'
  | 'ca'
  | 'exam'
  | 'remark_subject'
  | 'absence'
  | 'remark_general'
  | 'calc_ca_avg'
  | 'calc_subj_avg'
  | 'calc_total'
  | 'calc_denom'
  | 'calc_term_avg'
  | 'calc_rank'
  | 'calc_annual_avg'
  | 'calc_decision'
  | 'calc_status';

export interface GradebookExcelColumn {
  key: string;
  header: string;
  shortLabel: string;
  kind: GradebookColumnKind;
  subjectId?: string;
  domainId?: string;
  subjectMode?: PrimaryAssessmentMode;
  subjectName?: string;
  width: number;
}

export interface GradebookExcelContext {
  school: School;
  classGroup?: ClassGroup;
  level: PrimaryLevelCode;
  term: TermKey;
  students: Student[];
  primaryEvals: Record<string, PrimaryStudentEval>;
  tamazightEnabled: boolean;
  lang: Language;
}

export interface ParsedCellIssue {
  columnKey: string;
  label: string;
  rawValue: string;
  reason: string;
}

export interface ParsedStudentImportRow {
  rowIndex: number; // 1-based Excel row (data row)
  student: Student | null;
  matchedBy: 'code' | 'id' | 'name' | 'none';
  rawStudentId: string;
  rawStudentName: string;
  masteryUpdates: Record<string, MasteryGrade>;
  domainUpdates: Record<string, Record<string, number>>; // subjectId -> domainId -> score
  caUpdates: Record<string, number>; // subjectId -> score (for ca_only)
  examUpdates: Record<string, number>; // subjectId -> score
  subjectRemarkUpdates: Record<string, string>;
  absenceHours?: number;
  generalRemark?: string;
  validScoreCount: number;
  issues: ParsedCellIssue[];
  previewEval: PrimaryStudentEval | null;
  oldTermAvg: number | null;
  newTermAvg: number | null;
  newAnnualAvg: number | null;
  newDecisionAr?: string;
  newDecisionFr?: string;
  newDecisionEn?: string;
  status: 'valid' | 'warning' | 'unmatched';
}

export interface ParsedGradebookImportResult {
  fileName: string;
  sheetName: string;
  columns: GradebookExcelColumn[];
  rows: ParsedStudentImportRow[];
  matchedColumnsCount: number;
  validRowsCount: number;
  warningRowsCount: number;
  unmatchedRowsCount: number;
  totalIssuesCount: number;
  totalValidScoresCount: number;
  fatalError?: string;
}

const ARABIC_DIGITS_MAP: Record<string, string> = {
  '٠': '0',
  '١': '1',
  '٢': '2',
  '٣': '3',
  '٤': '4',
  '٥': '5',
  '٦': '6',
  '٧': '7',
  '٨': '8',
  '٩': '9',
  '۰': '0',
  '۱': '1',
  '۲': '2',
  '۳': '3',
  '۴': '4',
  '۵': '5',
  '۶': '6',
  '۷': '7',
  '۸': '8',
  '۹': '9',
};

function normalizeDigits(raw: string): string {
  return raw
    .trim()
    .replace(/[٠-٩۰-۹]/g, (ch) => ARABIC_DIGITS_MAP[ch] ?? ch)
    .replace(/[،,]/g, '.');
}

function normalizeTextForMatch(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .replace(/[\[\]\(\)\-_:\/\\|]+/g, ' ')
    .trim();
}

function sanitizeFileSegment(raw: string): string {
  return raw
    .trim()
    .replace(/[<>:"/\\|?*\x00-\x1F]+/g, '-')
    .replace(/\s+/g, '_')
    .slice(0, 48);
}

function getStudentCode(st: Student): string {
  return (st.schoolIdCode || st.id).trim();
}

function getSubjectLabel(
  subject: { displayNameAr: string; nameFr: string; nameEn: string },
  lang: Language
): string {
  return lang === 'ar' ? subject.displayNameAr : lang === 'en' ? subject.nameEn : subject.nameFr;
}

function getDomainShortLabel(
  domain: { nameAr: string; nameFr: string; nameEn: string },
  index: number,
  lang: Language
): string {
  const full = lang === 'ar' ? domain.nameAr : lang === 'en' ? domain.nameEn : domain.nameFr;
  const firstPart = full.split(/[،,&]/)[0].trim();
  const code = lang === 'ar' ? `م${index + 1}` : `D${index + 1}`;
  return `${code} (${firstPart})`;
}

/**
 * Generates exact level- & trimester-specific column definitions for template/import/export.
 */
export function buildGradebookColumns(
  level: PrimaryLevelCode,
  term: TermKey,
  tamazightEnabled: boolean,
  lang: Language,
  includeComputed: boolean
): GradebookExcelColumn[] {
  const subjects = getSubjectsForLevel(level, term, tamazightEnabled);
  const cols: GradebookExcelColumn[] = [
    {
      key: 'student_code',
      header:
        lang === 'ar'
          ? 'رقم التلميذ [student_code]'
          : lang === 'en'
          ? 'Student ID [student_code]'
          : 'ID Élève [student_code]',
      shortLabel: lang === 'ar' ? 'رقم التلميذ' : lang === 'en' ? 'ID' : 'ID Élève',
      kind: 'meta_id',
      width: 20,
    },
    {
      key: 'full_name',
      header:
        lang === 'ar'
          ? 'الاسم واللقب [full_name]'
          : lang === 'en'
          ? 'Full Name [full_name]'
          : 'Nom & Prénom [full_name]',
      shortLabel: lang === 'ar' ? 'التلميذ' : lang === 'en' ? 'Student' : 'Élève',
      kind: 'meta_name',
      width: 28,
    },
  ];

  if (level === '1ap') {
    subjects.forEach((subj) => {
      const sLabel = getSubjectLabel(subj, lang);
      const key = `mastery:${subj.id}`;
      cols.push({
        key,
        header: includeComputed ? sLabel : `${sLabel} [${key}]`,
        shortLabel: sLabel,
        kind: 'mastery',
        subjectId: subj.id,
        subjectMode: subj.assessmentMode,
        subjectName: sLabel,
        width: 18,
      });
    });

    cols.push({
      key: 'absence_hours',
      header: includeComputed
        ? lang === 'ar'
          ? 'غياب (ساعات)'
          : lang === 'en'
          ? 'Absences (hrs)'
          : 'Absences (h)'
        : lang === 'ar'
        ? 'غياب (س) [absence_hours]'
        : lang === 'en'
        ? 'Absences (hrs) [absence_hours]'
        : 'Absences (h) [absence_hours]',
      shortLabel: lang === 'ar' ? 'غياب (س)' : 'Abs (h)',
      kind: 'absence',
      width: 14,
    });

    cols.push({
      key: 'general_remark',
      header: includeComputed
        ? lang === 'ar'
          ? 'الملاحظة العامة'
          : lang === 'en'
          ? 'General Remark'
          : 'Remarque générale'
        : lang === 'ar'
        ? 'الملاحظة العامة [general_remark]'
        : lang === 'en'
        ? 'General Remark [general_remark]'
        : 'Remarque générale [general_remark]',
      shortLabel: lang === 'ar' ? 'الملاحظة' : lang === 'en' ? 'Remark' : 'Remarque',
      kind: 'remark_general',
      width: 34,
    });

    return cols;
  }

  // 2AP – 5AP structured columns matching CA sub-domains & exact assessment rules
  subjects.forEach((subj) => {
    const sLabel = getSubjectLabel(subj, lang);

    if (subj.isDescriptiveOnly || subj.assessmentMode === 'descriptive_only') {
      const key = `remark:${subj.id}`;
      cols.push({
        key,
        header: includeComputed
          ? `${sLabel} (${lang === 'ar' ? 'ملاحظة وصفية' : lang === 'en' ? 'Descriptive' : 'Descriptif'})`
          : `${sLabel} - ${lang === 'ar' ? 'وصفي' : 'Desc'} [${key}]`,
        shortLabel: `${sLabel} (Desc)`,
        kind: 'remark_subject',
        subjectId: subj.id,
        subjectMode: subj.assessmentMode,
        subjectName: sLabel,
        width: 28,
      });
      return;
    }

    if (subj.assessmentMode === 'ca_and_exam') {
      const domains = getSubjectDomainsForLevel(level, subj.id);
      domains.forEach((dom, idx) => {
        const key = `domain:${subj.id}:${dom.id}`;
        const dShort = getDomainShortLabel(dom, idx, lang);
        cols.push({
          key,
          header: includeComputed ? `${sLabel} — ${dShort}` : `${sLabel} — ${dShort} [${key}]`,
          shortLabel: `${sLabel} · ${lang === 'ar' ? `م${idx + 1}` : `D${idx + 1}`}`,
          kind: 'domain',
          subjectId: subj.id,
          domainId: dom.id,
          subjectMode: subj.assessmentMode,
          subjectName: sLabel,
          width: 20,
        });
      });

      if (includeComputed) {
        cols.push({
          key: `ca_avg:${subj.id}`,
          header:
            lang === 'ar'
              ? `${sLabel} — معدل التقويم`
              : lang === 'en'
              ? `${sLabel} — CA Avg`
              : `${sLabel} — Moy. CC`,
          shortLabel: `${sLabel} CC`,
          kind: 'calc_ca_avg',
          subjectId: subj.id,
          subjectMode: subj.assessmentMode,
          subjectName: sLabel,
          width: 17,
        });
      }

      const examKey = `exam:${subj.id}`;
      cols.push({
        key: examKey,
        header: includeComputed
          ? `${sLabel} — ${lang === 'ar' ? 'الاختبار' : lang === 'en' ? 'Exam' : 'Examen'}`
          : `${sLabel} — ${lang === 'ar' ? 'الاختبار' : lang === 'en' ? 'Exam' : 'Examen'} [${examKey}]`,
        shortLabel: `${sLabel} · ${lang === 'ar' ? 'اختبار' : 'Exam'}`,
        kind: 'exam',
        subjectId: subj.id,
        subjectMode: subj.assessmentMode,
        subjectName: sLabel,
        width: 17,
      });

      if (includeComputed) {
        cols.push({
          key: `subj_avg:${subj.id}`,
          header:
            lang === 'ar'
              ? `${sLabel} — المعدل`
              : lang === 'en'
              ? `${sLabel} — Average`
              : `${sLabel} — Moyenne`,
          shortLabel: `${sLabel} Moy`,
          kind: 'calc_subj_avg',
          subjectId: subj.id,
          subjectMode: subj.assessmentMode,
          subjectName: sLabel,
          width: 16,
        });
      }
      return;
    }

    if (subj.assessmentMode === 'ca_only') {
      const caKey = `ca:${subj.id}`;
      cols.push({
        key: caKey,
        header: includeComputed
          ? `${sLabel} — ${lang === 'ar' ? 'تقويم مستمر فقط' : lang === 'en' ? 'CA only' : 'CC seul'}`
          : `${sLabel} — ${lang === 'ar' ? 'تقويم مستمر' : lang === 'en' ? 'CA' : 'CC'} [${caKey}]`,
        shortLabel: `${sLabel} · ${lang === 'ar' ? 'تقويم' : 'CA'}`,
        kind: 'ca',
        subjectId: subj.id,
        subjectMode: subj.assessmentMode,
        subjectName: sLabel,
        width: 18,
      });
      if (includeComputed) {
        cols.push({
          key: `subj_avg:${subj.id}`,
          header: `${sLabel} — ${lang === 'ar' ? 'المعدل' : lang === 'en' ? 'Avg' : 'Moy'}`,
          shortLabel: `${sLabel} Moy`,
          kind: 'calc_subj_avg',
          subjectId: subj.id,
          subjectMode: subj.assessmentMode,
          subjectName: sLabel,
          width: 15,
        });
      }
      return;
    }

    // exam_only (5 Core Knowledge Subjects: Islamic, Civic, History, Geography, Science)
    const examKey = `exam:${subj.id}`;
    cols.push({
      key: examKey,
      header: includeComputed
        ? `${sLabel} — ${lang === 'ar' ? 'اختبار فقط' : lang === 'en' ? 'Exam only' : 'Examen seul'}`
        : `${sLabel} — ${lang === 'ar' ? 'اختبار فقط' : lang === 'en' ? 'Exam only' : 'Examen seul'} [${examKey}]`,
      shortLabel: `${sLabel} · ${lang === 'ar' ? 'اختبار' : 'Exam'}`,
      kind: 'exam',
      subjectId: subj.id,
      subjectMode: subj.assessmentMode,
      subjectName: sLabel,
      width: 18,
    });
    if (includeComputed) {
      cols.push({
        key: `subj_avg:${subj.id}`,
        header: `${sLabel} — ${lang === 'ar' ? 'المعدل' : lang === 'en' ? 'Avg' : 'Moy'}`,
        shortLabel: `${sLabel} Moy`,
        kind: 'calc_subj_avg',
        subjectId: subj.id,
        subjectMode: subj.assessmentMode,
        subjectName: sLabel,
        width: 15,
      });
    }
  });

  if (includeComputed) {
    cols.push(
      {
        key: 'total_sum',
        header: lang === 'ar' ? 'مجموع النقاط' : lang === 'en' ? 'Total Sum' : 'Total',
        shortLabel: lang === 'ar' ? 'المجموع' : 'Total',
        kind: 'calc_total',
        width: 15,
      },
      {
        key: 'denominator',
        header: lang === 'ar' ? 'القاسم (عدد المواد)' : lang === 'en' ? 'Divisor' : 'Diviseur',
        shortLabel: lang === 'ar' ? 'القاسم' : 'Div.',
        kind: 'calc_denom',
        width: 14,
      },
      {
        key: 'term_avg',
        header:
          lang === 'ar'
            ? `المعدل الفصلي ${TERM_META[term].shortAr} (/10)`
            : lang === 'en'
            ? `Term Avg ${TERM_META[term].en} (/10)`
            : `Moy. ${TERM_META[term].shortFr} (/10)`,
        shortLabel: lang === 'ar' ? 'المعدل الفصلي' : 'Term Avg',
        kind: 'calc_term_avg',
        width: 19,
      },
      {
        key: 'rank',
        header: lang === 'ar' ? 'الترتيب' : lang === 'en' ? 'Rank' : 'Rang',
        shortLabel: lang === 'ar' ? 'الترتيب' : 'Rank',
        kind: 'calc_rank',
        width: 11,
      }
    );

    if (term === 't3') {
      cols.push(
        {
          key: 'annual_avg',
          header: lang === 'ar' ? 'المعدل السنوي (/10)' : lang === 'en' ? 'Annual Avg (/10)' : 'Moy. Annuelle (/10)',
          shortLabel: lang === 'ar' ? 'السنوي' : 'Annual',
          kind: 'calc_annual_avg',
          width: 18,
        },
        {
          key: 'decision',
          header: lang === 'ar' ? 'قرار نهاية السنة' : lang === 'en' ? 'Promotion Decision' : 'Décision annuelle',
          shortLabel: lang === 'ar' ? 'القرار' : 'Decision',
          kind: 'calc_decision',
          width: 24,
        }
      );
    }

    cols.push(
      {
        key: 'status',
        header: lang === 'ar' ? 'حالة النشر' : lang === 'en' ? 'Publish Status' : 'Statut',
        shortLabel: lang === 'ar' ? 'الحالة' : 'Status',
        kind: 'calc_status',
        width: 16,
      },
      {
        key: 'general_remark',
        header: lang === 'ar' ? 'الملاحظة العامة' : lang === 'en' ? 'General Remark' : 'Remarque générale',
        shortLabel: lang === 'ar' ? 'الملاحظة' : 'Remark',
        kind: 'remark_general',
        width: 30,
      }
    );
  } else {
    cols.push({
      key: 'general_remark',
      header:
        lang === 'ar'
          ? 'الملاحظة العامة [general_remark]'
          : lang === 'en'
          ? 'General Remark [general_remark]'
          : 'Remarque générale [general_remark]',
      shortLabel: lang === 'ar' ? 'الملاحظة' : 'Remark',
      kind: 'remark_general',
      width: 30,
    });
  }

  return cols;
}

/**
 * A. Download Pre-Filled Class Template (.xlsx)
 */
export function downloadPrimaryGradebookTemplate(ctx: GradebookExcelContext): string {
  const { school, classGroup, level, term, students, primaryEvals, tamazightEnabled, lang } = ctx;
  const cols = buildGradebookColumns(level, term, tamazightEnabled, lang, false);

  const dataRows = students.map((st) => {
    const rec = primaryEvals[st.id] ?? buildEmptyPrimaryEval(st, level);
    const row: Record<string, string | number> = {};

    cols.forEach((col) => {
      if (col.kind === 'meta_id') {
        row[col.header] = getStudentCode(st);
      } else if (col.kind === 'meta_name') {
        row[col.header] = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
      } else if (col.kind === 'mastery' && col.subjectId) {
        row[col.header] = rec.masteryByTerm[term]?.[col.subjectId] ?? 'أ';
      } else if (col.kind === 'domain' && col.subjectId && col.domainId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        const val = rec.caDomainScoresByTerm?.[term]?.[col.subjectId]?.[col.domainId];
        row[col.header] = typeof val === 'number' ? round2(val) : bd.caScore ?? '';
      } else if (col.kind === 'ca' && col.subjectId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        row[col.header] = bd.caScore ?? '';
      } else if (col.kind === 'exam' && col.subjectId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        row[col.header] = bd.examScore ?? '';
      } else if (col.kind === 'remark_subject' && col.subjectId) {
        row[col.header] = rec.englishT1Remark ?? '';
      } else if (col.kind === 'absence') {
        row[col.header] = rec.absenceHoursByTerm[term] ?? 0;
      } else if (col.kind === 'remark_general') {
        row[col.header] = rec.generalRemarkByTerm[term] ?? '';
      }
    });

    return row;
  });

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: lang === 'ar' }] };

  const headers = cols.map((c) => c.header);
  const ws =
    dataRows.length > 0
      ? XLSX.utils.json_to_sheet(dataRows, { header: headers })
      : XLSX.utils.aoa_to_sheet([headers]);
  ws['!cols'] = cols.map((c) => ({ wch: c.width }));
  ws['!freeze'] = { xSplit: 2, ySplit: 1 };

  const sheetTitle = `${level.toUpperCase()}_${term.toUpperCase()}`.slice(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, sheetTitle);

  // Add second sheet with clear grading instructions & legend
  const className = classGroup
    ? lang === 'ar'
      ? classGroup.nameAr
      : classGroup.nameFr
    : PRIMARY_LEVEL_META[level].labelAr;
  const instructionsRows: (string | number)[][] =
    lang === 'ar'
      ? [
          ['تعليمات استخدام نموذج حجز النقاط — Scolify'],
          ['المؤسسة', school.nameAr],
          ['الفوج / القسم', className],
          ['المستوى الدراسي', PRIMARY_LEVEL_META[level].labelAr],
          ['الفصل الدراسي', TERM_META[term].ar],
          ['عدد التلاميذ', students.length],
          [''],
          ['القواعد المعتمدة في الاستيراد:'],
          level === '1ap'
            ? ['• مستوى 1AP: يرجى إدخال أحد مستويات التملّك فقط: أ ، ب ، ج ، د (تُقبل أيضاً A, B, C, D).']
            : ['• مستويات 2AP–5AP: يرجى إدخال علامات رقمية بين 0 و 10 (مثال: 7.5 أو 7,5).'],
          ['• لا تغيّر عمود "رقم التلميذ [student_code]" لضمان مطابقة التلاميذ بدقة.'],
          ['• مواد اللغات والرياضيات: يُحسب معدل التقويم المستمر تلقائياً من متوسط الميادين الفرعية، ثم يُحسب معدل المادة = (التقويم + الاختبار) ÷ 2.'],
          ['• المواد المعرفية الخمس (إسلامية، مدنية، تاريخ، جغرافيا، علمية): اختبار فقط بدون تقويم مستمر (معدل المادة = الاختبار).'],
          ['• مواد الإيقاظ (تشكيلية، موسيقى، بدنية): تقويم مستمر مباشر فقط بدون اختبار (معدل المادة = التقويم).'],
          ['• الخلايا الفارغة تحتفظ بالنقطة السابقة عند الاستيراد ولا تحذفها.'],
          [''],
          ['مرجع الأعمدة:'],
          ['الرمز [key]', 'العمود', 'النوع'],
          ...cols.map((c) => [c.key, c.header, c.kind]),
        ]
      : [
          ['Gradebook Import Template Instructions — Scolify'],
          ['School', lang === 'en' ? school.nameFr : school.nameFr],
          ['Class / Group', className],
          ['Level', lang === 'en' ? PRIMARY_LEVEL_META[level].labelEn : PRIMARY_LEVEL_META[level].labelFr],
          ['Trimester', lang === 'en' ? TERM_META[term].en : TERM_META[term].fr],
          ['Enrolled Students', students.length],
          [''],
          ['Validation Rules:'],
          level === '1ap'
            ? ['• 1AP uses mastery grades only: أ, ب, ج, د (A, B, C, D are also accepted).']
            : ['• 2AP–5AP require numeric scores between 0 and 10 (dot or comma decimal accepted).'],
          ['• Keep the [student_code] column unchanged for exact student matching.'],
          ['• Languages & Math: CA is auto-averaged from sub-domains, Subject Avg = (CA + Exam) / 2.'],
          ['• 5 Core subjects (Islamic, Civic, History, Geography, Science): Exam only (Avg = Exam).'],
          ['• Awakening subjects (Art, Music, PE): Direct CA only (Avg = CA).'],
          ['• Blank cells preserve existing scores on import.'],
          [''],
          ['Column Reference:'],
          ['Key', 'Header', 'Type'],
          ...cols.map((c) => [c.key, c.header, c.kind]),
        ];

  const wsInfo = XLSX.utils.aoa_to_sheet(instructionsRows);
  wsInfo['!cols'] = [{ wch: 28 }, { wch: 46 }, { wch: 22 }];
  XLSX.utils.book_append_sheet(wb, wsInfo, lang === 'ar' ? 'التعليمات' : 'Instructions');

  const safeClass = sanitizeFileSegment(className || level);
  const fileName = `Scolify_Template_${level.toUpperCase()}_${term.toUpperCase()}_${safeClass}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}

/**
 * Helper to match uploaded Excel column headers back to GradebookExcelColumn definitions.
 */
function resolveColumnMapping(
  uploadedHeaders: string[],
  expectedCols: GradebookExcelColumn[]
): Map<string, GradebookExcelColumn> {
  const map = new Map<string, GradebookExcelColumn>();
  const usedKeys = new Set<string>();

  const byKey = new Map<string, GradebookExcelColumn>();
  const byHeaderNorm = new Map<string, GradebookExcelColumn>();
  const byShortNorm = new Map<string, GradebookExcelColumn>();

  expectedCols.forEach((col) => {
    byKey.set(col.key.toLowerCase(), col);
    byHeaderNorm.set(normalizeTextForMatch(col.header), col);
    byShortNorm.set(normalizeTextForMatch(col.shortLabel), col);
  });

  // Pass 1: exact [key] inside brackets (most reliable round-trip match)
  uploadedHeaders.forEach((rawHeader) => {
    const bracketMatch = rawHeader.match(/\[([^\]]+)\]/);
    if (bracketMatch) {
      const candidateKey = bracketMatch[1].trim().toLowerCase();
      const matched = byKey.get(candidateKey);
      if (matched && !usedKeys.has(matched.key)) {
        map.set(rawHeader, matched);
        usedKeys.add(matched.key);
      }
    }
  });

  // Pass 2: direct key or normalized header / shortLabel match
  uploadedHeaders.forEach((rawHeader) => {
    if (map.has(rawHeader)) return;
    const lower = rawHeader.trim().toLowerCase();
    const direct = byKey.get(lower);
    if (direct && !usedKeys.has(direct.key)) {
      map.set(rawHeader, direct);
      usedKeys.add(direct.key);
      return;
    }
    const norm = normalizeTextForMatch(rawHeader);
    const exactH = byHeaderNorm.get(norm);
    if (exactH && !usedKeys.has(exactH.key)) {
      map.set(rawHeader, exactH);
      usedKeys.add(exactH.key);
      return;
    }
    const exactS = byShortNorm.get(norm);
    if (exactS && !usedKeys.has(exactS.key)) {
      map.set(rawHeader, exactS);
      usedKeys.add(exactS.key);
    }
  });

  // Pass 3: common aliases for Student ID / Name columns
  uploadedHeaders.forEach((rawHeader) => {
    if (map.has(rawHeader)) return;
    const norm = normalizeTextForMatch(rawHeader);
    const idCol = expectedCols.find((c) => c.kind === 'meta_id');
    const nameCol = expectedCols.find((c) => c.kind === 'meta_name');
    if (
      idCol &&
      !usedKeys.has(idCol.key) &&
      (norm.includes('رقم التلميذ') ||
        norm.includes('student id') ||
        norm.includes('id eleve') ||
        norm.includes('matricule') ||
        norm === 'id' ||
        norm === 'code')
    ) {
      map.set(rawHeader, idCol);
      usedKeys.add(idCol.key);
      return;
    }
    if (
      nameCol &&
      !usedKeys.has(nameCol.key) &&
      (norm.includes('الاسم واللقب') ||
        norm.includes('اسم التلميذ') ||
        norm.includes('full name') ||
        norm.includes('nom prenom') ||
        norm === 'eleve' ||
        norm === 'student')
    ) {
      map.set(rawHeader, nameCol);
      usedKeys.add(nameCol.key);
    }
  });

  return map;
}

function parseMasteryGrade(raw: string): MasteryGrade | null {
  const cleaned = raw.trim().toUpperCase();
  if (!cleaned) return null;
  if (cleaned === 'أ' || cleaned === 'ا' || cleaned === 'إ' || cleaned === 'آ' || cleaned === 'A') {
    return 'أ';
  }
  if (cleaned === 'ب' || cleaned === 'B') return 'ب';
  if (cleaned === 'ج' || cleaned === 'C') return 'ج';
  if (cleaned === 'د' || cleaned === 'D') return 'د';
  return null;
}

function parseNumericScore(raw: string): { value: number | null; error?: 'invalid' | 'range' } {
  const normalized = normalizeDigits(raw);
  if (!normalized) return { value: null };
  // Allow optional "/10" suffix gracefully
  const stripped = normalized.replace(/\/\s*10\s*$/, '').trim();
  if (!stripped || stripped === '-' || stripped === '—') return { value: null };
  const num = Number(stripped);
  if (!Number.isFinite(num)) return { value: null, error: 'invalid' };
  if (num < 0 || num > 10) return { value: null, error: 'range' };
  return { value: round2(num) };
}

/**
 * Merges a parsed import row onto an existing/empty PrimaryStudentEval for a given term,
 * strictly recalculating CA averages (from sub-domains) and Subject averages (per assessmentMode).
 */
export function applyImportedRowToEval(
  prev: PrimaryStudentEval,
  row: ParsedStudentImportRow,
  level: PrimaryLevelCode,
  term: TermKey,
  tamazightEnabled: boolean
): PrimaryStudentEval {
  const subjects = getSubjectsForLevel(level, term, tamazightEnabled);
  const next: PrimaryStudentEval = {
    ...prev,
    masteryByTerm: {
      t1: { ...(prev.masteryByTerm?.t1 ?? {}) },
      t2: { ...(prev.masteryByTerm?.t2 ?? {}) },
      t3: { ...(prev.masteryByTerm?.t3 ?? {}) },
    },
    scoresByTerm: {
      t1: { ...(prev.scoresByTerm?.t1 ?? {}) },
      t2: { ...(prev.scoresByTerm?.t2 ?? {}) },
      t3: { ...(prev.scoresByTerm?.t3 ?? {}) },
    },
    caScoresByTerm: {
      t1: { ...(prev.caScoresByTerm?.t1 ?? {}) },
      t2: { ...(prev.caScoresByTerm?.t2 ?? {}) },
      t3: { ...(prev.caScoresByTerm?.t3 ?? {}) },
    },
    caDomainScoresByTerm: {
      t1: { ...(prev.caDomainScoresByTerm?.t1 ?? {}) },
      t2: { ...(prev.caDomainScoresByTerm?.t2 ?? {}) },
      t3: { ...(prev.caDomainScoresByTerm?.t3 ?? {}) },
    },
    examScoresByTerm: {
      t1: { ...(prev.examScoresByTerm?.t1 ?? {}) },
      t2: { ...(prev.examScoresByTerm?.t2 ?? {}) },
      t3: { ...(prev.examScoresByTerm?.t3 ?? {}) },
    },
    absenceHoursByTerm: { ...prev.absenceHoursByTerm },
    generalRemarkByTerm: { ...prev.generalRemarkByTerm },
  };

  if (level === '1ap') {
    Object.entries(row.masteryUpdates).forEach(([subjectId, grade]) => {
      next.masteryByTerm[term][subjectId] = grade;
    });
    if (row.absenceHours !== undefined) {
      next.absenceHoursByTerm[term] = Math.max(0, Math.round(row.absenceHours));
    }
    if (row.generalRemark !== undefined && row.generalRemark.trim() !== '') {
      next.generalRemarkByTerm[term] = row.generalRemark.trim();
      next.generalRemarkManualByTerm = {
        ...(prev.generalRemarkManualByTerm ?? {}),
        [term]: true,
      };
    } else if (
      Object.keys(row.masteryUpdates).length > 0 &&
      !prev.generalRemarkManualByTerm?.[term]
    ) {
      next.generalRemarkByTerm[term] = generateSmart1APRemark(
        next.masteryByTerm[term],
        next.exemptSubjectIds
      );
    }
    return next;
  }

  // Deep clone domain maps for the target term before mutating
  const targetTermDomains: Record<string, Record<string, number>> = {};
  Object.entries(next.caDomainScoresByTerm?.[term] ?? {}).forEach(([sid, map]) => {
    targetTermDomains[sid] = { ...map };
  });
  next.caDomainScoresByTerm![term] = targetTermDomains;

  subjects.forEach((subj) => {
    const sid = subj.id;
    const prevBd = getPrimarySubjectBreakdown(level, term, prev, sid);

    if (subj.isDescriptiveOnly || subj.assessmentMode === 'descriptive_only') {
      if (row.subjectRemarkUpdates[sid] !== undefined) {
        next.englishT1Remark = row.subjectRemarkUpdates[sid];
      }
      return;
    }

    if (subj.assessmentMode === 'ca_and_exam') {
      const domUpdates = row.domainUpdates[sid];
      let nextCa = prevBd.caScore ?? 0;

      if (domUpdates && Object.keys(domUpdates).length > 0) {
        const defs = getSubjectDomainsForLevel(level, sid);
        const mergedDom: Record<string, number> = { ...(targetTermDomains[sid] ?? {}) };
        defs.forEach((d) => {
          if (mergedDom[d.id] === undefined) mergedDom[d.id] = prevBd.caScore ?? 0;
        });
        Object.entries(domUpdates).forEach(([domId, val]) => {
          mergedDom[domId] = val;
        });
        targetTermDomains[sid] = mergedDom;
        const vals = defs
          .map((d) => mergedDom[d.id])
          .filter((v): v is number => typeof v === 'number' && Number.isFinite(v));
        if (vals.length > 0) {
          nextCa = round2(vals.reduce((a, b) => a + b, 0) / vals.length);
        }
        next.caScoresByTerm![term][sid] = nextCa;
      }

      const nextExam =
        row.examUpdates[sid] !== undefined ? row.examUpdates[sid] : prevBd.examScore ?? 0;
      if (row.examUpdates[sid] !== undefined) {
        next.examScoresByTerm![term][sid] = nextExam;
      }

      if ((domUpdates && Object.keys(domUpdates).length > 0) || row.examUpdates[sid] !== undefined) {
        next.scoresByTerm[term][sid] = round2((nextCa + nextExam) / 2);
      }
      return;
    }

    if (subj.assessmentMode === 'ca_only') {
      if (row.caUpdates[sid] !== undefined) {
        const val = row.caUpdates[sid];
        next.caScoresByTerm![term][sid] = val;
        next.scoresByTerm[term][sid] = val;
      }
      return;
    }

    // exam_only (5 Core Knowledge Subjects: Exam = Subject Average, never divide by 2)
    if (row.examUpdates[sid] !== undefined) {
      const val = row.examUpdates[sid];
      next.examScoresByTerm![term][sid] = val;
      next.scoresByTerm[term][sid] = val;
    }
  });

  if (row.generalRemark !== undefined && row.generalRemark.trim() !== '') {
    next.generalRemarkByTerm[term] = row.generalRemark.trim();
  }

  return next;
}

/**
 * B. Parse & Validate an uploaded .xlsx / .csv file for the active Class, Level & Trimester.
 */
export async function parsePrimaryGradebookExcel(
  file: File,
  ctx: GradebookExcelContext
): Promise<ParsedGradebookImportResult> {
  const { level, term, students, primaryEvals, tamazightEnabled, lang } = ctx;
  const expectedCols = buildGradebookColumns(level, term, tamazightEnabled, lang, false);

  let wb: XLSX.WorkBook;
  try {
    const buffer = await file.arrayBuffer();
    wb = XLSX.read(buffer, { type: 'array', codepage: 65001 });
  } catch {
    return {
      fileName: file.name,
      sheetName: '',
      columns: expectedCols,
      rows: [],
      matchedColumnsCount: 0,
      validRowsCount: 0,
      warningRowsCount: 0,
      unmatchedRowsCount: 0,
      totalIssuesCount: 0,
      totalValidScoresCount: 0,
      fatalError:
        lang === 'ar'
          ? 'تعذّر قراءة الملف. يرجى رفع ملف Excel (.xlsx) أو CSV صالح.'
          : lang === 'en'
          ? 'Could not read file. Please upload a valid .xlsx or .csv spreadsheet.'
          : 'Impossible de lire le fichier. Veuillez importer un fichier .xlsx ou .csv valide.',
    };
  }

  const firstSheet = wb.SheetNames[0];
  if (!firstSheet) {
    return {
      fileName: file.name,
      sheetName: '',
      columns: expectedCols,
      rows: [],
      matchedColumnsCount: 0,
      validRowsCount: 0,
      warningRowsCount: 0,
      unmatchedRowsCount: 0,
      totalIssuesCount: 0,
      totalValidScoresCount: 0,
      fatalError:
        lang === 'ar'
          ? 'الملف لا يحتوي على أي ورقة عمل.'
          : lang === 'en'
          ? 'The uploaded file contains no sheets.'
          : 'Le fichier ne contient aucune feuille.',
    };
  }

  const ws = wb.Sheets[firstSheet];
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(ws, {
    header: 1,
    defval: '',
    raw: true,
  });

  if (matrix.length < 2) {
    return {
      fileName: file.name,
      sheetName: firstSheet,
      columns: expectedCols,
      rows: [],
      matchedColumnsCount: 0,
      validRowsCount: 0,
      warningRowsCount: 0,
      unmatchedRowsCount: 0,
      totalIssuesCount: 0,
      totalValidScoresCount: 0,
      fatalError:
        lang === 'ar'
          ? 'الملف فارغ أو لا يحتوي على صفوف بيانات التلاميذ.'
          : lang === 'en'
          ? 'The file is empty or contains no student rows.'
          : 'Le fichier est vide ou ne contient aucune ligne élève.',
    };
  }

  const uploadedHeaders = (matrix[0] ?? []).map((cell) => String(cell ?? '').trim());
  const headerToCol = resolveColumnMapping(uploadedHeaders, expectedCols);

  const scoreColsMatched = Array.from(headerToCol.values()).filter(
    (c) =>
      c.kind === 'mastery' ||
      c.kind === 'domain' ||
      c.kind === 'ca' ||
      c.kind === 'exam' ||
      c.kind === 'remark_subject'
  ).length;

  if (scoreColsMatched === 0) {
    return {
      fileName: file.name,
      sheetName: firstSheet,
      columns: expectedCols,
      rows: [],
      matchedColumnsCount: headerToCol.size,
      validRowsCount: 0,
      warningRowsCount: 0,
      unmatchedRowsCount: 0,
      totalIssuesCount: 0,
      totalValidScoresCount: 0,
      fatalError:
        lang === 'ar'
          ? 'لم يتم العثور على أعمدة النقاط الخاصة بهذا المستوى والفصل. يُرجى تحميل النموذج المخصص أولاً.'
          : lang === 'en'
          ? 'No grade columns matching this level and trimester were found. Please download the class template first.'
          : 'Aucune colonne de notes correspondant à ce niveau/trimestre. Veuillez télécharger le modèle dédié.',
    };
  }

  // Index enrolled students in this class for accurate matching
  const byCode = new Map<string, Student>();
  const byId = new Map<string, Student>();
  const byNameNorm = new Map<string, Student>();
  students.forEach((st) => {
    byCode.set(getStudentCode(st).toLowerCase(), st);
    byId.set(st.id.toLowerCase(), st);
    byNameNorm.set(normalizeTextForMatch(st.fullNameAr), st);
    byNameNorm.set(normalizeTextForMatch(st.fullNameFr), st);
  });

  const parsedRows: ParsedStudentImportRow[] = [];

  for (let rIdx = 1; rIdx < matrix.length; rIdx++) {
    const rawArr = matrix[rIdx] ?? [];
    const hasAnyValue = rawArr.some((v) => String(v ?? '').trim() !== '');
    if (!hasAnyValue) continue;

    let rawStudentId = '';
    let rawStudentName = '';
    const masteryUpdates: Record<string, MasteryGrade> = {};
    const domainUpdates: Record<string, Record<string, number>> = {};
    const caUpdates: Record<string, number> = {};
    const examUpdates: Record<string, number> = {};
    const subjectRemarkUpdates: Record<string, string> = {};
    let absenceHours: number | undefined;
    let generalRemark: string | undefined;
    let validScoreCount = 0;
    const issues: ParsedCellIssue[] = [];

    uploadedHeaders.forEach((rawHeader, cIdx) => {
      const colDef = headerToCol.get(rawHeader);
      if (!colDef) return;
      const cellVal = rawArr[cIdx];
      const rawStr = cellVal === null || cellVal === undefined ? '' : String(cellVal).trim();

      if (colDef.kind === 'meta_id') {
        rawStudentId = rawStr;
        return;
      }
      if (colDef.kind === 'meta_name') {
        rawStudentName = rawStr;
        return;
      }
      if (rawStr === '') return; // Blank cell keeps existing score

      if (colDef.kind === 'mastery' && colDef.subjectId) {
        const grade = parseMasteryGrade(rawStr);
        if (!grade) {
          issues.push({
            columnKey: colDef.key,
            label: colDef.shortLabel,
            rawValue: rawStr,
            reason:
              lang === 'ar'
                ? 'مستوى تملّك غير صالح (المسموح: أ، ب، ج، د)'
                : lang === 'en'
                ? 'Invalid mastery grade (use أ, ب, ج, د or A–D)'
                : 'Niveau non valide (أ, ب, ج, د ou A–D)',
          });
        } else {
          masteryUpdates[colDef.subjectId] = grade;
          validScoreCount += 1;
        }
        return;
      }

      if (colDef.kind === 'domain' && colDef.subjectId && colDef.domainId) {
        const parsed = parseNumericScore(rawStr);
        if (parsed.error) {
          issues.push({
            columnKey: colDef.key,
            label: colDef.shortLabel,
            rawValue: rawStr,
            reason:
              parsed.error === 'range'
                ? lang === 'ar'
                  ? 'خارج المجال (0 إلى 10)'
                  : lang === 'en'
                  ? 'Out of range (0–10)'
                  : 'Hors intervalle (0–10)'
                : lang === 'ar'
                ? 'قيمة غير رقمية'
                : lang === 'en'
                ? 'Not a number'
                : 'Valeur non numérique',
          });
        } else if (parsed.value !== null) {
          domainUpdates[colDef.subjectId] = {
            ...(domainUpdates[colDef.subjectId] ?? {}),
            [colDef.domainId]: parsed.value,
          };
          validScoreCount += 1;
        }
        return;
      }

      if (colDef.kind === 'ca' && colDef.subjectId) {
        const parsed = parseNumericScore(rawStr);
        if (parsed.error) {
          issues.push({
            columnKey: colDef.key,
            label: colDef.shortLabel,
            rawValue: rawStr,
            reason:
              parsed.error === 'range'
                ? lang === 'ar'
                  ? 'خارج المجال (0 إلى 10)'
                  : 'Out of range (0–10)'
                : lang === 'ar'
                ? 'قيمة غير رقمية'
                : 'Invalid number',
          });
        } else if (parsed.value !== null) {
          caUpdates[colDef.subjectId] = parsed.value;
          validScoreCount += 1;
        }
        return;
      }

      if (colDef.kind === 'exam' && colDef.subjectId) {
        const parsed = parseNumericScore(rawStr);
        if (parsed.error) {
          issues.push({
            columnKey: colDef.key,
            label: colDef.shortLabel,
            rawValue: rawStr,
            reason:
              parsed.error === 'range'
                ? lang === 'ar'
                  ? 'خارج المجال (0 إلى 10)'
                  : 'Out of range (0–10)'
                : lang === 'ar'
                ? 'قيمة غير رقمية'
                : 'Invalid number',
          });
        } else if (parsed.value !== null) {
          examUpdates[colDef.subjectId] = parsed.value;
          validScoreCount += 1;
        }
        return;
      }

      if (colDef.kind === 'remark_subject' && colDef.subjectId) {
        subjectRemarkUpdates[colDef.subjectId] = rawStr;
        validScoreCount += 1;
        return;
      }

      if (colDef.kind === 'absence') {
        const num = Number(normalizeDigits(rawStr));
        if (!Number.isFinite(num) || num < 0) {
          issues.push({
            columnKey: colDef.key,
            label: colDef.shortLabel,
            rawValue: rawStr,
            reason: lang === 'ar' ? 'عدد ساعات غير صالح' : 'Invalid hours',
          });
        } else {
          absenceHours = Math.max(0, Math.round(num));
        }
        return;
      }

      if (colDef.kind === 'remark_general') {
        generalRemark = rawStr;
      }
    });

    // Match student
    let student: Student | null = null;
    let matchedBy: ParsedStudentImportRow['matchedBy'] = 'none';
    if (rawStudentId) {
      const codeHit = byCode.get(rawStudentId.toLowerCase());
      if (codeHit) {
        student = codeHit;
        matchedBy = 'code';
      } else {
        const idHit = byId.get(rawStudentId.toLowerCase());
        if (idHit) {
          student = idHit;
          matchedBy = 'id';
        }
      }
    }
    if (!student && rawStudentName) {
      const nameHit = byNameNorm.get(normalizeTextForMatch(rawStudentName));
      if (nameHit) {
        student = nameHit;
        matchedBy = 'name';
      }
    }

    const rowBase: ParsedStudentImportRow = {
      rowIndex: rIdx + 1,
      student,
      matchedBy,
      rawStudentId,
      rawStudentName,
      masteryUpdates,
      domainUpdates,
      caUpdates,
      examUpdates,
      subjectRemarkUpdates,
      absenceHours,
      generalRemark,
      validScoreCount,
      issues,
      previewEval: null,
      oldTermAvg: null,
      newTermAvg: null,
      newAnnualAvg: null,
      status: !student ? 'unmatched' : issues.length > 0 ? 'warning' : 'valid',
    };

    if (student) {
      const baseEval = primaryEvals[student.id] ?? buildEmptyPrimaryEval(student, level);
      const oldTermRes = computePrimaryTermResult(level, term, baseEval, tamazightEnabled);
      const previewEval = applyImportedRowToEval(baseEval, rowBase, level, term, tamazightEnabled);
      const newTermRes = computePrimaryTermResult(level, term, previewEval, tamazightEnabled);
      const outcome = computePrimaryAnnualOutcome(level, previewEval, tamazightEnabled);
      const decMeta = DECISION_META[outcome.finalDecision];

      rowBase.previewEval = previewEval;
      rowBase.oldTermAvg = oldTermRes.average;
      rowBase.newTermAvg = newTermRes.average;
      rowBase.newAnnualAvg = outcome.postRemedialAverage ?? outcome.annualAverage;
      rowBase.newDecisionAr = decMeta.ar;
      rowBase.newDecisionFr = decMeta.fr;
      rowBase.newDecisionEn = decMeta.en;
    }

    parsedRows.push(rowBase);
  }

  return {
    fileName: file.name,
    sheetName: firstSheet,
    columns: expectedCols,
    rows: parsedRows,
    matchedColumnsCount: headerToCol.size,
    validRowsCount: parsedRows.filter((r) => r.status === 'valid').length,
    warningRowsCount: parsedRows.filter((r) => r.status === 'warning').length,
    unmatchedRowsCount: parsedRows.filter((r) => r.status === 'unmatched').length,
    totalIssuesCount: parsedRows.reduce((acc, r) => acc + r.issues.length, 0),
    totalValidScoresCount: parsedRows.reduce((acc, r) => acc + (r.student ? r.validScoreCount : 0), 0),
  };
}

/**
 * C. Export Complete Class Gradebook & Computed Averages (.xlsx)
 */
export function exportPrimaryGradebookExcel(ctx: GradebookExcelContext): string {
  const { school, classGroup, level, term, students, primaryEvals, tamazightEnabled, lang } = ctx;
  const cols = buildGradebookColumns(level, term, tamazightEnabled, lang, true);

  // Pre-compute term results & class rankings for 2AP–5AP
  const computedMap = new Map<
    string,
    {
      rec: PrimaryStudentEval;
      termRes: ReturnType<typeof computePrimaryTermResult>;
      outcome: ReturnType<typeof computePrimaryAnnualOutcome>;
    }
  >();

  students.forEach((st) => {
    const rec = primaryEvals[st.id] ?? buildEmptyPrimaryEval(st, level);
    const termRes = computePrimaryTermResult(level, term, rec, tamazightEnabled);
    const outcome = computePrimaryAnnualOutcome(level, rec, tamazightEnabled);
    computedMap.set(st.id, { rec, termRes, outcome });
  });

  const ranksMap = new Map<string, number>();
  if (level !== '1ap') {
    const sorted = [...students].sort((a, b) => {
      const avgA = computedMap.get(a.id)?.termRes.average ?? 0;
      const avgB = computedMap.get(b.id)?.termRes.average ?? 0;
      return avgB - avgA;
    });
    let currentRank = 1;
    sorted.forEach((st, idx) => {
      const avg = computedMap.get(st.id)?.termRes.average ?? 0;
      if (idx > 0) {
        const prevAvg = computedMap.get(sorted[idx - 1].id)?.termRes.average ?? 0;
        if (avg < prevAvg) currentRank = idx + 1;
      }
      ranksMap.set(st.id, currentRank);
    });
  }

  const exportRows = students.map((st) => {
    const entry = computedMap.get(st.id)!;
    const { rec, termRes, outcome } = entry;
    const decInfo = DECISION_META[outcome.finalDecision];
    const isPublished = Boolean(rec.publishedTerms[term]);
    const isSubmitted = Boolean(rec.teacherSubmittedTerms?.[term]);

    const row: Record<string, string | number> = {};

    cols.forEach((col) => {
      if (col.kind === 'meta_id') {
        row[col.header] = getStudentCode(st);
      } else if (col.kind === 'meta_name') {
        row[col.header] = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
      } else if (col.kind === 'mastery' && col.subjectId) {
        row[col.header] = rec.masteryByTerm[term]?.[col.subjectId] ?? 'أ';
      } else if (col.kind === 'domain' && col.subjectId && col.domainId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        const val = rec.caDomainScoresByTerm?.[term]?.[col.subjectId]?.[col.domainId];
        row[col.header] = typeof val === 'number' ? round2(val) : bd.caScore ?? '';
      } else if (col.kind === 'calc_ca_avg' && col.subjectId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        row[col.header] = bd.caScore ?? '';
      } else if (col.kind === 'ca' && col.subjectId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        row[col.header] = bd.caScore ?? '';
      } else if (col.kind === 'exam' && col.subjectId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        row[col.header] = bd.examScore ?? '';
      } else if (col.kind === 'calc_subj_avg' && col.subjectId) {
        const bd = getPrimarySubjectBreakdown(level, term, rec, col.subjectId);
        row[col.header] = bd.subjectAverage ?? '';
      } else if (col.kind === 'remark_subject' && col.subjectId) {
        row[col.header] = rec.englishT1Remark ?? '';
      } else if (col.kind === 'absence') {
        row[col.header] = rec.absenceHoursByTerm[term] ?? 0;
      } else if (col.kind === 'calc_total') {
        row[col.header] = termRes.sum;
      } else if (col.kind === 'calc_denom') {
        row[col.header] = termRes.denominator;
      } else if (col.kind === 'calc_term_avg') {
        row[col.header] = termRes.average ?? 0;
      } else if (col.kind === 'calc_rank') {
        row[col.header] = ranksMap.get(st.id) ?? '';
      } else if (col.kind === 'calc_annual_avg') {
        row[col.header] = outcome.postRemedialAverage ?? outcome.annualAverage ?? 0;
      } else if (col.kind === 'calc_decision') {
        row[col.header] = lang === 'ar' ? decInfo.ar : lang === 'en' ? decInfo.en : decInfo.fr;
      } else if (col.kind === 'calc_status') {
        row[col.header] = isPublished
          ? lang === 'ar'
            ? 'منشور للولي'
            : lang === 'en'
            ? 'Published'
            : 'Publié'
          : isSubmitted
          ? lang === 'ar'
            ? 'مُرسل للمراجعة'
            : lang === 'en'
            ? 'Submitted'
            : 'Soumis'
          : lang === 'ar'
          ? 'مسودة'
          : lang === 'en'
          ? 'Draft'
          : 'Brouillon';
      } else if (col.kind === 'remark_general') {
        row[col.header] = rec.generalRemarkByTerm[term] ?? '';
      }
    });

    return row;
  });

  // Add a Class Summary row at the bottom for 2AP–5AP
  if (level !== '1ap' && students.length > 0) {
    const avgList = students
      .map((st) => computedMap.get(st.id)?.termRes.average)
      .filter((v): v is number => typeof v === 'number');
    const classAvg =
      avgList.length > 0 ? round2(avgList.reduce((a, b) => a + b, 0) / avgList.length) : 0;
    const passCount = avgList.filter((v) => v >= 5).length;

    const summaryRow: Record<string, string | number> = {};
    cols.forEach((col) => {
      if (col.kind === 'meta_id') {
        summaryRow[col.header] = lang === 'ar' ? 'الإحصائيات' : 'SUMMARY';
      } else if (col.kind === 'meta_name') {
        summaryRow[col.header] =
          lang === 'ar'
            ? `معدل الفوج (${students.length} تلميذ) — نسبة النجاح: ${Math.round((passCount / students.length) * 100)}%`
            : `Class Avg (${students.length} students) — Pass: ${Math.round((passCount / students.length) * 100)}%`;
      } else if (col.kind === 'calc_term_avg') {
        summaryRow[col.header] = classAvg;
      } else if (col.kind === 'calc_annual_avg' && term === 't3') {
        const annList = students
          .map(
            (st) =>
              computedMap.get(st.id)?.outcome.postRemedialAverage ??
              computedMap.get(st.id)?.outcome.annualAverage
          )
          .filter((v): v is number => typeof v === 'number');
        summaryRow[col.header] =
          annList.length > 0 ? round2(annList.reduce((a, b) => a + b, 0) / annList.length) : 0;
      } else if (col.kind === 'calc_subj_avg' && col.subjectId) {
        const vals = students
          .map((st) => {
            const rec = computedMap.get(st.id)!.rec;
            return getPrimarySubjectBreakdown(level, term, rec, col.subjectId!).subjectAverage;
          })
          .filter((v): v is number => typeof v === 'number');
        summaryRow[col.header] =
          vals.length > 0 ? round2(vals.reduce((a, b) => a + b, 0) / vals.length) : '';
      } else {
        summaryRow[col.header] = '';
      }
    });
    exportRows.push(summaryRow);
  }

  const wb = XLSX.utils.book_new();
  wb.Workbook = { Views: [{ RTL: lang === 'ar' }] };

  const headers = cols.map((c) => c.header);
  const ws =
    exportRows.length > 0
      ? XLSX.utils.json_to_sheet(exportRows, { header: headers })
      : XLSX.utils.aoa_to_sheet([headers]);
  ws['!cols'] = cols.map((c) => ({ wch: c.width }));
  ws['!freeze'] = { xSplit: 2, ySplit: 1 };

  const className = classGroup
    ? lang === 'ar'
      ? classGroup.nameAr
      : classGroup.nameFr
    : PRIMARY_LEVEL_META[level].labelAr;
  const sheetTitle = `${level.toUpperCase()}_${term.toUpperCase()}`.slice(0, 31);
  XLSX.utils.book_append_sheet(wb, ws, sheetTitle);

  // Add metadata/header summary sheet
  const metaSheet = XLSX.utils.aoa_to_sheet([
    [lang === 'ar' ? 'كشف نقاط الفوج — Scolify' : 'Class Gradebook Export — Scolify'],
    [lang === 'ar' ? 'المؤسسة' : 'School', lang === 'ar' ? school.nameAr : school.nameFr],
    [lang === 'ar' ? 'الفوج / القسم' : 'Class / Group', className],
    [lang === 'ar' ? 'المستوى الدراسي' : 'Level', PRIMARY_LEVEL_META[level].labelAr],
    [lang === 'ar' ? 'الفصل الدراسي' : 'Trimester', lang === 'ar' ? TERM_META[term].ar : TERM_META[term].fr],
    [lang === 'ar' ? 'تاريخ التصدير' : 'Exported At', new Date().toLocaleDateString(lang === 'ar' ? 'ar-DZ' : 'fr-FR')],
    [lang === 'ar' ? 'عدد التلاميذ' : 'Students', students.length],
  ]);
  metaSheet['!cols'] = [{ wch: 24 }, { wch: 36 }];
  XLSX.utils.book_append_sheet(wb, metaSheet, lang === 'ar' ? 'بطاقة الفوج' : 'Summary');

  const safeClass = sanitizeFileSegment(className || level);
  const fileName = `Scolify_Gradebook_${level.toUpperCase()}_${term.toUpperCase()}_${safeClass}.xlsx`;
  XLSX.writeFile(wb, fileName);
  return fileName;
}
