import React, { useState } from 'react';
import { Calendar, Megaphone, Plus, Stethoscope, Trash2, Users, X } from 'lucide-react';
import type { Announcement, ClassGroup, Language } from '../../types';
import { formatShortDate, TRANSLATIONS } from '../../i18n';

interface AnnouncementsPanelProps {
  announcements: Announcement[];
  classes: ClassGroup[];
  lang: Language;
  onAddAnnouncement: (ann: Omit<Announcement, 'id' | 'schoolId' | 'date'>) => void;
  onDeleteAnnouncement: (id: string) => void;
}

const CATEGORY_ICON: Record<Announcement['category'], React.ReactNode> = {
  event: <Calendar className="w-4 h-4 text-[#0D9488]" />,
  meeting: <Users className="w-4 h-4 text-[#1E3A8A]" />,
  health: <Stethoscope className="w-4 h-4 text-[#D97706]" />,
  notice: <Megaphone className="w-4 h-4 text-slate-600" />,
};

export const AnnouncementsPanel: React.FC<AnnouncementsPanelProps> = ({
  announcements,
  classes,
  lang,
  onAddAnnouncement,
  onDeleteAnnouncement,
}) => {
  const t = TRANSLATIONS[lang].admin.announcements;
  const [showForm, setShowForm] = useState(false);
  const [titleAr, setTitleAr] = useState('');
  const [titleFr, setTitleFr] = useState('');
  const [bodyAr, setBodyAr] = useState('');
  const [bodyFr, setBodyFr] = useState('');
  const [category, setCategory] = useState<Announcement['category']>('event');
  const [targetGroupId, setTargetGroupId] = useState<string>('all');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!titleAr.trim() && !titleFr.trim()) return;
    if (!bodyAr.trim() && !bodyFr.trim()) return;

    onAddAnnouncement({
      titleAr: titleAr.trim() || titleFr.trim(),
      titleFr: titleFr.trim() || titleAr.trim(),
      bodyAr: bodyAr.trim() || bodyFr.trim(),
      bodyFr: bodyFr.trim() || bodyAr.trim(),
      category,
      targetGroupId,
    });

    setTitleAr('');
    setTitleFr('');
    setBodyAr('');
    setBodyFr('');
    setShowForm(false);
  };

  const inputClass =
    'w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50/50 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#0D9488] outline-none transition-colors';

  return (
    <section className="rounded-2xl bg-white border border-slate-200/80 shadow-xs overflow-hidden">
      <div className="p-5 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-base sm:text-lg font-bold text-slate-900">{t.title}</h2>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">{t.subtitle}</p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl bg-[#1E3A8A] text-white text-sm font-semibold hover:bg-[#172B69] transition-colors whitespace-nowrap shrink-0"
        >
          {showForm ? <X className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
          <span>{showForm ? TRANSLATIONS[lang].cancel : t.newBtn}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="p-5 sm:p-6 bg-slate-50/80 border-b border-slate-200/70 space-y-4"
        >
          <h3 className="text-sm font-bold text-slate-900">{t.formTitle}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">{t.titleAr} *</span>
              <input
                type="text"
                dir="rtl"
                value={titleAr}
                onChange={(e) => setTitleAr(e.target.value)}
                required
                className={inputClass}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">{t.titleFr}</span>
              <input
                type="text"
                dir="ltr"
                value={titleFr}
                onChange={(e) => setTitleFr(e.target.value)}
                className={inputClass}
              />
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">{t.category}</span>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Announcement['category'])}
                className={inputClass}
              >
                <option value="event">{t.categories.event}</option>
                <option value="meeting">{t.categories.meeting}</option>
                <option value="health">{t.categories.health}</option>
                <option value="notice">{t.categories.notice}</option>
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-xs font-semibold text-slate-700">{t.targetGroup}</span>
              <select
                value={targetGroupId}
                onChange={(e) => setTargetGroupId(e.target.value)}
                className={inputClass}
              >
                <option value="all">{t.allGroups}</option>
                {classes.map((cls) => (
                  <option key={cls.id} value={cls.id}>
                    {lang === 'ar' ? cls.nameAr : cls.nameFr}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.bodyAr} *</span>
            <textarea
              dir="rtl"
              rows={3}
              value={bodyAr}
              onChange={(e) => setBodyAr(e.target.value)}
              required
              className={inputClass}
            />
          </label>
          <label className="block space-y-1">
            <span className="text-xs font-semibold text-slate-700">{t.bodyFr}</span>
            <textarea
              dir="ltr"
              rows={2}
              value={bodyFr}
              onChange={(e) => setBodyFr(e.target.value)}
              className={inputClass}
            />
          </label>
          <div className="flex justify-end">
            <button
              type="submit"
              className="h-10 px-6 rounded-xl bg-[#0D9488] text-white text-sm font-semibold hover:bg-[#0F766E] transition-colors"
            >
              {t.publish}
            </button>
          </div>
        </form>
      )}

      <div className="divide-y divide-slate-100">
        {announcements.length === 0 ? (
          <div className="py-12 px-6 text-center text-sm font-medium text-slate-500">
            {t.emptyTitle}
          </div>
        ) : (
          announcements.map((ann) => {
          const targetClass =
            ann.targetGroupId === 'all'
              ? t.allGroups
              : classes.find((c) => c.id === ann.targetGroupId)?.[
                  lang === 'ar' ? 'nameAr' : 'nameFr'
                ] ?? t.allGroups;

          return (
            <article
              key={ann.id}
              className="p-5 sm:p-6 flex items-start justify-between gap-4 hover:bg-slate-50/60 transition-colors"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div className="mt-0.5 w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0">
                  {CATEGORY_ICON[ann.category]}
                </div>
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                    <span className="font-semibold text-slate-700">
                      {t.categories[ann.category]}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{targetClass}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatShortDate(ann.date, lang)}</span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-slate-900 mt-1">
                    {lang === 'ar' ? ann.titleAr : ann.titleFr}
                  </h3>
                  <p className="text-sm text-slate-600 mt-1 leading-relaxed">
                    {lang === 'ar' ? ann.bodyAr : ann.bodyFr}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onDeleteAnnouncement(ann.id)}
                className="h-9 w-9 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors shrink-0 flex items-center justify-center"
                aria-label={TRANSLATIONS[lang].delete}
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </article>
          );
          })
        )}
      </div>
    </section>
  );
};
