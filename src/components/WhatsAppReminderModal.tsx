import React, { useEffect, useState } from 'react';
import { Check, Copy, MessageCircle, Send, X } from 'lucide-react';
import type { Language, School, Student } from '../types';
import { formatDZD } from '../i18n';

interface WhatsAppReminderModalProps {
  open: boolean;
  onClose: () => void;
  student: Student | null;
  school: School;
  lang: Language;
  onSent: (student: Student) => void;
}

export const WhatsAppReminderModal: React.FC<WhatsAppReminderModalProps> = ({
  open,
  onClose,
  student,
  school,
  lang,
  onSent,
}) => {
  const [msgLang, setMsgLang] = useState<Language>(lang);
  const [message, setMessage] = useState('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    setMsgLang(lang);
  }, [lang, open]);

  useEffect(() => {
    if (!student) return;
    if (msgLang === 'ar') {
      setMessage(
        `السلام عليكم ${student.parentNameAr}،\nنحييكم من ${school.nameAr}.\nنود تذكيركم بلطف بأن اشتراك شهر ديسمبر 2026 للتلميذ(ة) ${student.fullNameAr} بمبلغ ${formatDZD(student.monthlyFee, 'ar')} لا يزال قيد الانتظار.\nيمكنكم التسوية مباشرة لدى الإدارة أو عبر البطاقة الذهبية من تطبيق أولياء الأمور.\nشكراً لثقتكم الدائمة. — إدارة ${school.shortNameAr}`
      );
    } else {
      setMessage(
        `Bonjour ${student.parentNameFr},\nL'équipe de ${school.nameFr} vous rappelle aimablement que la mensualité de décembre 2026 pour ${student.fullNameFr} (${formatDZD(student.monthlyFee, 'fr')}) est en attente de règlement.\nVous pouvez régler à la direction ou via carte Edahabia / CIB depuis l'application Parent.\nMerci pour votre confiance. — ${school.shortNameFr}`
      );
    }
    setCopied(false);
  }, [student, school, msgLang]);

  if (!open || !student) return null;

  const handleCopy = () => {
    void navigator.clipboard?.writeText(message);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/55 backdrop-blur-xs p-0 sm:p-4 animate-fade-in no-print"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl overflow-hidden animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-gradient-to-r from-[#0D9488] to-[#0F766E] px-6 py-4 text-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <MessageCircle className="w-5 h-5 shrink-0" />
            <div className="min-w-0">
              <h3 className="text-base font-extrabold truncate">
                {lang === 'ar' ? 'تذكير آلي عبر واتساب / SMS' : 'Rappel automatisé WhatsApp / SMS'}
              </h3>
              <p dir="ltr" className="text-[11px] text-teal-100 tabular-nums text-start">
                {student.parentPhone}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-white/80 hover:bg-white/15"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-600">
              {lang === 'ar' ? 'لغة الرسالة:' : 'Langue du message :'}
            </span>
            <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100">
              <button
                type="button"
                onClick={() => setMsgLang('ar')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  msgLang === 'ar' ? 'bg-[#1E3A8A] text-white' : 'text-slate-600'
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => setMsgLang('fr')}
                className={`px-3 py-1 rounded-lg text-xs font-bold transition-colors ${
                  msgLang === 'fr' ? 'bg-[#1E3A8A] text-white' : 'text-slate-600'
                }`}
              >
                Français
              </button>
            </div>
          </div>

          {/* WhatsApp bubble preview */}
          <div className="rounded-2xl bg-[#ECFDF5] border border-emerald-200/80 p-3.5">
            <textarea
              rows={6}
              dir={msgLang === 'ar' ? 'rtl' : 'ltr'}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              className="w-full bg-transparent text-sm text-slate-800 outline-none resize-none leading-relaxed"
            />
          </div>

          <div className="flex items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="h-11 px-4 rounded-xl border border-slate-200 bg-white text-sm font-bold text-slate-700 hover:bg-slate-50 inline-flex items-center gap-1.5"
            >
              {copied ? <Check className="w-4 h-4 text-[#0D9488]" /> : <Copy className="w-4 h-4" />}
              <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copié') : lang === 'ar' ? 'نسخ' : 'Copier'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                onSent(student);
                onClose();
              }}
              className="flex-1 h-11 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] transition-colors inline-flex items-center justify-center gap-2 shadow-sm"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>
                {lang === 'ar' ? 'إرسال التذكير الآن (محاكاة)' : 'Envoyer le rappel (simulé)'}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
