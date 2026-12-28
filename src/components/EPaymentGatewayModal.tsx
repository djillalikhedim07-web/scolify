import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  MessageSquareText,
  Printer,
  ShieldCheck,
  X,
} from 'lucide-react';
import type { EPaymentMethod, Language } from '../types';
import { formatDZD, tr } from '../i18n';
import { generateSatimRef } from '../data/tuitionPackages';

export interface EPaymentResult {
  method: EPaymentMethod;
  methodAr: string;
  methodFr: string;
  transactionRef: string;
  amount: number;
  cardLast4: string;
}

interface EPaymentGatewayModalProps {
  open: boolean;
  onClose: () => void;
  lang: Language;
  studentName: string;
  schoolName: string;
  description: string;
  amount: number;
  onSuccess: (result: EPaymentResult) => void;
  onPrintReceipt?: (result: EPaymentResult) => void;
}

export const EPaymentGatewayModal: React.FC<EPaymentGatewayModalProps> = ({
  open,
  onClose,
  lang,
  studentName,
  schoolName,
  description,
  amount,
  onSuccess,
  onPrintReceipt,
}) => {
  const [step, setStep] = useState<'card' | 'otp' | 'processing' | 'success'>('card');
  const [method, setMethod] = useState<EPaymentMethod>('edahabia');
  const [cardNumber, setCardNumber] = useState('6280 0512 4481 9032');
  const [holderName, setHolderName] = useState('KARIM BENAISSA');
  const [expiry, setExpiry] = useState('09/28');
  const [cvv, setCvv] = useState('418');
  const [otpInput, setOtpInput] = useState('');
  const [expectedOtp, setExpectedOtp] = useState('482915');
  const [countdown, setCountdown] = useState(60);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<EPaymentResult | null>(null);

  useEffect(() => {
    if (!open) return;
    setStep('card');
    setError(null);
    setOtpInput('');
    setResult(null);
    setCountdown(60);
  }, [open]);

  useEffect(() => {
    if (step !== 'otp' || countdown <= 0) return;
    const t = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(t);
  }, [step, countdown]);

  if (!open) return null;

  const formatCardNumber = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    return digits.replace(/(.{4})/g, '$1 ').trim();
  };

  const handleMethodPick = (next: EPaymentMethod) => {
    setMethod(next);
    setCardNumber(next === 'edahabia' ? '6280 0512 4481 9032' : '5061 2300 7845 1129');
  };

  const handleProceedToOtp = (e: React.FormEvent) => {
    e.preventDefault();
    const digits = cardNumber.replace(/\D/g, '');
    if (digits.length < 12) {
      setError(
        tr(
          lang,
          'يرجى إدخال رقم بطاقة صالح.',
          'Veuillez saisir un numéro de carte valide.',
          'Please enter a valid card number.'
        )
      );
      return;
    }
    if (!holderName.trim() || expiry.trim().length < 4 || cvv.trim().length < 3) {
      setError(
        tr(
          lang,
          'يرجى استكمال بيانات البطاقة (الاسم، الصلاحية، CVV).',
          'Veuillez compléter les champs de la carte.',
          'Please complete all card details.'
        )
      );
      return;
    }
    setError(null);
    const code = String(Math.floor(100000 + Math.random() * 899999));
    setExpectedOtp(code);
    setOtpInput('');
    setCountdown(60);
    setStep('otp');
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() !== expectedOtp) {
      setError(
        tr(
          lang,
          'رمز التحقق غير صحيح. يرجى إدخال الرمز الظاهر في رسالة SMS التجريبية.',
          'Code OTP incorrect. Saisissez le code SMS affiché.',
          'Invalid OTP code. Enter the simulated SMS code shown above.'
        )
      );
      return;
    }
    setError(null);
    setStep('processing');
    window.setTimeout(() => {
      const ref = generateSatimRef();
      const digits = cardNumber.replace(/\D/g, '');
      const payResult: EPaymentResult = {
        method,
        methodAr:
          method === 'edahabia'
            ? 'البطاقة الذهبية (Edahabia) — إلكتروني'
            : 'بطاقة CIB البنكية — إلكتروني',
        methodFr:
          method === 'edahabia'
            ? 'Carte Edahabia — Paiement en ligne'
            : 'Carte CIB — Paiement en ligne',
        transactionRef: ref,
        amount,
        cardLast4: digits.slice(-4),
      };
      setResult(payResult);
      setStep('success');
      onSuccess(payResult);
    }, 1100);
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/70 text-sm text-slate-900 font-semibold outline-none focus:bg-white focus:border-[#0D9488] transition-colors';

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-950/65 backdrop-blur-xs p-3 sm:p-4 animate-fade-in no-print"
      onClick={step === 'processing' ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-3xl bg-white shadow-2xl border border-slate-200 animate-slide-up"
        onClick={(e) => e.stopPropagation()}
      >
        {/* SATIM-style Algerian Gateway Header */}
        <div
          className={`p-5 text-white relative transition-colors ${
            method === 'edahabia'
              ? 'bg-gradient-to-br from-[#B45309] via-[#D97706] to-[#1E3A8A]'
              : 'bg-gradient-to-br from-[#1E3A8A] via-[#0F172A] to-[#0D9488]'
          }`}
        >
          {step !== 'processing' && (
            <button
              type="button"
              onClick={onClose}
              className="absolute top-4 end-4 p-1.5 rounded-lg text-white/80 hover:bg-white/15"
              aria-label={tr(lang, 'إغلاق', 'Fermer', 'Close')}
            >
              <X className="w-5 h-5" />
            </button>
          )}
          <div className="flex items-center gap-2 text-[11px] font-bold text-white/90 mb-2">
            <ShieldCheck className="w-4 h-4 text-emerald-300" />
            <span>
              {tr(
                lang,
                'بوابة الدفع الإلكتروني المؤمّنة — SATIM الجزائر',
                'Passerelle e-paiement sécurisée — SATIM Algérie',
                'Secure E-Payment Gateway — SATIM Algeria'
              )}
            </span>
          </div>
          <div className="flex items-end justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs text-white/80 truncate">{schoolName}</p>
              <p className="text-sm font-extrabold truncate mt-0.5">{studentName}</p>
              <p className="text-[11px] text-white/80 truncate">{description}</p>
            </div>
            <div className="text-end shrink-0 tabular-nums">
              <p className="text-[10px] text-white/75">
                {tr(lang, 'المبلغ المطلوب', 'Montant à payer', 'Total Due')}
              </p>
              <p className="text-xl font-extrabold leading-tight">{formatDZD(amount, lang)}</p>
            </div>
          </div>
        </div>

        {/* Body */}
        <div className="p-5 sm:p-6">
          {step === 'card' && (
            <form onSubmit={handleProceedToOtp} className="space-y-4">
              {/* Method selector */}
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => handleMethodPick('edahabia')}
                  className={`p-3 rounded-2xl border-2 text-start transition-all ${
                    method === 'edahabia'
                      ? 'border-amber-500 bg-amber-50 ring-1 ring-amber-400/40'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-extrabold text-amber-800">ALGÉRIE POSTE</span>
                    <CreditCard className="w-4 h-4 text-amber-600" />
                  </div>
                  <p className="text-xs font-extrabold text-slate-900">
                    {tr(lang, 'البطاقة الذهبية', 'Edahabia', 'Edahabia Card')}
                  </p>
                </button>

                <button
                  type="button"
                  onClick={() => handleMethodPick('cib')}
                  className={`p-3 rounded-2xl border-2 text-start transition-all ${
                    method === 'cib'
                      ? 'border-[#1E3A8A] bg-blue-50 ring-1 ring-[#1E3A8A]/30'
                      : 'border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-[11px] font-extrabold text-[#1E3A8A]">SATIM / CIB</span>
                    <CreditCard className="w-4 h-4 text-[#0D9488]" />
                  </div>
                  <p className="text-xs font-extrabold text-slate-900">
                    {tr(lang, 'بطاقة CIB', 'Carte CIB', 'CIB Card')}
                  </p>
                </button>
              </div>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-slate-700">
                  {tr(lang, 'رقم البطاقة', 'Numéro de carte', 'Card Number')}
                </span>
                <input
                  dir="ltr"
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="6280 0512 XXXX XXXX"
                  className={`${inputClass} font-mono tabular-nums tracking-wider`}
                />
              </label>

              <label className="block space-y-1">
                <span className="text-xs font-bold text-slate-700">
                  {tr(lang, 'الاسم على البطاقة', 'Titulaire de la carte', 'Cardholder Name')}
                </span>
                <input
                  dir="ltr"
                  value={holderName}
                  onChange={(e) => setHolderName(e.target.value.toUpperCase())}
                  className={`${inputClass} uppercase`}
                />
              </label>

              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    {tr(lang, 'تاريخ الانتهاء', 'Expiration', 'Expiry Date')}
                  </span>
                  <input
                    dir="ltr"
                    value={expiry}
                    onChange={(e) => setExpiry(e.target.value)}
                    placeholder="MM/YY"
                    maxLength={5}
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-bold text-slate-700">
                    {tr(lang, 'رمز الأمان CVV2', 'Code CVV2', 'CVV2 Code')}
                  </span>
                  <input
                    dir="ltr"
                    value={cvv}
                    onChange={(e) => setCvv(e.target.value.replace(/\D/g, '').slice(0, 4))}
                    placeholder="123"
                    className={`${inputClass} font-mono tabular-nums`}
                  />
                </label>
              </div>

              {error && (
                <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="rounded-xl bg-slate-50 border border-slate-200 px-3 py-2 flex items-center gap-2 text-[11px] text-slate-500">
                <Lock className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
                <span>
                  {tr(
                    lang,
                    'بوابة محاكاة آمنة لأغراض العرض — لا يتم خصم أي مبلغ حقيقي.',
                    'Passerelle simulée sécurisée — aucun débit réel effectué.',
                    'Simulated secure gateway for demo — no real funds are charged.'
                  )}
                </span>
              </div>

              <button
                type="submit"
                className="w-full h-12 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-sm font-extrabold shadow-sm transition-colors flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>
                  {tr(
                    lang,
                    'متابعة وتأكيد برمز SMS',
                    'Continuer vers le code SMS',
                    'Continue to SMS Verification'
                  )}
                </span>
              </button>
            </form>
          )}

          {step === 'otp' && (
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="rounded-2xl bg-teal-50 border border-teal-200 p-3.5 flex items-start gap-2.5">
                <MessageSquareText className="w-5 h-5 text-[#0D9488] shrink-0 mt-0.5" />
                <div className="space-y-1 text-xs">
                  <p className="font-extrabold text-[#0F766E]">
                    {tr(
                      lang,
                      'رسالة SMS تجريبية من SATIM / بريد الجزائر',
                      'SMS simulé — SATIM / Algérie Poste',
                      'Simulated SMS — SATIM / Algérie Poste'
                    )}
                  </p>
                  <p className="text-slate-700">
                    {tr(
                      lang,
                      `رمز التأكيد لدفع ${formatDZD(amount, lang)} هو:`,
                      `Votre code OTP pour ${formatDZD(amount, lang)} est :`,
                      `Your OTP verification code for ${formatDZD(amount, lang)} is:`
                    )}{' '}
                    <button
                      type="button"
                      onClick={() => setOtpInput(expectedOtp)}
                      className="font-mono font-extrabold text-[#1E3A8A] underline underline-offset-2 px-1"
                    >
                      {expectedOtp}
                    </button>
                  </p>
                </div>
              </div>

              <label className="block space-y-1.5 text-center">
                <span className="text-xs font-bold text-slate-700">
                  {tr(
                    lang,
                    'أدخل رمز التحقق المكون من 6 أرقام',
                    'Saisissez le code OTP à 6 chiffres',
                    'Enter the 6-digit verification code'
                  )}
                </span>
                <input
                  dir="ltr"
                  value={otpInput}
                  onChange={(e) => setOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="••••••"
                  autoFocus
                  className="w-full h-13 rounded-2xl border-2 border-slate-200 focus:border-[#0D9488] bg-slate-50 focus:bg-white text-center text-2xl font-mono font-extrabold tracking-[0.4em] text-[#1E3A8A] outline-none"
                />
              </label>

              <p className="text-center text-[11px] font-semibold text-slate-500 tabular-nums">
                {countdown > 0
                  ? tr(
                      lang,
                      `صلاحية الرمز تنتهي خلال ${countdown} ثانية`,
                      `Code valide pendant ${countdown}s`,
                      `Code expires in ${countdown}s`
                    )
                  : tr(lang, 'انتهت المهلة، يمكنك إعادة الإرسال', 'Délai expiré', 'Code expired')}
              </p>

              {error && (
                <p className="text-xs font-bold text-red-600 bg-red-50 border border-red-200 rounded-xl px-3 py-2">
                  {error}
                </p>
              )}

              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('card')}
                  className="h-11 px-4 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50"
                >
                  {tr(lang, 'رجوع', 'Retour', 'Back')}
                </button>
                <button
                  type="submit"
                  className="flex-1 h-11 rounded-xl bg-[#1E3A8A] hover:bg-[#172554] text-white text-sm font-extrabold transition-colors"
                >
                  {tr(
                    lang,
                    `دفع ${formatDZD(amount, lang)} الآن`,
                    `Payer ${formatDZD(amount, lang)}`,
                    `Pay ${formatDZD(amount, lang)}`
                  )}
                </button>
              </div>
            </form>
          )}

          {step === 'processing' && (
            <div className="py-10 text-center space-y-3">
              <Loader2 className="w-11 h-11 text-[#0D9488] animate-spin mx-auto" />
              <p className="text-sm font-extrabold text-slate-900">
                {tr(
                  lang,
                  'جارٍ تأكيد المعاملة لدى SATIM...',
                  'Validation de la transaction SATIM...',
                  'Validating transaction with SATIM...'
                )}
              </p>
              <p className="text-xs text-slate-500">
                {tr(
                  lang,
                  'يرجى الانتظار لحظات، سيتم تحديث المحاسبة وإصدار الوصل تلقائياً.',
                  'Veuillez patienter, la comptabilité et le reçu seront générés automatiquement.',
                  'Please wait while accounting and your e-receipt are updated.'
                )}
              </p>
            </div>
          )}

          {step === 'success' && result && (
            <div className="space-y-4 text-center">
              <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div>
                <h4 className="text-lg font-extrabold text-slate-900">
                  {tr(
                    lang,
                    'تم الدفع الإلكتروني بنجاح!',
                    'Paiement en ligne réussi !',
                    'Online Payment Successful!'
                  )}
                </h4>
                <p className="text-xs text-slate-500 mt-1">
                  {tr(
                    lang,
                    'تم تحديث حالة التلميذ وإضافة المبلغ تلقائياً إلى إيرادات المؤسسة وإشعار الإدارة.',
                    'Statut mis à jour, montant ajouté aux revenus et direction notifiée.',
                    'Student status updated, revenue synced to accounting, and admin notified.'
                  )}
                </p>
              </div>

              <div className="rounded-2xl bg-slate-50 border border-slate-200 p-4 text-xs space-y-2 text-start">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">
                    {tr(lang, 'مرجع SATIM', 'Réf. SATIM', 'SATIM Ref')}
                  </span>
                  <span dir="ltr" className="font-mono font-extrabold text-[#1E3A8A]">
                    {result.transactionRef}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">
                    {tr(lang, 'طريقة الدفع', 'Moyen', 'Method')}
                  </span>
                  <span className="font-bold text-slate-800">
                    {method === 'edahabia' ? 'Edahabia' : 'CIB'} •••• {result.cardLast4}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-200">
                  <span className="text-slate-500 font-bold">
                    {tr(lang, 'المبلغ المدفوع', 'Montant réglé', 'Amount Paid')}
                  </span>
                  <span className="text-base font-extrabold text-emerald-700 tabular-nums">
                    {formatDZD(result.amount, lang)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2.5">
                {onPrintReceipt && (
                  <button
                    type="button"
                    onClick={() => onPrintReceipt(result)}
                    className="flex-1 h-11 rounded-xl bg-[#0D9488] hover:bg-[#0F766E] text-white text-xs sm:text-sm font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <Printer className="w-4 h-4" />
                    <span>
                      {tr(lang, 'طباعة الوصل الإلكتروني', 'Imprimer le reçu', 'Print E-Receipt')}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="h-11 px-5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs sm:text-sm font-bold hover:bg-slate-50"
                >
                  {tr(lang, 'إغلاق', 'Fermer', 'Done')}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
