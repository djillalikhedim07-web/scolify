import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Upload,
  X,
  XCircle,
} from 'lucide-react';
import type {
  ClassGroup,
  Language,
  PrimaryLevelCode,
  PrimaryStudentEval,
  School,
  Student,
  TermKey,
} from '../../types';
import { tr } from '../../i18n';
import {
  getSubjectsForLevel,
  MASTERY_META,
  PRIMARY_LEVEL_META,
  getSubjectDomainsForLevel,
} from '../../data/algerianPrimaryRules';
import { TERM_META } from '../../utils/pedagogy';
import {
  downloadPrimaryGradebookTemplate,
  parsePrimaryGradebookExcel,
  type GradebookExcelContext,
  type ParsedGradebookImportResult,
  type ParsedStudentImportRow,
} from '../../utils/primaryGradebookExcel';

interface PrimaryGradebookExcelModalProps {
  open: boolean;
  onClose: () => void;
  school: School;
  classGroup?: ClassGroup;
  level: PrimaryLevelCode;
  term: TermKey;
  students: Student[];
  primaryEvals: Record<string, PrimaryStudentEval>;
  tamazightEnabled: boolean;
  lang: Language;
  onConfirmImport: (rows: ParsedStudentImportRow[]) => void;
}

export const PrimaryGradebookExcelModal: React.FC<PrimaryGradebookExcelModalProps> = ({
  open,
  onClose,
  school,
  classGroup,
  level,
  term,
  students,
  primaryEvals,
  tamazightEnabled,
  lang,
  onConfirmImport,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState(false);
  const [parsing, setParsing] = useState(false);
  const [result, setResult] = useState<ParsedGradebookImportResult | null>(null);
  const [showAllIssues, setShowAllIssues] = useState(false);

  const excelCtx: GradebookExcelContext = useMemo(
    () => ({
      school,
      classGroup,
      level,
      term,
      students,
      primaryEvals,
      tamazightEnabled,
      lang,
    }),
    [school, classGroup, level, term, students, primaryEvals, tamazightEnabled, lang]
  );

  const activeSubjects = useMemo(
    () => getSubjectsForLevel(level, term, tamazightEnabled),
    [level, term, tamazightEnabled]
  );

  const importableRows = useMemo(
    () =>
      (result?.rows ?? []).filter(
        (r) =>
          r.student !== null &&
          (r.validScoreCount > 0 ||
            r.absenceHours !== undefined ||
            (r.generalRemark !== undefined && r.generalRemark.trim() !== ''))
      ),
    [result]
  );

  const allIssues = useMemo(() => {
    if (!result) return [];
    const list: { rowIndex: number; studentLabel: string; label: string; rawValue: string; reason: string }[] = [];
    result.rows.forEach((r) => {
      const sLabel = r.student
        ? lang === 'ar'
          ? r.student.fullNameAr
          : r.student.fullNameFr
        : r.rawStudentName || r.rawStudentId || `#${r.rowIndex}`;
      r.issues.forEach((iss) => {
        list.push({
          rowIndex: r.rowIndex,
          studentLabel: sLabel,
          label: iss.label,
          rawValue: iss.rawValue,
          reason: iss.reason,
        });
      });
    });
    return list;
  }, [result, lang]);

  if (!open) return null;

  const classLabel = classGroup
    ? lang === 'ar'
      ? classGroup.nameAr
      : classGroup.nameFr
    : tr(
        lang,
        PRIMARY_LEVEL_META[level].labelAr,
        PRIMARY_LEVEL_META[level].labelFr,
        PRIMARY_LEVEL_META[level].labelEn
      );

  const handleClose = () => {
    setResult(null);
    setParsing(false);
    setDragging(false);
    setShowAllIssues(false);
    onClose();
  };

  const handleFile = async (file: File) => {
    setParsing(true);
    setShowAllIssues(false);
    try {
      const parsed = await parsePrimaryGradebookExcel(file, excelCtx);
      setResult(parsed);
    } finally {
      setParsing(false);
    }
  };

  const onInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) void handleFile(file);
    e.target.value = '';
  };

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) void handleFile(file);
  };

  const handleConfirm = () => {
    if (importableRows.length === 0) return;
    onConfirmImport(importableRows);
    handleClose();
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-3 sm:p-5 no-print animate-fade-in"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-5xl max-h-[92vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="bg-gradient-to-l from-[#1E3A8A] to-[#0F766E] px-5 sm:px-6 py-4 text-white flex items-start justify-between gap-3 shrink-0">
          <div className="flex items-start gap-3">
            <span className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center shrink-0">
              <FileSpreadsheet className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base sm:text-lg font-extrabold">
                {tr(
                  lang,
                  'استيراد النقاط من Excel / CSV',
                  'Importer les notes depuis Excel / CSV',
                  'Import Grades from Excel / CSV'
                )}
              </h3>
              <p className="text-xs text-blue-100 mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                <span className="font-bold text-white">{classLabel}</span>
                <span>·</span>
                <span>{tr(lang, PRIMARY_LEVEL_META[level].shortAr, PRIMARY_LEVEL_META[level].shortFr, level.toUpperCase())}</span>
                <span>·</span>
                <span>{tr(lang, TERM_META[term].ar, TERM_META[term].fr, TERM_META[term].en)}</span>
                <span>·</span>
                <span>
                  {students.length}{' '}
                  {tr(lang, 'تلميذ مسجّل', 'élèves', 'students')}
                </span>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="p-1.5 rounded-xl text-white/85 hover:bg-white/15 transition-colors"
            aria-label={tr(lang, 'إغلاق', 'Fermer', 'Close')}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6 space-y-4 overflow-y-auto flex-1">
          {/* Upload Dropzone & Template Helper */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5">
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={onDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`lg:col-span-2 cursor-pointer rounded-2xl border-2 border-dashed p-5 transition-all flex flex-col sm:flex-row items-center justify-center gap-3 text-center sm:text-start ${
                dragging
                  ? 'border-[#0D9488] bg-teal-50/70'
                  : 'border-slate-300 bg-slate-50/80 hover:border-[#1E3A8A] hover:bg-blue-50/40'
              }`}
            >
              <input
                ref={fileInputRef}
                type="file"
                accept=".xlsx,.xls,.csv"
                className="hidden"
                onChange={onInputChange}
              />
              <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
                {parsing ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Upload className="w-5 h-5" />
                )}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-extrabold text-slate-900">
                  {parsing
                    ? tr(lang, 'جارٍ قراءة وتحليل الملف...', 'Analyse du fichier en cours...', 'Parsing spreadsheet...')
                    : result
                    ? tr(
                        lang,
                        `الملف المحمّل: ${result.fileName} (اضغط لاستبداله)`,
                        `Fichier : ${result.fileName} (cliquer pour remplacer)`,
                        `Loaded: ${result.fileName} (click to replace)`
                      )
                    : tr(
                        lang,
                        'اسحب وأفلت ملف Excel أو CSV هنا، أو اضغط للاختيار',
                        'Glissez-déposez un fichier Excel/CSV ici, ou cliquez',
                        'Drag & drop an Excel or CSV file here, or click to browse'
                      )}
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  {level === '1ap'
                    ? tr(
                        lang,
                        'يتحقق تلقائياً من مستويات التملّك المسموحة: أ، ب، ج، د (يدعم .xlsx و .csv)',
                        'Valide automatiquement les niveaux : أ, ب, ج, د ou A–D (.xlsx / .csv)',
                        'Validates 1AP mastery codes: أ, ب, ج, د or A–D (.xlsx / .csv)'
                      )
                    : tr(
                        lang,
                        'يتحقق تلقائياً من العلامات (0 إلى 10) ويعيد حساب التقويم المستمر ومعدلات المواد والفصل',
                        'Valide les notes (0–10) et recalcule automatiquement CC, moyennes et décisions',
                        'Validates scores (0–10) and auto-recalculates CA sub-domain, subject & term averages'
                      )}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-indigo-50/70 border border-indigo-200 p-4 flex flex-col justify-between gap-3">
              <div>
                <p className="text-xs font-extrabold text-[#1E3A8A]">
                  {tr(lang, 'تحتاج إلى النموذج الصحيح؟', 'Besoin du modèle ?', 'Need the template?')}
                </p>
                <p className="text-[11px] text-slate-600 mt-1 leading-relaxed">
                  {tr(
                    lang,
                    'حمّل النموذج المخصّص لهذا الفوج والمستوى مع أسماء التلاميذ وأعمدة الميادين الفرعية جاهزة.',
                    'Téléchargez le modèle pré-rempli avec les élèves et tous les domaines CC du niveau.',
                    'Download the pre-filled template with enrolled students and exact sub-domain columns.'
                  )}
                </p>
              </div>
              <button
                type="button"
                onClick={() => downloadPrimaryGradebookTemplate(excelCtx)}
                className="h-9 px-3.5 rounded-xl bg-white border border-indigo-300 text-[#1E3A8A] hover:bg-indigo-100 text-xs font-extrabold inline-flex items-center justify-center gap-1.5 transition-colors"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{tr(lang, 'تحميل نموذج الحجز', 'Télécharger le modèle', 'Download Template')}</span>
              </button>
            </div>
          </div>

          {/* Fatal Error State */}
          {result?.fatalError && (
            <div className="rounded-2xl bg-red-50 border border-red-200 p-4 flex items-start gap-3 text-red-800">
              <XCircle className="w-5 h-5 shrink-0 mt-0.5 text-red-600" />
              <div className="text-xs sm:text-sm font-bold">{result.fatalError}</div>
            </div>
          )}

          {/* Parsed Summary & Preview */}
          {result && !result.fatalError && (
            <>
              {/* Validation KPI Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5">
                  <p className="text-[10px] font-bold text-emerald-700">
                    {tr(lang, 'تلاميذ مطابقون', 'Élèves correspondants', 'Matched Students')}
                  </p>
                  <p className="text-xl font-extrabold text-emerald-900 tabular-nums mt-0.5">
                    {importableRows.length} / {result.rows.length}
                  </p>
                </div>
                <div className="rounded-2xl bg-blue-50 border border-blue-200 px-3.5 py-2.5">
                  <p className="text-[10px] font-bold text-[#1E3A8A]">
                    {tr(lang, 'نقاط صالحة للاستيراد', 'Notes valides', 'Valid Scores')}
                  </p>
                  <p className="text-xl font-extrabold text-[#1E3A8A] tabular-nums mt-0.5">
                    {result.totalValidScoresCount}
                  </p>
                </div>
                <div
                  className={`rounded-2xl border px-3.5 py-2.5 ${
                    result.totalIssuesCount > 0
                      ? 'bg-amber-50 border-amber-300'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <p
                    className={`text-[10px] font-bold ${
                      result.totalIssuesCount > 0 ? 'text-amber-800' : 'text-slate-500'
                    }`}
                  >
                    {tr(lang, 'قيم تم تجاهلها (تحذيرات)', 'Erreurs / Ignorées', 'Validation Warnings')}
                  </p>
                  <p
                    className={`text-xl font-extrabold tabular-nums mt-0.5 ${
                      result.totalIssuesCount > 0 ? 'text-amber-900' : 'text-slate-700'
                    }`}
                  >
                    {result.totalIssuesCount}
                  </p>
                </div>
                <div
                  className={`rounded-2xl border px-3.5 py-2.5 ${
                    result.unmatchedRowsCount > 0
                      ? 'bg-red-50 border-red-200'
                      : 'bg-slate-50 border-slate-200'
                  }`}
                >
                  <p
                    className={`text-[10px] font-bold ${
                      result.unmatchedRowsCount > 0 ? 'text-red-700' : 'text-slate-500'
                    }`}
                  >
                    {tr(lang, 'صفوف غير مطابقة', 'Non trouvés', 'Unmatched Rows')}
                  </p>
                  <p
                    className={`text-xl font-extrabold tabular-nums mt-0.5 ${
                      result.unmatchedRowsCount > 0 ? 'text-red-800' : 'text-slate-700'
                    }`}
                  >
                    {result.unmatchedRowsCount}
                  </p>
                </div>
              </div>

              {/* Validation Issues Detail Banner */}
              {allIssues.length > 0 && (
                <div className="rounded-2xl bg-amber-50 border border-amber-200 p-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-900">
                      <AlertTriangle className="w-4 h-4 text-amber-600" />
                      {tr(
                        lang,
                        `تم اكتشاف ${allIssues.length} قيمة غير صالحة (ستُتجاهل مع الاحتفاظ بالنقطة السابقة):`,
                        `${allIssues.length} valeur(s) invalide(s) ignorée(s) :`,
                        `${allIssues.length} invalid cell(s) detected (skipped, keeping previous scores):`
                      )}
                    </span>
                    {allIssues.length > 4 && (
                      <button
                        type="button"
                        onClick={() => setShowAllIssues((v) => !v)}
                        className="text-[11px] font-extrabold text-amber-900 underline"
                      >
                        {showAllIssues
                          ? tr(lang, 'إخفاء', 'Réduire', 'Show less')
                          : tr(lang, `عرض الكل (${allIssues.length})`, `Voir tout (${allIssues.length})`, `Show all (${allIssues.length})`)}
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-[11px] text-amber-900">
                    {(showAllIssues ? allIssues : allIssues.slice(0, 4)).map((iss, idx) => (
                      <div
                        key={idx}
                        className="rounded-lg bg-white/80 border border-amber-200/80 px-2.5 py-1.5 flex items-center justify-between gap-2"
                      >
                        <span className="truncate font-bold">
                          {tr(lang, `صف ${iss.rowIndex}`, `L${iss.rowIndex}`, `R${iss.rowIndex}`)} ·{' '}
                          {iss.studentLabel} — {iss.label}
                        </span>
                        <span className="shrink-0 font-mono text-[10px] px-1.5 py-0.5 rounded bg-red-100 text-red-700 font-bold">
                          "{iss.rawValue}"
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Preview Table */}
              <div className="rounded-2xl border border-slate-200 overflow-hidden">
                <div className="bg-slate-50 px-4 py-2.5 border-b border-slate-200 flex items-center justify-between gap-2">
                  <span className="text-xs font-extrabold text-slate-800">
                    {tr(
                      lang,
                      'معاينة النقاط المستوردة والمعدلات المحتسبة قبل التأكيد',
                      'Aperçu des notes importées et des moyennes calculées',
                      'Preview of Imported Scores & Recalculated Averages'
                    )}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500">
                    {result.matchedColumnsCount}{' '}
                    {tr(lang, 'عمود متطابق', 'colonnes reconnues', 'matched columns')}
                  </span>
                </div>

                <div className="overflow-x-auto max-h-[340px]">
                  <table className="w-full text-[11px]">
                    <thead className="sticky top-0 bg-slate-100 border-b border-slate-200 z-10 text-slate-700 font-extrabold">
                      <tr>
                        <th className="py-2.5 px-3 text-center whitespace-nowrap">
                          {tr(lang, 'الحالة', 'Statut', 'Status')}
                        </th>
                        <th className="py-2.5 px-3 text-start whitespace-nowrap min-w-[160px]">
                          {tr(lang, 'التلميذ(ة)', 'Élève', 'Student')}
                        </th>
                        {activeSubjects.slice(0, 6).map((subj) => (
                          <th key={subj.id} className="py-2.5 px-2 text-center whitespace-nowrap min-w-[82px]">
                            {lang === 'ar'
                              ? subj.displayNameAr.replace('اللغة ', '').replace('التربية ', '')
                              : lang === 'en'
                              ? subj.nameEn.split(' ')[0]
                              : subj.nameFr.split(' ')[0]}
                          </th>
                        ))}
                        {activeSubjects.length > 6 && (
                          <th className="py-2.5 px-2 text-center whitespace-nowrap text-slate-500">
                            +{activeSubjects.length - 6}
                          </th>
                        )}
                        {level !== '1ap' && (
                          <>
                            <th className="py-2.5 px-3 text-center whitespace-nowrap bg-blue-50 text-[#1E3A8A]">
                              {tr(lang, `معدل ${TERM_META[term].shortAr}`, `Moy. ${TERM_META[term].shortFr}`, 'Term Avg')}
                            </th>
                            {term === 't3' && (
                              <th className="py-2.5 px-3 text-center whitespace-nowrap bg-emerald-50 text-emerald-800">
                                {tr(lang, 'السنوي والقرار', 'Annuel / Décision', 'Annual / Decision')}
                              </th>
                            )}
                          </>
                        )}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {result.rows.map((row) => {
                        const displayName = row.student
                          ? lang === 'ar'
                            ? row.student.fullNameAr
                            : row.student.fullNameFr
                          : row.rawStudentName || row.rawStudentId || `Row ${row.rowIndex}`;

                        return (
                          <tr
                            key={row.rowIndex}
                            className={
                              row.status === 'unmatched'
                                ? 'bg-red-50/50'
                                : row.status === 'warning'
                                ? 'bg-amber-50/40'
                                : 'bg-white hover:bg-slate-50/70'
                            }
                          >
                            <td className="py-2 px-3 text-center whitespace-nowrap">
                              {row.status === 'valid' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-extrabold">
                                  <CheckCircle2 className="w-3 h-3" />
                                  {tr(lang, 'جاهز', 'OK', 'OK')}
                                </span>
                              ) : row.status === 'warning' ? (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[10px] font-extrabold">
                                  <AlertTriangle className="w-3 h-3" />
                                  {row.issues.length}
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[10px] font-extrabold">
                                  <XCircle className="w-3 h-3" />
                                  {tr(lang, 'غير مطابق', 'Absent', 'Unmatched')}
                                </span>
                              )}
                            </td>
                            <td className="py-2 px-3">
                              <span className="block font-extrabold text-slate-900">{displayName}</span>
                              <span className="block text-[10px] text-slate-500 font-mono">
                                {row.student ? row.student.schoolIdCode || row.student.id : row.rawStudentId || '—'}
                              </span>
                            </td>
                            {activeSubjects.slice(0, 6).map((subj) => {
                              if (level === '1ap') {
                                const grade = row.masteryUpdates[subj.id];
                                return (
                                  <td key={subj.id} className="py-2 px-2 text-center">
                                    {grade ? (
                                      <span
                                        className={`inline-block px-2 py-0.5 rounded-md border text-[11px] font-extrabold ${MASTERY_META[grade].badgeClass}`}
                                      >
                                        {grade}
                                      </span>
                                    ) : (
                                      <span className="text-slate-300">—</span>
                                    )}
                                  </td>
                                );
                              }

                              const domUpdates = row.domainUpdates[subj.id];
                              const domDefs = getSubjectDomainsForLevel(level, subj.id);
                              const examVal = row.examUpdates[subj.id];
                              const caVal = row.caUpdates[subj.id];
                              const descVal = row.subjectRemarkUpdates[subj.id];
                              const hasAny =
                                Boolean(domUpdates && Object.keys(domUpdates).length > 0) ||
                                examVal !== undefined ||
                                caVal !== undefined ||
                                descVal !== undefined;

                              if (!hasAny) {
                                return (
                                  <td key={subj.id} className="py-2 px-2 text-center text-slate-300">
                                    —
                                  </td>
                                );
                              }

                              return (
                                <td key={subj.id} className="py-2 px-2 text-center tabular-nums">
                                  {subj.isDescriptiveOnly ? (
                                    <span className="text-[10px] text-indigo-700 font-bold truncate block max-w-[90px]">
                                      {descVal}
                                    </span>
                                  ) : subj.assessmentMode === 'ca_and_exam' ? (
                                    <div className="leading-tight space-y-0.5">
                                      {domUpdates && (
                                        <span className="block text-[9px] text-slate-500 font-bold">
                                          {domDefs.length}D: {Object.values(domUpdates).join('/')}
                                        </span>
                                      )}
                                      {examVal !== undefined && (
                                        <span className="block text-[10px] font-extrabold text-[#1E3A8A]">
                                          {tr(lang, 'إخ', 'Ex', 'Ex')}: {examVal}
                                        </span>
                                      )}
                                    </div>
                                  ) : (
                                    <span className="text-[11px] font-extrabold text-slate-800">
                                      {subj.assessmentMode === 'ca_only' ? caVal : examVal}
                                    </span>
                                  )}
                                </td>
                              );
                            })}
                            {activeSubjects.length > 6 && (
                              <td className="py-2 px-2 text-center text-[10px] font-bold text-slate-500">
                                {tr(lang, 'مشمول', 'Inclus', 'OK')}
                              </td>
                            )}
                            {level !== '1ap' && (
                              <>
                                <td className="py-2 px-3 text-center bg-blue-50/40 tabular-nums whitespace-nowrap">
                                  {row.student ? (
                                    <div className="inline-flex items-center gap-1 font-extrabold">
                                      <span className="text-[10px] text-slate-400">
                                        {(row.oldTermAvg ?? 0).toFixed(2)}
                                      </span>
                                      <span className="text-slate-400">→</span>
                                      <span
                                        className={`text-xs ${
                                          (row.newTermAvg ?? 0) >= 5 ? 'text-[#1E3A8A]' : 'text-red-600'
                                        }`}
                                      >
                                        {(row.newTermAvg ?? 0).toFixed(2)}
                                      </span>
                                    </div>
                                  ) : (
                                    '—'
                                  )}
                                </td>
                                {term === 't3' && (
                                  <td className="py-2 px-3 text-center bg-emerald-50/40 tabular-nums whitespace-nowrap">
                                    {row.student ? (
                                      <div className="leading-tight">
                                        <span className="block text-xs font-extrabold text-slate-900">
                                          {(row.newAnnualAvg ?? 0).toFixed(2)}/10
                                        </span>
                                        <span className="block text-[9px] font-bold text-emerald-700">
                                          {tr(
                                            lang,
                                            row.newDecisionAr ?? '',
                                            row.newDecisionFr ?? '',
                                            row.newDecisionEn ?? ''
                                          )}
                                        </span>
                                      </div>
                                    ) : (
                                      '—'
                                    )}
                                  </td>
                                )}
                              </>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 sm:px-6 py-4 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <p className="text-[11px] text-slate-500 font-semibold">
            {tr(
              lang,
              'ملاحظة: لا يتم نشر الكشف للأولياء بعد الاستيراد — يبقى للمراجعة والنشر الحصري من طرف الإدارة.',
              'Note : l’import ne publie pas les bulletins. La direction conserve la publication exclusive.',
              'Note: Importing updates the gradebook only. Publishing to parents stays Admin-only.'
            )}
          </p>
          <div className="flex items-center gap-2.5 ms-auto">
            <button
              type="button"
              onClick={handleClose}
              className="h-10 px-4 rounded-xl border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 text-xs font-extrabold transition-colors"
            >
              {tr(lang, 'إلغاء', 'Annuler', 'Cancel')}
            </button>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={importableRows.length === 0}
              className="h-10 px-5 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-extrabold inline-flex items-center gap-2 shadow-sm disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {tr(
                  lang,
                  `تأكيد واستيراد النقاط (${importableRows.length})`,
                  `Confirmer et importer (${importableRows.length})`,
                  `Confirm & Import (${importableRows.length})`
                )}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
