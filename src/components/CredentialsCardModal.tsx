import React, { useState } from 'react';
import {
  Check,
  Copy,
  KeyRound,
  Printer,
  ShieldCheck,
  Smartphone,
  User,
  X,
} from 'lucide-react';
import type { Language, UserCredentialRecord } from '../types';
import { BrandMark } from './BrandMark';
import { QRCodeMark } from './QRCodeMark';
import { TODAY_ISO } from '../data/initialData';
import { formatShortDate } from '../i18n';

interface CredentialsCardModalProps {
  credential: UserCredentialRecord | null;
  lang: Language;
  onClose: () => void;
  onCopied?: (message: string) => void;
}

export const CredentialsCardModal: React.FC<CredentialsCardModalProps> = ({
  credential,
  lang,
  onClose,
  onCopied,
}) => {
  const [copiedField, setCopiedField] = useState<'user' | 'pass' | null>(null);

  if (!credential) return null;

  const isParent = credential.role === 'parent';

  const handleCopy = async (value: string, field: 'user' | 'pass') => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // Clipboard API may be blocked in some iframes
    }
    setCopiedField(field);
    onCopied?.(
      lang === 'ar'
        ? field === 'user'
          ? 'تم نسخ اسم المستخدم / رقم الهاتف'
          : 'تم نسخ كلمة المرور المؤقتة'
        : field === 'user'
        ? 'Identifiant copié'
        : 'Mot de passe temporaire copié'
    );
    window.setTimeout(() => setCopiedField(null), 2000);
  };

  const qrSeed = `SCOLIFY-LOGIN:${credential.schoolCode}:${credential.role}:${credential.username}`;

  return (
    <div
      className="fixed inset-0 z-[75] flex items-center justify-center bg-slate-900/65 backdrop-blur-xs p-4 animate-fade-in print-modal-backdrop"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="keep-light w-full max-w-lg rounded-3xl bg-white text-slate-900 shadow-2xl border border-slate-200 overflow-hidden print-area animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Banner */}
        <div
          className={`px-6 py-5 text-white flex items-start justify-between gap-4 ${
            isParent
              ? 'bg-gradient-to-l from-[#1E3A8A] via-[#1C3275] to-[#0D9488]'
              : 'bg-gradient-to-l from-[#1E3A8A] via-[#0F4C5C] to-[#0D9488]'
          }`}
        >
          <div className="space-y-1.5">
            <BrandMark variant="lockup" theme="dark" className="w-8 h-8" />
            <p className="text-xs font-bold text-teal-200 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {lang === 'ar'
                  ? 'بطاقة معلومات الدخول الرسمية'
                  : 'Carte officielle d’accès'}
              </span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-xl text-white/80 hover:bg-white/15 hover:text-white transition-colors no-print"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Printable Card Body */}
        <div className="p-6 space-y-5 bg-white text-slate-900">
          {/* Holder & Institution Info */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-dashed border-slate-300">
            <div className="space-y-1 min-w-0">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold bg-[#1E3A8A]/10 text-[#1E3A8A]">
                {isParent ? (
                  <Smartphone className="w-3 h-3" />
                ) : (
                  <User className="w-3 h-3" />
                )}
                <span>
                  {isParent
                    ? lang === 'ar'
                      ? 'حساب ولي الأمر'
                      : 'Compte Parent'
                    : lang === 'ar'
                    ? 'حساب موظف / مربية'
                    : 'Compte Personnel'}
                </span>
              </span>
              <h2 className="text-lg font-extrabold text-slate-900 truncate pt-1">
                {lang === 'ar'
                  ? credential.displayNameAr
                  : credential.displayNameFr}
              </h2>
              <p className="text-xs font-semibold text-slate-600 truncate">
                {lang === 'ar' ? credential.subtitleAr : credential.subtitleFr}
              </p>
              <p className="text-[11px] font-bold text-[#0F766E] truncate">
                {lang === 'ar'
                  ? credential.schoolNameAr
                  : credential.schoolNameFr}
              </p>
            </div>

            <div className="shrink-0 flex flex-col items-center gap-1">
              <QRCodeMark seed={qrSeed} size={82} darkColor="#1E3A8A" />
              <span className="text-[10px] font-bold text-slate-500">
                {lang === 'ar' ? 'رمز الدخول السريع' : 'QR de connexion'}
              </span>
            </div>
          </div>

          {/* Credentials Box */}
          <div className="space-y-3">
            <div className="rounded-2xl bg-slate-50 border border-slate-200 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-slate-500">
                  {isParent
                    ? lang === 'ar'
                      ? 'رقم الهاتف / اسم المستخدم'
                      : 'Téléphone / Identifiant'
                    : lang === 'ar'
                    ? 'اسم المستخدم / البريد الإلكتروني'
                    : 'Identifiant / Email'}
                </p>
                <p
                  dir="ltr"
                  className="text-sm font-extrabold font-mono text-[#1E3A8A] truncate mt-0.5 text-start"
                >
                  {credential.username}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(credential.username, 'user')}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-slate-200 bg-white text-[11px] font-bold text-slate-700 hover:border-[#0D9488] hover:text-[#0F766E] transition-colors shrink-0 no-print"
              >
                {copiedField === 'user' ? (
                  <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{lang === 'ar' ? 'نسخ' : 'Copier'}</span>
              </button>
            </div>

            <div className="rounded-2xl bg-amber-50/75 border border-amber-200 p-3.5 flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-[11px] font-bold text-[#92400E] inline-flex items-center gap-1">
                  <KeyRound className="w-3 h-3" />
                  <span>
                    {lang === 'ar'
                      ? 'كلمة المرور المؤقتة'
                      : 'Mot de passe temporaire'}
                  </span>
                </p>
                <p
                  dir="ltr"
                  className="text-base font-extrabold font-mono tracking-wider text-slate-900 mt-0.5 text-start"
                >
                  {credential.tempPassword}
                </p>
              </div>
              <button
                type="button"
                onClick={() => handleCopy(credential.tempPassword, 'pass')}
                className="inline-flex items-center gap-1 h-8 px-2.5 rounded-lg border border-amber-300 bg-white text-[11px] font-bold text-[#92400E] hover:bg-amber-100 transition-colors shrink-0 no-print"
              >
                {copiedField === 'pass' ? (
                  <Check className="w-3.5 h-3.5 text-[#0D9488]" />
                ) : (
                  <Copy className="w-3.5 h-3.5" />
                )}
                <span>{lang === 'ar' ? 'نسخ' : 'Copier'}</span>
              </button>
            </div>
          </div>

          <div className="rounded-xl bg-[#F0FDFA] border border-[#0D9488]/20 px-4 py-3 text-[11px] leading-relaxed text-[#0F766E] font-semibold">
            {isParent
              ? lang === 'ar'
                ? 'يمكن لولي الأمر تسجيل الدخول عبر رقم الهاتف ورمز التحقق (OTP) أو باستخدام بيانات البطاقة أعلاه، ويُنصح بتغيير كلمة المرور بعد أول دخول.'
                : 'Le parent peut se connecter via numéro de téléphone + code OTP ou avec ces identifiants.'
              : lang === 'ar'
              ? 'يرجى تسليم هذه البطاقة مباشرة للموظف(ة) لتفعيل حسابه والوصول إلى الفوج المخصص له.'
              : 'Remettez cette carte directement au membre du personnel pour activer son accès.'}
          </div>

          <div className="flex items-center justify-between text-[10px] text-slate-400 font-semibold pt-1">
            <span>
              {lang === 'ar' ? 'تاريخ الإصدار:' : 'Émise le :'}{' '}
              {formatShortDate(TODAY_ISO, lang)}
            </span>
            <span dir="ltr">Scolify Portal · {credential.schoolCode}</span>
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2.5 pt-2 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="flex-1 h-11 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-bold inline-flex items-center justify-center gap-2 shadow-sm transition-colors"
            >
              <Printer className="w-4 h-4" />
              <span>
                {lang === 'ar'
                  ? 'طباعة بطاقة الدخول'
                  : 'Imprimer la carte'}
              </span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="h-11 px-5 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors"
            >
              {lang === 'ar' ? 'إغلاق' : 'Fermer'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
