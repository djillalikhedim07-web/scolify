import React, { useRef, useState } from 'react';
import {
  Download,
  Eye,
  FileAudio,
  FileImage,
  FileText,
  FileVideo,
  Paperclip,
  Play,
  Square,
  Upload,
  Volume2,
  X,
} from 'lucide-react';
import type { AttachmentFormat, HomeworkAttachment, Language } from '../types';
import { detectAttachmentFormat, formatFileSize } from '../utils/pedagogy';
import { ACTIVITY_PHOTO_PRESETS } from '../data/initialData';

export const FORMAT_META: Record<
  AttachmentFormat,
  {
    label: string;
    chipClass: string;
    iconClass: string;
  }
> = {
  pdf: {
    label: 'PDF',
    chipClass: 'bg-red-500/10 text-red-700 border-red-200',
    iconClass: 'text-red-600',
  },
  image: {
    label: 'JPG/PNG',
    chipClass: 'bg-[#0D9488]/10 text-[#0F766E] border-[#0D9488]/25',
    iconClass: 'text-[#0D9488]',
  },
  docx: {
    label: 'DOCX',
    chipClass: 'bg-[#1E3A8A]/10 text-[#1E3A8A] border-[#1E3A8A]/20',
    iconClass: 'text-[#1E3A8A]',
  },
  audio: {
    label: 'AUDIO',
    chipClass: 'bg-[#F59E0B]/15 text-[#92400E] border-[#F59E0B]/30',
    iconClass: 'text-[#D97706]',
  },
  video: {
    label: 'VIDEO',
    chipClass: 'bg-indigo-500/10 text-indigo-700 border-indigo-200',
    iconClass: 'text-indigo-600',
  },
};

const FormatIcon: React.FC<{ format: AttachmentFormat; className?: string }> = ({
  format,
  className = 'w-4 h-4',
}) => {
  switch (format) {
    case 'image':
      return <FileImage className={className} />;
    case 'audio':
      return <FileAudio className={className} />;
    case 'video':
      return <FileVideo className={className} />;
    default:
      return <FileText className={className} />;
  }
};

interface AttachmentChipsProps {
  attachments?: HomeworkAttachment[];
  lang: Language;
  onPreview: (att: HomeworkAttachment) => void;
  onRemove?: (attId: string) => void;
  compact?: boolean;
}

export const AttachmentChips: React.FC<AttachmentChipsProps> = ({
  attachments = [],
  lang,
  onPreview,
  onRemove,
  compact = false,
}) => {
  if (attachments.length === 0) return null;

  return (
    <div className="flex flex-wrap gap-2">
      {attachments.map((att) => {
        const meta = FORMAT_META[att.format];
        return (
          <div
            key={att.id}
            className={`group flex items-center gap-2 rounded-xl border bg-white px-2.5 py-1.5 text-xs transition-all hover:shadow-xs max-w-full ${
              compact ? 'py-1.5' : 'py-2'
            } ${meta.chipClass}`}
          >
            <button
              type="button"
              onClick={() => onPreview(att)}
              className="flex items-center gap-2 min-w-0 text-start"
            >
              <span className={`shrink-0 ${meta.iconClass}`}>
                <FormatIcon format={att.format} className="w-4 h-4" />
              </span>
              <span className="min-w-0">
                <span className="block font-bold text-slate-900 truncate max-w-[155px] sm:max-w-[200px]">
                  {att.name}
                </span>
                <span className="flex items-center gap-1.5 text-[10px] font-semibold opacity-85">
                  <span>{meta.label}</span>
                  <span>·</span>
                  <span dir="ltr" className="tabular-nums">
                    {att.sizeLabel}
                  </span>
                </span>
              </span>
              <Eye className="w-3.5 h-3.5 opacity-60 group-hover:opacity-100 shrink-0 ms-0.5" />
            </button>
            {onRemove && (
              <button
                type="button"
                onClick={() => onRemove(att.id)}
                className="p-0.5 rounded-md hover:bg-slate-900/10 text-slate-500 hover:text-red-600 shrink-0"
                aria-label={lang === 'ar' ? 'إزالة الملف' : 'Retirer'}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        );
      })}
    </div>
  );
};

interface HomeworkAttachmentUploaderProps {
  attachments: HomeworkAttachment[];
  onChange: (next: HomeworkAttachment[]) => void;
  lang: Language;
}

const SAMPLE_ATTACHMENTS: Omit<HomeworkAttachment, 'id'>[] = [
  {
    name: 'Fiche_exercices.pdf',
    format: 'pdf',
    sizeLabel: '950 KB',
    mimeType: 'application/pdf',
    url: '#demo-pdf-sample',
    isDemoPreview: true,
  },
  {
    name: 'Modele_activite.jpg',
    format: 'image',
    sizeLabel: '420 KB',
    mimeType: 'image/jpeg',
    url: ACTIVITY_PHOTO_PRESETS[1].url,
    isDemoPreview: true,
  },
  {
    name: 'Guide_parent.docx',
    format: 'docx',
    sizeLabel: '160 KB',
    mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    url: '#demo-docx-sample',
    isDemoPreview: true,
  },
  {
    name: 'Consigne_vocale.mp3',
    format: 'audio',
    sizeLabel: '580 KB',
    mimeType: 'audio/mpeg',
    url: '#demo-audio-sample',
    isDemoPreview: true,
  },
];

export const HomeworkAttachmentUploader: React.FC<HomeworkAttachmentUploaderProps> = ({
  attachments,
  onChange,
  lang,
}) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [previewAtt, setPreviewAtt] = useState<HomeworkAttachment | null>(null);

  const handleFilesSelected = (e: React.ChangeEvent<HTMLInputElement>) => {
    const fileList = Array.from(e.target.files ?? []);
    if (fileList.length === 0) return;

    Promise.all(
      fileList.map(
        (file) =>
          new Promise<HomeworkAttachment>((resolve) => {
            const format = detectAttachmentFormat(file);
            const reader = new FileReader();
            reader.onload = () => {
              const result = typeof reader.result === 'string' ? reader.result : '';
              resolve({
                id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                format,
                sizeLabel: formatFileSize(file.size),
                mimeType: file.type || 'application/octet-stream',
                url: result,
              });
            };
            reader.onerror = () => {
              resolve({
                id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                name: file.name,
                format,
                sizeLabel: formatFileSize(file.size),
                mimeType: file.type || 'application/octet-stream',
                url: '',
              });
            };
            reader.readAsDataURL(file);
          })
      )
    ).then((loaded) => {
      onChange([...attachments, ...loaded.filter((a) => a.url)]);
    });
    e.target.value = '';
  };

  const addSample = (sample: Omit<HomeworkAttachment, 'id'>) => {
    const exists = attachments.some((a) => a.name === sample.name);
    if (exists) return;
    onChange([
      ...attachments,
      { ...sample, id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}` },
    ]);
  };

  return (
    <div className="space-y-3 rounded-2xl bg-slate-50/80 border border-dashed border-slate-300 p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-700">
          <Paperclip className="w-4 h-4 text-[#1E3A8A]" />
          <span>
            {lang === 'ar'
              ? 'مرفقات الواجب (PDF، صور، Word، صوت/فيديو)'
              : 'Pièces jointes (PDF, images, DOCX, audio/vidéo)'}
          </span>
        </div>
        <input
          ref={inputRef}
          type="file"
          multiple
          accept=".pdf,.doc,.docx,image/*,audio/*,video/*"
          onChange={handleFilesSelected}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="h-8 px-3 rounded-lg bg-[#1E3A8A] text-white text-[11px] font-bold hover:bg-[#172554] inline-flex items-center gap-1.5"
        >
          <Upload className="w-3.5 h-3.5" />
          <span>{lang === 'ar' ? 'رفع ملفات' : 'Ajouter fichiers'}</span>
        </button>
      </div>

      {/* Quick sample pills for easy demo testing */}
      <div className="flex flex-wrap items-center gap-1.5 text-[11px]">
        <span className="text-slate-500 font-semibold me-1">
          {lang === 'ar' ? 'نماذج سريعة:' : 'Exemples :'}
        </span>
        {SAMPLE_ATTACHMENTS.map((s) => (
          <button
            key={s.name}
            type="button"
            onClick={() => addSample(s)}
            className="px-2 py-0.5 rounded-lg border border-slate-200 bg-white text-slate-600 hover:border-[#0D9488] hover:text-[#0F766E] font-bold transition-colors"
          >
            + {FORMAT_META[s.format].label}
          </button>
        ))}
      </div>

      {attachments.length > 0 && (
        <AttachmentChips
          attachments={attachments}
          lang={lang}
          onPreview={setPreviewAtt}
          onRemove={(id) => onChange(attachments.filter((a) => a.id !== id))}
          compact
        />
      )}

      <AttachmentPreviewModal
        attachment={previewAtt}
        onClose={() => setPreviewAtt(null)}
        lang={lang}
      />
    </div>
  );
};

interface AttachmentPreviewModalProps {
  attachment: HomeworkAttachment | null;
  onClose: () => void;
  lang: Language;
}

export const AttachmentPreviewModal: React.FC<AttachmentPreviewModalProps> = ({
  attachment,
  onClose,
  lang,
}) => {
  const [playingTone, setPlayingTone] = useState(false);
  const timerRef = useRef<number | null>(null);

  if (!attachment) return null;

  const meta = FORMAT_META[attachment.format];
  const isRealDataUrl =
    attachment.url.startsWith('data:') ||
    attachment.url.startsWith('blob:') ||
    attachment.url.startsWith('http');

  const handleToggleDemoAudio = () => {
    if (playingTone) {
      if (timerRef.current) window.clearTimeout(timerRef.current);
      setPlayingTone(false);
      return;
    }
    setPlayingTone(true);
    try {
      const ctx = new window.AudioContext();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(523.25, ctx.currentTime);
      osc.frequency.setValueAtTime(659.25, ctx.currentTime + 0.35);
      osc.frequency.setValueAtTime(783.99, ctx.currentTime + 0.7);
      gain.gain.setValueAtTime(0.08, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 1.4);
      timerRef.current = window.setTimeout(() => {
        setPlayingTone(false);
        ctx.close().catch(() => undefined);
      }, 1500);
    } catch {
      timerRef.current = window.setTimeout(() => setPlayingTone(false), 1500);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 no-print animate-fade-in"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-lg rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${meta.chipClass}`}>
              <FormatIcon format={attachment.format} className="w-4.5 h-4.5" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold text-slate-900 truncate">{attachment.name}</p>
              <p className="text-[11px] text-slate-500 font-semibold">
                {meta.label} · {attachment.sizeLabel}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 shrink-0"
            aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer'}
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-4">
          {attachment.format === 'image' && isRealDataUrl ? (
            <div className="rounded-2xl overflow-hidden bg-slate-100 border border-slate-200 max-h-[60vh]">
              <img
                src={attachment.url}
                alt={attachment.name}
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain max-h-[55vh]"
              />
            </div>
          ) : attachment.format === 'audio' ? (
            isRealDataUrl && !attachment.isDemoPreview ? (
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-5 space-y-3 text-center">
                <Volume2 className="w-8 h-8 text-[#D97706] mx-auto" />
                <audio controls src={attachment.url} className="w-full" />
              </div>
            ) : (
              <div className="rounded-2xl bg-amber-50/70 border border-amber-200 p-6 text-center space-y-3">
                <span className="w-14 h-14 rounded-2xl bg-[#F59E0B] text-slate-950 flex items-center justify-center mx-auto shadow-sm">
                  <Volume2 className="w-7 h-7" />
                </span>
                <div>
                  <p className="text-sm font-extrabold text-slate-900">
                    {lang === 'ar' ? 'تسجيل صوتي للتوجيهات' : 'Consigne audio'}
                  </p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {lang === 'ar'
                      ? 'اضغط تشغيل للاستماع إلى معاينة صوتية مرفقة بالواجب.'
                      : 'Appuyez sur lecture pour écouter la consigne vocale.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleToggleDemoAudio}
                  className="h-10 px-5 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554] inline-flex items-center gap-2"
                >
                  {playingTone ? <Square className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                  <span>
                    {playingTone
                      ? lang === 'ar'
                        ? 'إيقاف المعاينة'
                        : 'Arrêter'
                      : lang === 'ar'
                      ? 'تشغيل التسجيل'
                      : 'Écouter'}
                  </span>
                </button>
              </div>
            )
          ) : attachment.format === 'video' && isRealDataUrl ? (
            <video controls src={attachment.url} className="w-full rounded-2xl bg-slate-950 max-h-[55vh]" />
          ) : (
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-6 space-y-3 text-center">
              <span className={`w-14 h-14 rounded-2xl border flex items-center justify-center mx-auto ${meta.chipClass}`}>
                <FormatIcon format={attachment.format} className="w-7 h-7" />
              </span>
              <p className="text-sm font-extrabold text-slate-900">{attachment.name}</p>
              <p className="text-xs text-slate-600 leading-relaxed max-w-sm mx-auto">
                {lang === 'ar'
                  ? `ملف ${meta.label} جاهز للعرض والتحميل (${attachment.sizeLabel}) ضمن كراس الواجبات المنزلية.`
                  : `Document ${meta.label} prêt à être consulté ou téléchargé (${attachment.sizeLabel}).`}
              </p>
              {isRealDataUrl && !attachment.isDemoPreview && attachment.format === 'pdf' && (
                <iframe
                  title={attachment.name}
                  src={attachment.url}
                  className="w-full h-64 rounded-xl border border-slate-200 bg-white"
                />
              )}
            </div>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-1">
            {isRealDataUrl && !attachment.isDemoPreview && (
              <a
                href={attachment.url}
                download={attachment.name}
                className="h-10 px-4 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] inline-flex items-center gap-1.5"
              >
                <Download className="w-4 h-4" />
                <span>{lang === 'ar' ? 'تحميل الملف' : 'Télécharger'}</span>
              </a>
            )}
            <button
              type="button"
              onClick={onClose}
              className="h-10 px-5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
            >
              {lang === 'ar' ? 'إغلاق' : 'Fermer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
