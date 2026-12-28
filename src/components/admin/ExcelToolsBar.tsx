import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Upload,
  X,
} from 'lucide-react';
import type { Language } from '../../types';
import { parseSpreadsheetFile, type ParsedSpreadsheet } from '../../utils/excel';

interface ExcelToolsBarProps {
  lang: Language;
  titleAr: string;
  titleFr: string;
  onDownloadTemplate: () => void;
  onExport: () => void;
  onConfirmImport: (rows: Record<string, string>[]) => number | void;
  expectedColumnsAr: string[];
  expectedColumnsFr: string[];
  compact?: boolean;
}

export const ExcelToolsBar: React.FC<ExcelToolsBarProps> = ({
  lang,
  titleAr,
  titleFr,
  onDownloadTemplate,
  onExport,
  onConfirmImport,
  expectedColumnsAr,
  expectedColumnsFr,
  compact = false,
}) => {
  const [importOpen, setImportOpen] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [fileName, setFileName] = useState('');
  const [parsed, setParsed] = useState<ParsedSpreadsheet | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const resetModal = () => {
    setFileName('');
    setParsed(null);
    setError('');
    setLoading(false);
    setDragging(false);
  };

  const handleClose = () => {
    setImportOpen(false);
    resetModal();
  };

  const handleFile = async (file: File | undefined | null) => {
    if (!file) return;
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (!['xlsx', 'xls', 'csv'].includes(ext)) {
      setError(
        lang === 'ar'
          ? 'صيغة الملف غير مدعومة. يرجى اختيار ملف Excel (.xlsx) أو CSV (.csv).'
          : 'Format non pris en charge. Veuillez importer un fichier .xlsx ou .csv.'
      );
      setParsed(null);
      return;
    }

    setLoading(true);
    setError('');
    setFileName(file.name);
    try {
      const result = await parseSpreadsheetFile(file);
      if (result.rows.length === 0) {
        setError(
          lang === 'ar'
            ? 'الملف فارغ أو لا يحتوي على صفوف بيانات قابلة للاستيراد.'
            : 'Le fichier est vide ou ne contient aucune ligne exploitable.'
        );
        setParsed(null);
      } else {
        setParsed(result);
      }
    } catch {
      setError(
        lang === 'ar'
          ? 'تعذرت قراءة الملف. تأكد من سلامة ملف Excel أو استخدم النموذج الفارغ.'
          : 'Impossible de lire le fichier. Vérifiez le format ou utilisez le modèle.'
      );
      setParsed(null);
    } finally {
      setLoading(false);
    }
  };

  const handleCommit = () => {
    if (!parsed || parsed.rows.length === 0) return;
    onConfirmImport(parsed.rows);
    handleClose();
  };

  const expectedCols = lang === 'ar' ? expectedColumnsAr : expectedColumnsFr;
  const previewHeaders = parsed ? parsed.headers.slice(0, 7) : [];
  const previewRows = parsed ? parsed.rows.slice(0, 15) : [];

  return (
    <>
      <div
        className={`flex flex-wrap items-center gap-2 ${
          compact
            ? ''
            : 'rounded-xl bg-emerald-50/70 border border-emerald-200/70 px-3 py-2'
        }`}
      >
        {!compact && (
          <span className="inline-flex items-center gap-1.5 text-[11px] font-extrabold text-emerald-900 pe-1">
            <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>{lang === 'ar' ? 'أدوات Excel:' : 'Outils Excel :'}</span>
          </span>
        )}
        <button
          type="button"
          onClick={onDownloadTemplate}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-[#1E3A8A] hover:text-[#1E3A8A] text-[11px] font-bold transition-colors whitespace-nowrap"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 text-[#1E3A8A] shrink-0" />
          <span>{lang === 'ar' ? 'تحميل نموذج فارغ' : 'Modèle Excel'}</span>
        </button>
        <button
          type="button"
          onClick={() => setImportOpen(true)}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#0D9488] text-white hover:bg-[#0F766E] text-[11px] font-bold transition-colors whitespace-nowrap shadow-2xs"
        >
          <Upload className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'ar' ? 'استيراد من Excel' : 'Importer Excel'}</span>
        </button>
        <button
          type="button"
          onClick={onExport}
          className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-lg bg-[#1E3A8A] text-white hover:bg-[#172554] text-[11px] font-bold transition-colors whitespace-nowrap shadow-2xs"
        >
          <Download className="w-3.5 h-3.5 shrink-0" />
          <span>{lang === 'ar' ? 'تصدير إلى Excel' : 'Exporter Excel'}</span>
        </button>
      </div>

      {/* Interactive Import Dropzone & Preview Modal */}
      {importOpen && (
        <div
          className="fixed inset-0 z-[85] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-fade-in no-print"
          onClick={handleClose}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-3xl max-h-[90vh] flex flex-col rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 min-w-0">
                <span className="w-10 h-10 rounded-xl bg-emerald-500/12 text-emerald-700 flex items-center justify-center shrink-0">
                  <FileSpreadsheet className="w-5 h-5" />
                </span>
                <div className="min-w-0">
                  <h3 className="text-base font-extrabold text-slate-900 truncate">
                    {lang === 'ar' ? `استيراد من Excel — ${titleAr}` : `Import Excel — ${titleFr}`}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {lang === 'ar'
                      ? 'يدعم ملفات Excel (.xlsx / .xls) وملفات CSV (.csv) بالترميز العربي UTF-8'
                      : 'Compatible .xlsx, .xls et .csv (UTF-8)'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="w-9 h-9 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center"
                aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer'}
              >
                <X className="w-4.5 h-4.5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-5">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setDragging(true);
                }}
                onDragLeave={() => setDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDragging(false);
                  handleFile(e.dataTransfer.files?.[0]);
                }}
                onClick={() => inputRef.current?.click()}
                className={`rounded-2xl border-2 border-dashed p-7 text-center cursor-pointer transition-all space-y-2.5 ${
                  dragging
                    ? 'border-[#0D9488] bg-[#F0FDFA]'
                    : 'border-slate-300 bg-slate-50/70 hover:border-[#0D9488] hover:bg-[#F0FDFA]/50'
                }`}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept=".xlsx,.xls,.csv"
                  className="hidden"
                  onChange={(e) => {
                    handleFile(e.target.files?.[0]);
                    e.target.value = '';
                  }}
                />
                <span className="w-12 h-12 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] mx-auto flex items-center justify-center">
                  <Upload className="w-6 h-6" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {loading
                      ? lang === 'ar'
                        ? 'جاري قراءة الملف وتحليل الصفوف...'
                        : 'Analyse du fichier en cours...'
                      : fileName
                      ? fileName
                      : lang === 'ar'
                      ? 'اسحب ملف Excel / CSV هنا أو اضغط لاختيار ملف'
                      : 'Glissez votre fichier .xlsx / .csv ici ou cliquez pour parcourir'}
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    {lang === 'ar' ? 'الأعمدة المتوقعة: ' : 'Colonnes attendues : '}
                    <span className="font-semibold text-slate-700">
                      {expectedCols.join(' · ')}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onDownloadTemplate();
                  }}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E3A8A] hover:underline pt-1"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>
                    {lang === 'ar'
                      ? 'لا تملك الملف بعد؟ حمّل النموذج الفارغ الجاهز'
                      : 'Télécharger le modèle vierge prêt à remplir'}
                  </span>
                </button>
              </div>

              {error && (
                <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 flex items-center gap-2 text-xs font-bold text-red-700">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              {/* Preview Table */}
              {parsed && parsed.rows.length > 0 && (
                <div className="space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-[#0F766E]">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        {lang === 'ar'
                          ? `تم التعرف على ${parsed.rows.length} سجل جاهز للاستيراد`
                          : `${parsed.rows.length} ligne(s) détectée(s) et prêtes à importer`}
                      </span>
                    </div>
                    {parsed.rows.length > 15 && (
                      <span className="text-[11px] text-slate-500">
                        {lang === 'ar' ? 'عرض أول 15 صفاً للمعاينة' : 'Aperçu des 15 premières lignes'}
                      </span>
                    )}
                  </div>

                  <div className="rounded-xl border border-slate-200 overflow-x-auto max-h-[280px]">
                    <table className="w-full text-xs">
                      <thead className="bg-slate-100 text-slate-700 sticky top-0">
                        <tr>
                          <th className="py-2 px-3 text-start font-bold">#</th>
                          {previewHeaders.map((h) => (
                            <th key={h} className="py-2 px-3 text-start font-bold whitespace-nowrap">
                              {h}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 bg-white">
                        {previewRows.map((r, i) => (
                          <tr key={i} className="hover:bg-slate-50">
                            <td className="py-2 px-3 text-slate-400 tabular-nums">{i + 1}</td>
                            {previewHeaders.map((h) => (
                              <td
                                key={h}
                                className="py-2 px-3 text-slate-800 whitespace-nowrap max-w-[180px] truncate"
                              >
                                {r[h] || '—'}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 border-t border-slate-100 bg-slate-50/70 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={handleClose}
                className="h-10 px-4 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-700 hover:bg-slate-50"
              >
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="button"
                disabled={!parsed || parsed.rows.length === 0}
                onClick={handleCommit}
                className="h-10 px-6 rounded-xl bg-[#0D9488] text-white text-xs sm:text-sm font-bold hover:bg-[#0F766E] disabled:opacity-45 disabled:cursor-not-allowed inline-flex items-center gap-2 shadow-sm transition-colors"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span>
                  {lang === 'ar'
                    ? `تأكيد الاستيراد (${parsed?.rows.length ?? 0})`
                    : `Confirmer l’import (${parsed?.rows.length ?? 0})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
