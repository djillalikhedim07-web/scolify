import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  FileCheck2,
  Inbox,
  Printer,
  Send,
} from 'lucide-react';
import type {
  DocumentRequest,
  Language,
  StaffMember,
  Student,
} from '../../types';
import { formatDZD, formatShortDate } from '../../i18n';
import { Avatar } from '../Avatar';

interface DocumentRequestsInboxProps {
  requests: DocumentRequest[];
  staff: StaffMember[];
  students: Student[];
  lang: Language;
  onFulfillRequest: (request: DocumentRequest) => void;
  onViewFulfilled: (request: DocumentRequest) => void;
}

const DOC_LABELS: Record<DocumentRequest['docType'], { ar: string; fr: string; badgeCls: string }> = {
  work_certificate: {
    ar: 'شهادة عمل',
    fr: 'Attestation de travail',
    badgeCls: 'bg-[#1E3A8A]/10 text-[#1E3A8A]',
  },
  monthly_payslip: {
    ar: 'كشف راتب شهري',
    fr: 'Bulletin de paie mensuel',
    badgeCls: 'bg-[#0D9488]/12 text-[#0F766E]',
  },
  annual_payslip: {
    ar: 'كشف راتب سنوي',
    fr: 'Relevé annuel des salaires',
    badgeCls: 'bg-indigo-100 text-indigo-800',
  },
  school_certificate: {
    ar: 'شهادة مدرسية',
    fr: 'Certificat de scolarité',
    badgeCls: 'bg-amber-100 text-amber-900',
  },
};

export const DocumentRequestsInbox: React.FC<DocumentRequestsInboxProps> = ({
  requests,
  staff,
  students,
  lang,
  onFulfillRequest,
  onViewFulfilled,
}) => {
  const [filter, setFilter] = useState<'all' | 'pending' | 'fulfilled'>('all');

  const pendingCount = requests.filter((r) => r.status === 'pending').length;

  const visibleRequests = useMemo(() => {
    const sorted = [...requests].sort((a, b) => {
      if (a.status !== b.status) return a.status === 'pending' ? -1 : 1;
      return b.createdAt.localeCompare(a.createdAt);
    });
    if (filter === 'all') return sorted;
    return sorted.filter((r) => r.status === filter);
  }, [requests, filter]);

  return (
    <section className="rounded-2xl card-surface overflow-hidden animate-slide-up">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center shrink-0">
            <Inbox className="w-5 h-5" />
          </span>
          <div>
            <div className="flex items-center gap-2">
              <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                {lang === 'ar'
                  ? 'صندوق طلبات الوثائق الواردة'
                  : 'Boîte des demandes de documents'}
              </h2>
              {pendingCount > 0 && (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[11px] font-extrabold tabular-nums">
                  {pendingCount}
                </span>
              )}
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {lang === 'ar'
                ? 'أنجز طلبات المربيات والأولياء وأرسل لهم الوثيقة الرسمية A4 فوراً إلى حساباتهم.'
                : 'Traitez les demandes et envoyez les documents A4 officiels directement aux demandeurs.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/70 self-start sm:self-auto">
          {(
            [
              { id: 'all', ar: 'الكل', fr: 'Tous' },
              { id: 'pending', ar: `قيد الانتظار (${pendingCount})`, fr: `En attente (${pendingCount})` },
              { id: 'fulfilled', ar: 'منجزة', fr: 'Envoyés' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all ${
                filter === f.id ? 'bg-[#1E3A8A] text-white shadow-xs' : 'text-slate-600'
              }`}
            >
              {lang === 'ar' ? f.ar : f.fr}
            </button>
          ))}
        </div>
      </div>

      {visibleRequests.length === 0 ? (
        <div className="py-12 px-6 text-center space-y-2">
          <FileCheck2 className="w-9 h-9 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-500">
            {lang === 'ar'
              ? 'لا توجد طلبات وثائق مطابقة حالياً.'
              : 'Aucune demande de document pour ce filtre.'}
          </p>
        </div>
      ) : (
        <div className="divide-y divide-slate-100">
          {visibleRequests.map((req) => {
            const docMeta = DOC_LABELS[req.docType];
            const member = req.staffId ? staff.find((m) => m.id === req.staffId) : undefined;
            const student = req.studentId ? students.find((s) => s.id === req.studentId) : undefined;
            const reqName = lang === 'ar' ? req.requesterNameAr : req.requesterNameFr;
            const isPending = req.status === 'pending';

            return (
              <div
                key={req.id}
                className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 hover:bg-slate-50/70 transition-colors"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <Avatar
                    name={reqName}
                    size="md"
                    tone={req.requesterRole === 'teacher' ? 'teal' : 'amber'}
                  />
                  <div className="space-y-1 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-extrabold text-slate-900">{reqName}</p>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          req.requesterRole === 'teacher'
                            ? 'bg-[#0D9488]/12 text-[#0F766E]'
                            : 'bg-amber-100 text-amber-900'
                        }`}
                      >
                        {req.requesterRole === 'teacher'
                          ? lang === 'ar'
                            ? 'مربية / موظف'
                            : 'Éducatrice / Staff'
                          : lang === 'ar'
                          ? 'ولي أمر'
                          : 'Parent'}
                      </span>
                      <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${docMeta.badgeCls}`}>
                        {lang === 'ar' ? docMeta.ar : docMeta.fr}
                      </span>
                      {isPending ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200 text-[10px] font-bold">
                          <Clock className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'قيد الانتظار' : 'En attente'}</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>{lang === 'ar' ? 'تم الإرسال' : 'Envoyé'}</span>
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-slate-600">
                      {student && (
                        <span>
                          {lang === 'ar' ? `التلميذ: ${student.fullNameAr}` : `Élève : ${student.fullNameFr}`}{' '}
                          ·{' '}
                        </span>
                      )}
                      {member && (req.docType === 'monthly_payslip' || req.docType === 'annual_payslip') && (
                        <span className="tabular-nums font-semibold text-[#1E3A8A]">
                          {lang === 'ar'
                            ? `الصافي الحالي: ${formatDZD(Math.max(0, member.monthlySalary - (member.absenceDeduction?.amount ?? 0)), lang)}`
                            : `Net actuel : ${formatDZD(Math.max(0, member.monthlySalary - (member.absenceDeduction?.amount ?? 0)), lang)}`}{' '}
                          ·{' '}
                        </span>
                      )}
                      <span className="text-slate-500 tabular-nums">
                        {formatShortDate(req.createdAt, lang)}
                      </span>
                    </p>
                    {req.note && (
                      <p className="text-[11px] text-slate-500 italic">“{req.note}”</p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {isPending ? (
                    <button
                      type="button"
                      onClick={() => onFulfillRequest(req)}
                      className="inline-flex items-center gap-1.5 h-10 px-4 rounded-xl bg-[#0D9488] text-white text-xs font-extrabold hover:bg-[#0F766E] transition-colors shadow-xs whitespace-nowrap"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'إنجاز وإرسال' : 'Approuver & envoyer'}</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onViewFulfilled(req)}
                      className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-xl border border-slate-200 bg-white text-[#1E3A8A] text-xs font-bold hover:border-[#1E3A8A] hover:bg-[#1E3A8A]/5 whitespace-nowrap"
                    >
                      <Printer className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'عرض وطباعة A4' : 'Voir PDF A4'}</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
};
