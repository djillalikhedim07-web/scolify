import React from 'react';
import { AlertTriangle, Utensils } from 'lucide-react';
import type { CanteenDayPlan, ClassGroup, Language, Student } from '../../types';
import { Avatar } from '../Avatar';

interface CanteenPanelProps {
  menu: CanteenDayPlan[];
  students: Student[];
  classes: ClassGroup[];
  lang: Language;
}

const ALLERGEN_LABELS: Record<
  CanteenDayPlan['allergens'][number],
  { ar: string; fr: string; cls: string }
> = {
  gluten: {
    ar: 'غلوتين',
    fr: 'Gluten',
    cls: 'bg-red-500/12 text-red-700 border-red-200/80',
  },
  nuts: {
    ar: 'مكسرات',
    fr: 'Noix',
    cls: 'bg-amber-500/15 text-amber-800 border-amber-200/80',
  },
  lactose: {
    ar: 'لاكتوز',
    fr: 'Lactose',
    cls: 'bg-blue-500/10 text-blue-800 border-blue-200/80',
  },
  eggs: {
    ar: 'بيض',
    fr: 'Œufs',
    cls: 'bg-orange-500/12 text-orange-800 border-orange-200/80',
  },
};

export const CanteenPanel: React.FC<CanteenPanelProps> = ({
  menu,
  students,
  classes,
  lang,
}) => {
  const allergyStudents = students.filter((s) => Boolean(s.allergiesAr));

  return (
    <div className="space-y-6 animate-slide-up">
      {/* Automatic Food Allergy Alerts */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900">
                {lang === 'ar'
                  ? 'تنبيهات الحساسية الغذائية للتلاميذ'
                  : 'Alertes allergies alimentaires'}
              </h2>
              <p className="text-xs text-slate-500">
                {lang === 'ar'
                  ? 'يتم إبراز التلاميذ ذوي الحميات الخاصة تلقائياً لحمايتهم أثناء الوجبات.'
                  : 'Affichage automatique des régimes particuliers pour la cantine.'}
              </p>
            </div>
          </div>
          <span className="px-3 py-1 rounded-full bg-red-500/10 text-red-700 text-xs font-extrabold tabular-nums shrink-0">
            {allergyStudents.length} {lang === 'ar' ? 'حالات' : 'cas'}
          </span>
        </div>

        <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {allergyStudents.length === 0 ? (
            <p className="text-sm text-slate-500 col-span-full py-4 text-center">
              {lang === 'ar'
                ? 'لا توجد حالات حساسية مسجلة في هذه المؤسسة حالياً.'
                : 'Aucune allergie enregistrée pour cette école.'}
            </p>
          ) : (
            allergyStudents.map((st) => {
              const cls = classes.find((c) => c.id === st.classId);
              const name = lang === 'ar' ? st.fullNameAr : st.fullNameFr;
              return (
                <div
                  key={st.id}
                  className="rounded-2xl bg-amber-50/80 border border-amber-200/90 p-3.5 flex items-start gap-3"
                >
                  <Avatar name={name} src={st.avatarUrl} size="sm" tone="amber" />
                  <div className="min-w-0 space-y-1">
                    <p className="text-sm font-extrabold text-slate-900 truncate">{name}</p>
                    <p className="text-[11px] text-slate-600 truncate">
                      {cls ? (lang === 'ar' ? cls.nameAr : cls.nameFr) : ''}
                    </p>
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-red-600 text-white text-[11px] font-bold">
                      <AlertTriangle className="w-3 h-3 shrink-0" />
                      <span>{lang === 'ar' ? st.allergiesAr : st.allergiesFr ?? st.allergiesAr}</span>
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </section>

      {/* Weekly Meal Planner */}
      <section className="rounded-2xl card-surface overflow-hidden">
        <div className="p-5 sm:p-6 border-b border-slate-100 flex items-center gap-2.5">
          <span className="w-10 h-10 rounded-xl bg-[#0D9488]/12 text-[#0D9488] flex items-center justify-center shrink-0">
            <Utensils className="w-5 h-5" />
          </span>
          <div>
            <h3 className="text-base sm:text-lg font-bold text-slate-900">
              {lang === 'ar' ? 'برنامج المطعم الأسبوعي (الأحد — الخميس)' : 'Menu hebdomadaire de la cantine'}
            </h3>
            <p className="text-xs text-slate-500">
              {lang === 'ar'
                ? 'وجبات صحية متوازنة مخصصة للأطفال مع وسم مسببات الحساسية.'
                : 'Repas équilibrés avec indicateurs d’allergènes.'}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-slate-500 text-xs font-semibold">
                <th className="py-3.5 px-5 text-start">{lang === 'ar' ? 'اليوم' : 'Jour'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'فطور الصباح' : 'Petit-déjeuner'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'وجبة الغداء' : 'Déjeuner'}</th>
                <th className="py-3.5 px-4 text-start">{lang === 'ar' ? 'اللمجة' : 'Goûter'}</th>
                <th className="py-3.5 px-5 text-start">{lang === 'ar' ? 'مسببات حساسية' : 'Allergènes'}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {menu.map((day) => (
                <tr key={day.id} className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-4 px-5 font-extrabold text-[#1E3A8A] whitespace-nowrap">
                    {lang === 'ar' ? day.dayAr : day.dayFr}
                  </td>
                  <td className="py-4 px-4 text-slate-700">
                    {lang === 'ar' ? day.breakfastAr : day.breakfastFr}
                  </td>
                  <td className="py-4 px-4 font-semibold text-slate-900">
                    {lang === 'ar' ? day.lunchAr : day.lunchFr}
                  </td>
                  <td className="py-4 px-4 text-slate-700">
                    {lang === 'ar' ? day.snackAr : day.snackFr}
                  </td>
                  <td className="py-4 px-5">
                    <div className="flex flex-wrap gap-1.5">
                      {day.allergens.map((alg) => {
                        const meta = ALLERGEN_LABELS[alg];
                        return (
                          <span
                            key={alg}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold border whitespace-nowrap ${meta.cls}`}
                          >
                            {lang === 'ar' ? meta.ar : meta.fr}
                          </span>
                        );
                      })}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
