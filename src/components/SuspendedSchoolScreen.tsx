import React from 'react';
import { Lock, LogOut, Mail, Phone, ShieldAlert } from 'lucide-react';
import type { Language, School } from '../types';
import { SchoolBadge } from './SchoolBadge';
import { BrandMark } from './BrandMark';

interface SuspendedSchoolScreenProps {
  school: School;
  lang: Language;
  onLogout: () => void;
}

export const SuspendedSchoolScreen: React.FC<SuspendedSchoolScreenProps> = ({
  school,
  lang,
  onLogout,
}) => {
  return (
    <div className="min-h-[calc(100vh-80px)] flex items-center justify-center px-4 py-12 animate-fade-in">
      <div className="w-full max-w-xl rounded-3xl card-surface border-2 border-amber-300/60 p-7 sm:p-10 text-center space-y-6 shadow-2xl">
        <div className="flex flex-col items-center gap-3">
          <div className="relative">
            <div className="w-20 h-20 rounded-3xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-amber-600 shadow-inner">
              <Lock className="w-9 h-9" />
            </div>
            <span className="absolute -bottom-1 -end-1 w-7 h-7 rounded-full bg-red-600 text-white flex items-center justify-center ring-4 ring-white">
              <ShieldAlert className="w-3.5 h-3.5" />
            </span>
          </div>
          <BrandMark variant="lockup" theme="light" className="w-7 h-7" />
        </div>

        <div className="inline-flex items-center gap-2.5 px-3.5 py-2 rounded-2xl bg-slate-100/90 border border-slate-200/80 mx-auto">
          <SchoolBadge school={school} size="sm" />
          <div className="text-start">
            <p className="text-xs font-extrabold text-slate-900">
              {lang === 'ar' ? school.nameAr : school.nameFr}
            </p>
            <p className="text-[11px] text-slate-500">
              {lang === 'ar' ? school.wilayaAr : school.wilayaFr}
            </p>
          </div>
        </div>

        <div className="space-y-2.5">
          <h1 className="text-xl sm:text-2xl font-extrabold text-[#1E3A8A] leading-relaxed">
            {lang === 'ar'
              ? 'تم تعليق خدمات المؤسسة مؤقتاً بسبب انتهاء الاشتراك — يرجى التواصل مع إدارة Scolify'
              : 'Les services de cet établissement sont temporairement suspendus suite à l’expiration de l’abonnement — veuillez contacter l’administration Scolify'}
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed max-w-md mx-auto">
            {lang === 'ar'
              ? 'جميع بيانات التلاميذ والموظفين محفوظة وآمنة بالكامل. سيتم استعادة الوصول فوراً بعد تجديد وتفعيل الباقة من طرف مالك المنصة.'
              : 'Toutes vos données élèves et personnel sont intégralement conservées. L’accès sera rétabli immédiatement après renouvellement.'}
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 border border-slate-200/80 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="flex items-center justify-center gap-2 font-bold text-slate-700">
            <Phone className="w-4 h-4 text-[#0D9488]" />
            <span dir="ltr" className="tabular-nums">
              +213 550 00 11 22
            </span>
          </div>
          <div className="flex items-center justify-center gap-2 font-bold text-slate-700">
            <Mail className="w-4 h-4 text-[#1E3A8A]" />
            <span dir="ltr">support@scolify.dz</span>
          </div>
        </div>

        <div className="pt-1 flex justify-center">
          <button
            type="button"
            onClick={onLogout}
            className="inline-flex items-center gap-2 h-11 px-6 rounded-xl bg-[#1E3A8A] hover:bg-[#172554] text-white text-sm font-bold transition-colors shadow-sm"
          >
            <LogOut className="w-4 h-4" />
            <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Se déconnecter'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
