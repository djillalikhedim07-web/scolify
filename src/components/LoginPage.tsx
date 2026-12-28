import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  ClipboardCheck,
  Eye,
  EyeOff,
  Globe,
  HeartHandshake,
  KeyRound,
  Lock,
  Mail,
  MessageSquareText,
  Moon,
  ShieldCheck,
  Smartphone,
  Sun,
  X,
} from 'lucide-react';
import type {
  AuthSession,
  Language,
  School,
  StaffMember,
  Student,
  UserCredentialRecord,
  UserRole,
} from '../types';
import { BrandMark } from './BrandMark';
import { AmbientRoleBackground } from './AmbientRoleBackground';
import {
  DEMO_ACCOUNTS,
  generateOtpCode,
  normalizePhone,
  type DemoAccountPreset,
} from '../utils/credentials';
import { TODAY_ISO } from '../data/initialData';
import { tr } from '../i18n';

type LoginTab = 'email' | 'otp';

interface LoginPageProps {
  lang: Language;
  darkMode: boolean;
  schools: School[];
  students: Student[];
  staff: StaffMember[];
  credentials: UserCredentialRecord[];
  onToggleLang: () => void;
  onChangeLang?: (lang: Language) => void;
  onToggleDarkMode: () => void;
  onAuthenticate: (session: AuthSession) => void;
}

export const LoginPage: React.FC<LoginPageProps> = ({
  lang,
  darkMode,
  schools,
  students,
  staff,
  credentials,
  onToggleLang,
  onChangeLang,
  onToggleDarkMode,
  onAuthenticate,
}) => {
  const [tab, setTab] = useState<LoginTab>('email');
  const [previewRole, setPreviewRole] = useState<UserRole>('admin');
  const [identifier, setIdentifier] = useState('director@baraem.dz');
  const [password, setPassword] = useState('scolify2026');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // OTP Verification State
  const [phone, setPhone] = useState('+213 554 21 89 03');
  const [otpSent, setOtpSent] = useState(false);
  const [expectedOtp, setExpectedOtp] = useState<string>('');
  const [otpDigits, setOtpDigits] = useState<string[]>(['', '', '', '']);
  const [countdown, setCountdown] = useState(0);
  const otpRefs = useRef<(HTMLInputElement | null)[]>([]);

  // Forgot Password Recovery Modal
  const [forgotOpen, setForgotOpen] = useState(false);
  const [recoveryInput, setRecoveryInput] = useState('');
  const [recoverySent, setRecoverySent] = useState(false);

  // Sync preview ambient role with tab choice
  useEffect(() => {
    setPreviewRole(tab === 'otp' ? 'parent' : 'admin');
    setErrorMsg(null);
  }, [tab]);

  // Countdown timer for OTP resend
  useEffect(() => {
    if (countdown <= 0) return;
    const id = window.setInterval(() => {
      setCountdown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [countdown]);

  // Update HTML data-role while previewing on Login screen
  useEffect(() => {
    document.documentElement.dataset.role = previewRole;
  }, [previewRole]);

  const handleEmailSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const idClean = identifier.trim().toLowerCase();
    if (!idClean || !password.trim()) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال البريد الإلكتروني/اسم المستخدم وكلمة المرور.'
          : 'Veuillez saisir votre identifiant et mot de passe.'
      );
      return;
    }

    // 1. Check dynamically generated credentials (new staff / parents)
    const generatedMatch = credentials.find(
      (c) =>
        c.username.toLowerCase() === idClean ||
        (c.phone && normalizePhone(c.phone) === normalizePhone(idClean))
    );
    if (generatedMatch) {
      if (password.trim() !== generatedMatch.tempPassword) {
        setErrorMsg(
          lang === 'ar'
            ? 'كلمة المرور غير مطابقة لبطاقة الدخول المسجلة.'
            : 'Mot de passe incorrect pour ce compte.'
        );
        return;
      }
      onAuthenticate({
        userId: generatedMatch.id,
        role: generatedMatch.role,
        displayNameAr: generatedMatch.displayNameAr,
        displayNameFr: generatedMatch.displayNameFr,
        identifier: generatedMatch.username,
        schoolId: generatedMatch.schoolId,
        assignedClassId: generatedMatch.assignedClassId,
        studentId: generatedMatch.studentId,
        rememberMe,
        loginAt: TODAY_ISO,
      });
      return;
    }

    // 2. Check demo accounts
    const demoMatch = DEMO_ACCOUNTS.find(
      (d) =>
        d.username.toLowerCase() === idClean ||
        (d.phone && normalizePhone(d.phone) === normalizePhone(idClean))
    );
    if (demoMatch) {
      onAuthenticate({
        userId: `demo-${demoMatch.role}`,
        role: demoMatch.role,
        displayNameAr: demoMatch.displayNameAr,
        displayNameFr: demoMatch.displayNameFr,
        identifier: demoMatch.username,
        schoolId: demoMatch.schoolId,
        assignedClassId: demoMatch.assignedClassId,
        studentId: demoMatch.studentId,
        rememberMe,
        loginAt: TODAY_ISO,
      });
      return;
    }

    // 3. Check existing staff directory by email
    const staffMatch = staff.find(
      (m) => m.email.toLowerCase() === idClean
    );
    if (staffMatch) {
      onAuthenticate({
        userId: staffMatch.id,
        role: 'teacher',
        displayNameAr: staffMatch.fullNameAr,
        displayNameFr: staffMatch.fullNameFr,
        identifier: staffMatch.email,
        schoolId: staffMatch.schoolId,
        assignedClassId:
          staffMatch.assignedGroupId !== 'all'
            ? staffMatch.assignedGroupId
            : undefined,
        rememberMe,
        loginAt: TODAY_ISO,
      });
      return;
    }

    setErrorMsg(
      lang === 'ar'
        ? 'لم يتم العثور على الحساب. جرّب أزرار الدخول التجريبي السريع بالأسفل.'
        : 'Compte introuvable. Utilisez les accès démo rapides ci-dessous.'
    );
  };

  const handleSendOtp = () => {
    const digits = normalizePhone(phone);
    if (digits.length < 9) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف جزائري صحيح (+213).'
          : 'Veuillez saisir un numéro de téléphone algérien valide.'
      );
      return;
    }
    setErrorMsg(null);
    const code = generateOtpCode();
    setExpectedOtp(code);
    setOtpSent(true);
    setOtpDigits(['', '', '', '']);
    setCountdown(45);
    window.setTimeout(() => otpRefs.current[0]?.focus(), 80);
  };

  const handleOtpChange = (index: number, raw: string) => {
    const clean = raw.replace(/\D/g, '');
    if (clean.length > 1) {
      const next = [...otpDigits];
      for (let i = 0; i < 4; i++) {
        next[i] = clean[i] ?? next[i];
      }
      setOtpDigits(next);
      otpRefs.current[Math.min(3, clean.length - 1)]?.focus();
      return;
    }
    const next = [...otpDigits];
    next[index] = clean;
    setOtpDigits(next);
    if (clean && index < 3) {
      otpRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otpDigits[index] && index > 0) {
      otpRefs.current[index - 1]?.focus();
    }
  };

  const handleVerifyOtp = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const entered = otpDigits.join('');
    if (!otpSent || entered.length !== 4) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى طلب وإدخال رمز التحقق المكون من 4 أرقام.'
          : 'Veuillez saisir le code OTP à 4 chiffres.'
      );
      return;
    }
    if (entered !== expectedOtp) {
      setErrorMsg(
        lang === 'ar'
          ? 'رمز التحقق غير صحيح. يرجى التحقق من الرسالة القصيرة.'
          : 'Code de vérification incorrect.'
      );
      return;
    }

    const phoneNorm = normalizePhone(phone);
    const matchedStudent =
      students.find((st) => normalizePhone(st.parentPhone) === phoneNorm) ??
      students[0];
    const matchedSchool =
      schools.find((s) => s.id === matchedStudent?.schoolId) ?? schools[0];

    onAuthenticate({
      userId: matchedStudent ? `parent-${matchedStudent.id}` : 'demo-parent',
      role: 'parent',
      displayNameAr: matchedStudent?.parentNameAr ?? 'ولي الأمر',
      displayNameFr: matchedStudent?.parentNameFr ?? 'Parent',
      identifier: phone.trim(),
      schoolId: matchedSchool?.id,
      studentId: matchedStudent?.id,
      rememberMe,
      loginAt: TODAY_ISO,
    });
  };

  const handleDemoLogin = (preset: DemoAccountPreset) => {
    onAuthenticate({
      userId: `demo-${preset.role}`,
      role: preset.role,
      displayNameAr: preset.displayNameAr,
      displayNameFr: preset.displayNameFr,
      identifier: preset.role === 'parent' ? preset.phone ?? preset.username : preset.username,
      schoolId: preset.schoolId,
      assignedClassId: preset.assignedClassId,
      studentId: preset.studentId,
      rememberMe,
      loginAt: TODAY_ISO,
    });
  };

  const handleForgotSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!recoveryInput.trim()) return;
    setRecoverySent(true);
  };

  const ArrowIcon = lang === 'ar' ? ArrowLeft : ArrowRight;

  const demoPillStyles: Record<UserRole, string> = {
    superadmin:
      'hover:border-[#4338CA] hover:bg-[#4338CA]/10 hover:text-[#312E81] dark:hover:text-indigo-200',
    admin:
      'hover:border-[#0D9488] hover:bg-[#0D9488]/10 hover:text-[#0F766E] dark:hover:text-teal-200',
    teacher:
      'hover:border-[#10B981] hover:bg-[#10B981]/10 hover:text-[#047857] dark:hover:text-emerald-200',
    parent:
      'hover:border-[#F59E0B] hover:bg-[#F59E0B]/15 hover:text-[#92400E] dark:hover:text-amber-200',
  };

  const demoIcons: Record<UserRole, React.ReactNode> = {
    superadmin: <ShieldCheck className="w-3.5 h-3.5 text-[#4338CA] dark:text-indigo-300 shrink-0" />,
    admin: <Building2 className="w-3.5 h-3.5 text-[#1E3A8A] dark:text-teal-300 shrink-0" />,
    teacher: <ClipboardCheck className="w-3.5 h-3.5 text-[#10B981] dark:text-emerald-300 shrink-0" />,
    parent: <HeartHandshake className="w-3.5 h-3.5 text-[#F59E0B] shrink-0" />,
  };

  return (
    <div className="relative isolate min-h-screen flex flex-col justify-between px-4 sm:px-6 py-5 sm:py-8">
      <AmbientRoleBackground role={previewRole} />

      {/* Top Controls (Language & Dark Mode) */}
      <div className="max-w-6xl w-full mx-auto flex items-center justify-between gap-3">
        <BrandMark
          variant="lockup"
          theme={darkMode ? 'dark' : 'light'}
          className="w-9 h-9"
        />
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleDarkMode}
            className="inline-flex items-center justify-center w-9 h-9 rounded-xl card-surface text-slate-700 dark:text-amber-300 hover:border-[#0D9488] transition-colors"
            aria-label={darkMode ? 'Light mode' : 'Dark mode'}
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <div
            role="group"
            aria-label="Language switcher"
            className="inline-flex items-center h-9 p-0.5 rounded-xl card-surface shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#0D9488] mx-1.5 hidden sm:block shrink-0" />
            {(['ar', 'fr', 'en'] as Language[]).map((code) => {
              const active = lang === code;
              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => (onChangeLang ? onChangeLang(code) : onToggleLang())}
                  className={`h-7.5 px-2.5 rounded-lg text-[11px] font-extrabold uppercase transition-colors ${
                    active
                      ? 'bg-[#0D9488] text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:text-[#0D9488]'
                  }`}
                >
                  {code.toUpperCase()}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Center Glassmorphic Auth Card */}
      <main className="w-full max-w-[460px] mx-auto my-8 space-y-5 animate-slide-up">
        <div className="rounded-3xl card-surface p-6 sm:p-8 shadow-2xl shadow-[#1E3A8A]/10 dark:shadow-black/45 space-y-6">
          {/* Header */}
          <div className="text-center space-y-2.5">
            <div className="inline-flex justify-center">
              <BrandMark
                variant="stacked"
                theme={darkMode ? 'dark' : 'light'}
                className="w-12 h-12"
              />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-slate-50 tracking-tight">
                {tr(lang, 'بوابة الدخول الموحدة', 'Portail de Connexion', 'Unified Login Portal')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 mt-1">
                {tr(
                  lang,
                  'دخول آمن وموجه تلقائياً حسب الصلاحية والمؤسسة',
                  'Accès sécurisé et routage automatique par rôle',
                  'Secure role-based access with instant school routing'
                )}
              </p>
            </div>
          </div>

          {/* Tabs: Email/Username vs Phone + OTP */}
          <div className="grid grid-cols-2 gap-1 p-1 rounded-2xl bg-slate-100/90 dark:bg-slate-800/85 border border-slate-200/80 dark:border-slate-700/70">
            <button
              type="button"
              onClick={() => setTab('email')}
              className={`flex items-center justify-center gap-1.5 h-10 px-2.5 rounded-xl text-xs font-bold transition-all ${
                tab === 'email'
                  ? 'bg-[#1E3A8A] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Mail className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {tr(lang, 'البريد / اسم المستخدم', 'Email / Identifiant', 'Email / Username')}
              </span>
            </button>
            <button
              type="button"
              onClick={() => setTab('otp')}
              className={`flex items-center justify-center gap-1.5 h-10 px-2.5 rounded-xl text-xs font-bold transition-all ${
                tab === 'otp'
                  ? 'bg-[#0D9488] text-white shadow-sm'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 shrink-0" />
              <span className="truncate">
                {tr(lang, 'الهاتف ورمز OTP', 'Téléphone & OTP', 'Phone & OTP')}
              </span>
            </button>
          </div>

          {/* Error Banner */}
          {errorMsg && (
            <div className="rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/70 px-3.5 py-2.5 text-xs font-bold text-red-700 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          {/* TAB A: Email / Username + Password */}
          {tab === 'email' ? (
            <form onSubmit={handleEmailSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {lang === 'ar'
                    ? 'البريد الإلكتروني أو اسم المستخدم'
                    : 'Email ou nom d’utilisateur'}
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    dir="ltr"
                    type="text"
                    value={identifier}
                    onChange={(e) => setIdentifier(e.target.value)}
                    placeholder="director@baraem.dz"
                    autoComplete="username"
                    className="w-full h-11 ps-10 pe-3.5 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/90 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0D9488]"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {lang === 'ar' ? 'كلمة المرور' : 'Mot de passe'}
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    dir="ltr"
                    type={showPassword ? 'text' : 'password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    autoComplete="current-password"
                    className="w-full h-11 ps-10 pe-10 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/90 dark:bg-slate-900/70 text-sm text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0D9488]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 absolute end-2 top-1/2 -translate-y-1/2"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? (
                      <EyeOff className="w-4 h-4" />
                    ) : (
                      <Eye className="w-4 h-4" />
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between gap-3 text-xs pt-0.5">
                <label className="inline-flex items-center gap-2 font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded accent-[#0D9488]"
                  />
                  <span>{lang === 'ar' ? 'تذكرني' : 'Se souvenir de moi'}</span>
                </label>

                <button
                  type="button"
                  onClick={() => {
                    setRecoveryInput(identifier);
                    setRecoverySent(false);
                    setForgotOpen(true);
                  }}
                  className="font-bold text-[#1E3A8A] dark:text-teal-300 hover:underline"
                >
                  {lang === 'ar' ? 'نسيت كلمة المرور؟' : 'Mot de passe oublié ?'}
                </button>
              </div>

              <button
                type="submit"
                className="w-full h-11 rounded-xl bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] text-white text-sm font-extrabold shadow-md hover:opacity-95 transition-all inline-flex items-center justify-center gap-2"
              >
                <span>{lang === 'ar' ? 'تسجيل الدخول' : 'Se connecter'}</span>
                <ArrowIcon className="w-4 h-4" />
              </button>
            </form>
          ) : (
            /* TAB B: Algerian Phone Number + 4-digit OTP Verification */
            <form onSubmit={handleVerifyOtp} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-slate-700 dark:text-slate-200">
                  {lang === 'ar'
                    ? 'رقم هاتف ولي الأمر (الجزائر)'
                    : 'Numéro de téléphone (Algérie)'}
                </label>
                <div className="flex items-center gap-2">
                  <div className="relative flex-1">
                    <Smartphone className="w-4 h-4 text-slate-400 absolute start-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      dir="ltr"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+213 554 21 89 03"
                      className="w-full h-11 ps-10 pe-3 rounded-xl border border-slate-200/90 dark:border-slate-700 bg-white/90 dark:bg-slate-900/70 text-sm font-mono text-slate-900 dark:text-slate-100 placeholder:text-slate-400 focus:border-[#0D9488] text-start"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={countdown > 0}
                    onClick={handleSendOtp}
                    className={`h-11 px-3.5 rounded-xl text-xs font-bold whitespace-nowrap shrink-0 transition-all ${
                      countdown > 0
                        ? 'bg-slate-200 dark:bg-slate-700 text-slate-500 cursor-not-allowed tabular-nums'
                        : 'bg-[#F59E0B] hover:bg-[#D97706] text-slate-950 shadow-xs'
                    }`}
                  >
                    {countdown > 0
                      ? `${countdown}s`
                      : otpSent
                      ? lang === 'ar'
                        ? 'إعادة الإرسال'
                        : 'Renvoyer'
                      : lang === 'ar'
                      ? 'إرسال رمز SMS'
                      : 'Envoyer SMS'}
                  </button>
                </div>
              </div>

              {otpSent && (
                <div className="space-y-3 animate-fade-in">
                  {/* Simulated SMS preview notice for smooth testing */}
                  <div className="rounded-xl bg-[#F0FDFA] dark:bg-teal-950/50 border border-[#0D9488]/30 px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#0F766E] dark:text-teal-300">
                      <MessageSquareText className="w-4 h-4 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'رسالة SMS تجريبية — رمز التحقق:'
                          : 'SMS simulé — code OTP :'}
                      </span>
                    </span>
                    <button
                      type="button"
                      onClick={() => setOtpDigits(expectedOtp.split(''))}
                      title={lang === 'ar' ? 'تعبئة تلقائية' : 'Remplir'}
                      dir="ltr"
                      className="px-2.5 py-0.5 rounded-lg bg-[#0D9488] text-white font-mono font-extrabold tracking-widest tabular-nums hover:bg-[#0F766E]"
                    >
                      {expectedOtp}
                    </button>
                  </div>

                  {/* 4-Digit OTP Boxes */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-bold text-slate-700 dark:text-slate-200 block text-center">
                      {lang === 'ar'
                        ? 'أدخل رمز التحقق المكون من 4 أرقام'
                        : 'Saisissez le code à 4 chiffres'}
                    </label>
                    <div dir="ltr" className="grid grid-cols-4 gap-3 max-w-[260px] mx-auto">
                      {otpDigits.map((digit, idx) => (
                        <input
                          key={idx}
                          ref={(el) => {
                            otpRefs.current[idx] = el;
                          }}
                          type="text"
                          inputMode="numeric"
                          maxLength={4}
                          value={digit}
                          onChange={(e) => handleOtpChange(idx, e.target.value)}
                          onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                          className="h-13 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white/95 dark:bg-slate-900/80 text-center text-xl font-extrabold font-mono text-[#1E3A8A] dark:text-teal-300 focus:border-[#0D9488] tabular-nums"
                        />
                      ))}
                    </div>
                  </div>
                </div>
              )}

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={rememberMe}
                  onChange={(e) => setRememberMe(e.target.checked)}
                  className="w-4 h-4 rounded accent-[#0D9488]"
                />
                <span>{lang === 'ar' ? 'تذكرني' : 'Se souvenir de moi'}</span>
              </label>

              <button
                type="submit"
                disabled={!otpSent}
                className={`w-full h-11 rounded-xl text-sm font-extrabold transition-all inline-flex items-center justify-center gap-2 ${
                  otpSent
                    ? 'bg-[#0D9488] hover:bg-[#0F766E] text-white shadow-md'
                    : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'
                }`}
              >
                <ShieldCheck className="w-4 h-4" />
                <span>
                  {lang === 'ar' ? 'تحقق والدخول' : 'Vérifier et entrer'}
                </span>
              </button>
            </form>
          )}

          {/* Security Footer Strip inside Card */}
          <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/60 flex items-center justify-center gap-2 text-[11px] font-semibold text-slate-500 dark:text-slate-400">
            <ShieldCheck className="w-3.5 h-3.5 text-[#0D9488] shrink-0" />
            <span>
              {lang === 'ar'
                ? 'اتصال محمي وعزل تام لبيانات كل مؤسسة'
                : 'Accès chiffré et isolation multi-écoles'}
            </span>
          </div>
        </div>

        {/* 4 Compact 1-Click Quick Demo Access Pills */}
        <div className="rounded-2xl card-surface p-4 space-y-2.5">
          <p className="text-[11px] font-extrabold text-slate-600 dark:text-slate-300 text-center">
            {lang === 'ar'
              ? '⚡ دخول تجريبي سريع (للعرض والاختبار)'
              : '⚡ Accès démo rapide (1 clic)'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            {DEMO_ACCOUNTS.map((preset) => (
              <button
                key={preset.role}
                type="button"
                onMouseEnter={() => setPreviewRole(preset.role)}
                onClick={() => handleDemoLogin(preset)}
                className={`h-10 px-3 rounded-xl border border-slate-200/80 dark:border-slate-700/80 bg-white/75 dark:bg-slate-900/60 text-xs font-bold text-slate-700 dark:text-slate-200 inline-flex items-center justify-center gap-1.5 transition-all ${demoPillStyles[preset.role]}`}
              >
                {demoIcons[preset.role]}
                <span className="truncate">
                  {lang === 'ar' ? preset.labelAr : preset.labelFr}
                </span>
              </button>
            ))}
          </div>
        </div>
      </main>

      {/* Bottom brand note */}
      <footer className="text-center text-xs font-medium text-slate-500 dark:text-slate-400">
        © 2026 Scolify Algeria ·{' '}
        {lang === 'ar'
          ? 'المنصة الرقمية لتسيير رياض الأطفال والمدارس الخاصة'
          : 'Plateforme SaaS pour crèches et écoles privées'}
      </footer>

      {/* Forgot Password Recovery Modal */}
      {forgotOpen && (
        <div
          className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fade-in"
          onClick={() => setForgotOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="w-full max-w-md rounded-3xl card-surface bg-white dark:bg-slate-900 p-6 shadow-2xl border border-slate-200 dark:border-slate-700 space-y-4 animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="w-10 h-10 rounded-xl bg-[#1E3A8A]/10 text-[#1E3A8A] dark:text-teal-300 flex items-center justify-center shrink-0">
                  <KeyRound className="w-5 h-5" />
                </span>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 dark:text-slate-50">
                    {lang === 'ar'
                      ? 'استعادة كلمة المرور'
                      : 'Récupération de mot de passe'}
                  </h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    {lang === 'ar'
                      ? 'أدخل بريدك الإلكتروني أو رقم هاتفك المسجل'
                      : 'Saisissez votre email ou téléphone'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setForgotOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {recoverySent ? (
              <div className="rounded-2xl bg-[#F0FDFA] dark:bg-teal-950/50 border border-[#0D9488]/30 p-4 text-center space-y-2">
                <CheckCircle2 className="w-8 h-8 text-[#0D9488] mx-auto" />
                <p className="text-sm font-bold text-[#0F766E] dark:text-teal-300">
                  {lang === 'ar'
                    ? 'تم إرسال رابط/رمز الاستعادة بنجاح!'
                    : 'Lien de récupération envoyé !'}
                </p>
                <p className="text-xs text-slate-600 dark:text-slate-300">
                  {lang === 'ar'
                    ? `تحقق من (${recoveryInput}) لإعادة تعيين كلمة المرور.`
                    : `Vérifiez (${recoveryInput}) pour réinitialiser votre accès.`}
                </p>
                <button
                  type="button"
                  onClick={() => setForgotOpen(false)}
                  className="mt-2 h-9 px-5 rounded-xl bg-[#0D9488] text-white text-xs font-bold"
                >
                  {lang === 'ar' ? 'العودة للدخول' : 'Retour'}
                </button>
              </div>
            ) : (
              <form onSubmit={handleForgotSubmit} className="space-y-4">
                <input
                  dir="ltr"
                  type="text"
                  value={recoveryInput}
                  onChange={(e) => setRecoveryInput(e.target.value)}
                  placeholder="director@baraem.dz / +213..."
                  className="w-full h-11 px-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-sm text-slate-900 dark:text-slate-100"
                />
                <div className="flex items-center gap-2.5">
                  <button
                    type="submit"
                    className="flex-1 h-10 rounded-xl bg-[#1E3A8A] text-white text-xs font-bold hover:bg-[#172554]"
                  >
                    {lang === 'ar' ? 'إرسال رابط الاستعادة' : 'Envoyer le lien'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setForgotOpen(false)}
                    className="h-10 px-4 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300"
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
