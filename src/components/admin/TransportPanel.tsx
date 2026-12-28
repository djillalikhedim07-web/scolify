import React, { useState } from 'react';
import {
  Bus,
  CheckCircle2,
  Clock,
  Navigation,
  Phone,
  Plus,
  X,
} from 'lucide-react';
import type {
  BusRoute,
  Language,
  Student,
  StudentTransportAssignment,
  TransportStatus,
} from '../../types';
import { Avatar } from '../Avatar';

interface TransportPanelProps {
  routes: BusRoute[];
  students: Student[];
  assignments: StudentTransportAssignment[];
  lang: Language;
  onAddRoute: (route: Omit<BusRoute, 'id' | 'schoolId'>) => void;
  onAssignStudent: (studentId: string, routeId: string | null) => void;
  onUpdateStatus: (studentId: string, status: TransportStatus) => void;
}

export const TransportPanel: React.FC<TransportPanelProps> = ({
  routes,
  students,
  assignments,
  lang,
  onAddRoute,
  onAssignStudent,
  onUpdateStatus,
}) => {
  const [modalOpen, setModalOpen] = useState(false);
  const [nameAr, setNameAr] = useState('');
  const [driverAr, setDriverAr] = useState('');
  const [driverPhone, setDriverPhone] = useState('+213 55');
  const [plateNumber, setPlateNumber] = useState('16-');
  const [neighborhoodsAr, setNeighborhoodsAr] = useState('');

  const getAssignment = (studentId: string) =>
    assignments.find((a) => a.studentId === studentId);

  const stats = {
    routes: routes.length,
    boarded: assignments.filter((a) => a.status === 'boarded').length,
    arrived: assignments.filter((a) => a.status === 'arrived').length,
  };

  const handleAddRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!nameAr.trim()) return;
    onAddRoute({
      nameAr: nameAr.trim(),
      nameFr: nameAr.trim(),
      driverAr: driverAr.trim() || 'سائق معتمد',
      driverFr: driverAr.trim() || 'Chauffeur agréé',
      driverPhone: driverPhone.trim() || '+213 550 00 00 00',
      plateNumber: plateNumber.trim() || '16-00000-125',
      neighborhoodsAr: neighborhoodsAr.trim() || 'الأحياء المجاورة للمؤسسة',
      neighborhoodsFr: neighborhoodsAr.trim() || 'Quartiers desservis',
      departureTime: '07:20',
      arrivalTime: '08:05',
    });
    setNameAr('');
    setDriverAr('');
    setDriverPhone('+213 55');
    setPlateNumber('16-');
    setNeighborhoodsAr('');
    setModalOpen(false);
  };

  const inputClass =
    'w-full h-11 px-3.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 outline-none focus:bg-white focus:border-[#0D9488]';

  return (
    <div className="space-y-6 animate-slide-up">
      {/* KPI strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl card-surface p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'خطوط الحافلات النشطة' : 'Lignes actives'}
            </p>
            <p className="text-2xl font-extrabold text-[#1E3A8A] tabular-nums mt-1">{stats.routes}</p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#1E3A8A]/10 text-[#1E3A8A] flex items-center justify-center">
            <Bus className="w-5 h-5" />
          </span>
        </div>
        <div className="rounded-2xl card-surface p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'على متن الحافلة الآن' : 'À bord actuellement'}
            </p>
            <p className="text-2xl font-extrabold text-[#D97706] tabular-nums mt-1">{stats.boarded}</p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#F59E0B]/15 text-[#D97706] flex items-center justify-center">
            <Navigation className="w-5 h-5" />
          </span>
        </div>
        <div className="rounded-2xl card-surface p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-500">
              {lang === 'ar' ? 'وصلوا بأمان اليوم' : 'Arrivés en sécurité'}
            </p>
            <p className="text-2xl font-extrabold text-[#0D9488] tabular-nums mt-1">{stats.arrived}</p>
          </div>
          <span className="w-11 h-11 rounded-2xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center">
            <CheckCircle2 className="w-5 h-5" />
          </span>
        </div>
      </div>

      {/* Bus Routes */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900">
              {lang === 'ar' ? 'خطوط النقل المدرسي والسائقون' : 'Lignes de transport & chauffeurs'}
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {lang === 'ar'
                ? 'إدارة الحافلات، تعيين التلاميذ وإرسال إشعار فوري للولي عند الصعود أو الوصول.'
                : 'Gérez les lignes et notifiez instantanément les parents.'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center justify-center gap-2 h-10 px-4 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E] whitespace-nowrap shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>{lang === 'ar' ? 'إضافة خط حافلة' : 'Nouvelle ligne'}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-5 sm:p-6">
          {routes.length === 0 ? (
            <p className="text-sm text-slate-500 col-span-full py-6 text-center">
              {lang === 'ar' ? 'لا توجد خطوط مضافة لهذه المؤسسة بعد.' : 'Aucune ligne configurée.'}
            </p>
          ) : (
            routes.map((route) => {
              const assignedCount = assignments.filter((a) => a.routeId === route.id).length;
              return (
                <div
                  key={route.id}
                  className="rounded-2xl bg-slate-50/80 border border-slate-200/80 p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-slate-900 truncate">
                        {lang === 'ar' ? route.nameAr : route.nameFr}
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {lang === 'ar' ? route.neighborhoodsAr : route.neighborhoodsFr}
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-lg bg-[#1E3A8A]/10 text-[#1E3A8A] text-xs font-extrabold tabular-nums shrink-0">
                      {assignedCount} {lang === 'ar' ? 'تلميذ' : 'élèves'}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-slate-200/70">
                    <span className="font-semibold text-slate-700">
                      {lang === 'ar' ? route.driverAr : route.driverFr} ·{' '}
                      <span dir="ltr" className="tabular-nums font-mono text-slate-500">
                        {route.plateNumber}
                      </span>
                    </span>
                    <span dir="ltr" className="inline-flex items-center gap-1 text-[#0F766E] font-bold tabular-nums">
                      <Phone className="w-3.5 h-3.5" />
                      {route.driverPhone}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 tabular-nums">
                    <Clock className="w-3.5 h-3.5 text-[#0D9488]" />
                    <span>
                      {lang === 'ar' ? 'الانطلاق' : 'Départ'}: {route.departureTime} ·{' '}
                      {lang === 'ar' ? 'الوصول' : 'Arrivée'}: {route.arrivalTime}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Student boarding tracker */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100">
          <h3 className="text-base font-bold text-slate-900">
            {lang === 'ar' ? 'متابعة صعود ووصول التلاميذ' : 'Suivi embarquement des élèves'}
          </h3>
        </div>
        <div className="divide-y divide-slate-100">
          {students.map((st) => {
            const assign = getAssignment(st.id);
            const name = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
            const currentStatus = assign?.status ?? 'waiting';
            return (
              <div
                key={st.id}
                className="px-5 sm:px-6 py-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={name} src={st.avatarUrl} size="sm" tone="navy" />
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900 truncate">{name}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {lang === 'ar' ? st.wilayaAr : st.wilayaFr}
                      {assign?.updatedAt ? ` · ${assign.updatedAt}` : ''}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label={lang === 'ar' ? 'خط الحافلة' : 'Ligne bus'}
                    value={assign?.routeId ?? ''}
                    onChange={(e) => onAssignStudent(st.id, e.target.value || null)}
                    className="h-9 px-3 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 outline-none"
                  >
                    <option value="">{lang === 'ar' ? 'بدون نقل مدرسي' : 'Sans transport'}</option>
                    {routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {lang === 'ar' ? r.nameAr : r.nameFr}
                      </option>
                    ))}
                  </select>

                  {assign?.routeId && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(st.id, 'boarded')}
                        className={`h-9 px-3 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                          currentStatus === 'boarded'
                            ? 'bg-[#F59E0B] text-slate-950 border-[#F59E0B]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-[#F59E0B]'
                        }`}
                      >
                        {lang === 'ar' ? 'صعد للحافلة' : 'Monté à bord'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateStatus(st.id, 'arrived')}
                        className={`h-9 px-3 rounded-xl text-xs font-bold border transition-all whitespace-nowrap ${
                          currentStatus === 'arrived'
                            ? 'bg-[#0D9488] text-white border-[#0D9488]'
                            : 'bg-white text-slate-600 border-slate-200 hover:border-[#0D9488]'
                        }`}
                      >
                        {lang === 'ar' ? 'وصل بأمان' : 'Arrivé'}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {modalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white shadow-2xl overflow-hidden animate-slide-up"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-base font-bold text-slate-900">
                {lang === 'ar' ? 'إضافة خط حافلة جديد' : 'Ajouter une ligne de bus'}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddRoute} className="p-6 space-y-3.5">
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'اسم الخط والمسار *' : 'Nom de la ligne *'}
                </span>
                <input
                  required
                  value={nameAr}
                  onChange={(e) => setNameAr(e.target.value)}
                  placeholder="الخط 03 — باب الزوار"
                  className={inputClass}
                />
              </label>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'اسم السائق' : 'Nom du chauffeur'}
                </span>
                <input
                  value={driverAr}
                  onChange={(e) => setDriverAr(e.target.value)}
                  placeholder="عمي كمال"
                  className={inputClass}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'هاتف السائق' : 'Téléphone'}
                  </span>
                  <input
                    dir="ltr"
                    value={driverPhone}
                    onChange={(e) => setDriverPhone(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
                <label className="block space-y-1">
                  <span className="text-xs font-semibold text-slate-700">
                    {lang === 'ar' ? 'الترقيم' : 'Matricule'}
                  </span>
                  <input
                    dir="ltr"
                    value={plateNumber}
                    onChange={(e) => setPlateNumber(e.target.value)}
                    className={`${inputClass} tabular-nums`}
                  />
                </label>
              </div>
              <label className="block space-y-1">
                <span className="text-xs font-semibold text-slate-700">
                  {lang === 'ar' ? 'الأحياء المشمولة' : 'Quartiers desservis'}
                </span>
                <input
                  value={neighborhoodsAr}
                  onChange={(e) => setNeighborhoodsAr(e.target.value)}
                  className={inputClass}
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="h-10 px-4 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
                >
                  {lang === 'ar' ? 'إلغاء' : 'Annuler'}
                </button>
                <button
                  type="submit"
                  className="h-10 px-5 rounded-xl bg-[#0D9488] text-white text-sm font-bold hover:bg-[#0F766E]"
                >
                  {lang === 'ar' ? 'حفظ الخط' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
