import React, { useState } from 'react';
import {
  CheckCircle2,
  Copy,
  ExternalLink,
  UserPlus,
  XCircle,
} from 'lucide-react';
import type { ClassGroup, Language, PreRegistrationRequest, School } from '../../types';
import { formatShortDate } from '../../i18n';

interface PreRegistrationPanelProps {
  school: School;
  classes: ClassGroup[];
  requests: PreRegistrationRequest[];
  lang: Language;
  onApprove: (req: PreRegistrationRequest) => void;
  onReject: (id: string) => void;
  onOpenPublicForm: () => void;
}

export const PreRegistrationPanel: React.FC<PreRegistrationPanelProps> = ({
  school,
  classes,
  requests,
  lang,
  onApprove,
  onReject,
  onOpenPublicForm,
}) => {
  const [copied, setCopied] = useState(false);
  const publicUrl = `https://scolify.dz/register/${school.code.toLowerCase()}`;

  const handleCopyLink = () => {
    void navigator.clipboard?.writeText(publicUrl);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Shareable Online Link Card */}
      <section className="rounded-2xl bg-gradient-to-r from-[#1E3A8A] to-[#0D9488] p-5 sm:p-6 text-white shadow-lg flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-extrabold">
            {lang === 'ar'
              ? 'رابط التسجيل المسبق الإلكتروني لمؤسستك'
              : 'Lien public de pré-inscription en ligne'}
          </h2>
          <p className="text-xs sm:text-sm text-teal-100">
            {lang === 'ar'
              ? 'شارك هذا الرابط على فيسبوك أو واتساب لتصلك طلبات تسجيل الأولياء مباشرة للموافقة.'
              : 'Partagez ce lien sur Facebook ou WhatsApp pour recevoir les demandes ici.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <div
            dir="ltr"
            className="h-10 px-3.5 rounded-xl bg-white/15 backdrop-blur-xs border border-white/25 text-xs font-mono text-white flex items-center"
          >
            {publicUrl}
          </div>
          <button
            type="button"
            onClick={handleCopyLink}
            className="h-10 px-4 rounded-xl bg-white/15 hover:bg-white/25 border border-white/25 text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>{copied ? (lang === 'ar' ? 'تم النسخ' : 'Copié') : lang === 'ar' ? 'نسخ الرابط' : 'Copier'}</span>
          </button>
          <button
            type="button"
            onClick={onOpenPublicForm}
            className="keep-light h-10 px-4 rounded-xl bg-white text-slate-900 hover:bg-teal-50 text-xs font-extrabold inline-flex items-center gap-1.5 shadow-sm"
          >
            <ExternalLink className="w-3.5 h-3.5 text-[#0D9488]" />
            <span>
              {lang === 'ar' ? 'معاينة استمارة التسجيل' : 'Ouvrir le formulaire'}
            </span>
          </button>
        </div>
      </section>

      {/* Incoming Queue */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <UserPlus className="w-5 h-5 text-[#0D9488]" />
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {lang === 'ar' ? 'طلبات التسجيل الجديدة' : 'Demandes de pré-inscription'}
            </h3>
          </div>
          <span className="px-3 py-1 rounded-full bg-[#F59E0B]/15 text-[#B45309] text-xs font-extrabold tabular-nums">
            {requests.filter((r) => r.status === 'pending').length}{' '}
            {lang === 'ar' ? 'قيد المراجعة' : 'en attente'}
          </span>
        </div>

        {requests.length === 0 ? (
          <p className="py-12 px-6 text-center text-sm text-slate-500">
            {lang === 'ar'
              ? 'لا توجد طلبات تسجيل مسبقة لهذه المؤسسة حالياً.'
              : 'Aucune demande reçue pour le moment.'}
          </p>
        ) : (
          <div className="divide-y divide-slate-100">
            {requests.map((req) => {
              const cls = classes.find((c) => c.id === req.preferredGroupId);
              return (
                <div
                  key={req.id}
                  className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="text-sm sm:text-base font-extrabold text-slate-900">
                        {lang === 'ar' ? req.childNameAr : req.childNameFr}
                      </h4>
                      <span className="text-xs font-semibold text-slate-500">
                        ({req.ageYears} {lang === 'ar' ? 'سنوات' : 'ans'})
                      </span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          req.status === 'approved'
                            ? 'bg-[#0D9488]/12 text-[#0F766E]'
                            : req.status === 'rejected'
                            ? 'bg-red-500/10 text-red-700'
                            : 'bg-[#F59E0B]/15 text-[#B45309]'
                        }`}
                      >
                        {req.status === 'approved'
                          ? lang === 'ar'
                            ? 'مقبول'
                            : 'Approuvé'
                          : req.status === 'rejected'
                          ? lang === 'ar'
                            ? 'مرفوض'
                            : 'Refusé'
                          : lang === 'ar'
                          ? 'بانتظار الموافقة'
                          : 'En attente'}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {lang === 'ar' ? req.parentNameAr : req.parentNameFr} ·{' '}
                      <span dir="ltr" className="tabular-nums font-medium">{req.parentPhone}</span> ·{' '}
                      {cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : ''} ·{' '}
                      <span className="tabular-nums">{formatShortDate(req.submittedAt, lang)}</span>
                    </p>
                    {req.allergiesAr && (
                      <p className="text-xs font-bold text-red-600">
                        {lang === 'ar' ? 'تنبيه حساسية:' : 'Allergie :'} {req.allergiesAr}
                      </p>
                    )}
                    {req.noteAr && <p className="text-xs text-slate-500">{req.noteAr}</p>}
                  </div>

                  {req.status === 'pending' && (
                    <div className="flex items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => onApprove(req)}
                        className="h-9 px-4 rounded-xl bg-[#0D9488] text-white text-xs font-bold hover:bg-[#0F766E] inline-flex items-center gap-1.5"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'قبول وتسجيل' : 'Approuver'}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onReject(req.id)}
                        className="h-9 px-3 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:text-red-600 hover:border-red-200 inline-flex items-center gap-1"
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        <span>{lang === 'ar' ? 'رفض' : 'Refuser'}</span>
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
