import React, { useEffect, useRef, useState } from 'react';
import {
  AlertOctagon,
  Banknote,
  Briefcase,
  ChevronDown,
  FileText,
  GraduationCap,
  HeartPulse,
  MailWarning,
  MapPin,
  UserX,
} from 'lucide-react';
import type { Language } from '../../types';

export type StudentDocType =
  | 'school_certificate'
  | 'convocation'
  | 'activity_authorization'
  | 'medical_referral';

export type StaffDocType =
  | 'work_certificate'
  | 'payslip'
  | 'absence_notice'
  | 'administrative_inquiry';

export type OfficialDocType = StudentDocType | StaffDocType;

interface MenuItem {
  id: OfficialDocType;
  labelAr: string;
  labelFr: string;
  descAr: string;
  descFr: string;
  icon: React.ReactNode;
  accent: string;
}

const STUDENT_ITEMS: MenuItem[] = [
  {
    id: 'school_certificate',
    labelAr: 'الشهادة المدرسية',
    labelFr: 'Certificat de scolarité',
    descAr: 'شهادة إثبات التمدرس للسنة الدراسية',
    descFr: 'Attestation officielle de scolarité',
    icon: <GraduationCap className="w-4 h-4" />,
    accent: 'bg-[#1E3A8A]/10 text-[#1E3A8A]',
  },
  {
    id: 'convocation',
    labelAr: 'استدعاء ولي أمر',
    labelFr: 'Convocation de parent',
    descAr: 'تحديد الموعد والسبب البيداغوجي أو الإداري',
    descFr: 'Fixer la date, l’heure et le motif',
    icon: <MailWarning className="w-4 h-4" />,
    accent: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
  {
    id: 'activity_authorization',
    labelAr: 'طلب ترخيص نشاط / خرجة',
    labelFr: 'Autorisation de sortie',
    descAr: 'نموذج موافقة وتوقيع ولي الأمر للخرجات',
    descFr: 'Coupon de consentement signé du parent',
    icon: <MapPin className="w-4 h-4" />,
    accent: 'bg-[#0D9488]/12 text-[#0F766E]',
  },
  {
    id: 'medical_referral',
    labelAr: 'طلب فحص طبي',
    labelFr: 'Demande de visite médicale',
    descAr: 'إحالة رسمية لوحدة الكشف والمتابعة الصحية',
    descFr: 'Orientation vers le médecin scolaire',
    icon: <HeartPulse className="w-4 h-4" />,
    accent: 'bg-rose-500/12 text-rose-700',
  },
];

const STAFF_ITEMS: MenuItem[] = [
  {
    id: 'work_certificate',
    labelAr: 'شهادة عمل',
    labelFr: 'Attestation de travail',
    descAr: 'إثبات المنصب وتاريخ أول يوم للتوظيف',
    descFr: 'Poste, CIN et date d’embauche',
    icon: <Briefcase className="w-4 h-4" />,
    accent: 'bg-[#1E3A8A]/10 text-[#1E3A8A]',
  },
  {
    id: 'payslip',
    labelAr: 'كشف الراتب الشهري',
    labelFr: 'Fiche de paie mensuelle',
    descAr: 'الأجر القاعدي والمنح والخصومات بالدينار',
    descFr: 'Détail salaire, primes et retenues (DZD)',
    icon: <Banknote className="w-4 h-4" />,
    accent: 'bg-[#0D9488]/12 text-[#0F766E]',
  },
  {
    id: 'absence_notice',
    labelAr: 'إشعار بالغياب',
    labelFr: 'Notification d’absence',
    descAr: 'توثيق تواريخ الغياب وطلب التبرير الرسمي',
    descFr: 'Dates d’absence et demande de justificatif',
    icon: <UserX className="w-4 h-4" />,
    accent: 'bg-[#F59E0B]/15 text-[#B45309]',
  },
  {
    id: 'administrative_inquiry',
    labelAr: 'استفسار إداري',
    labelFr: 'Demande d’explication',
    descAr: 'رسالة استفسار رسمية مع مهلة للرد الكتابي',
    descFr: 'Lettre d’explication avec délai de réponse',
    icon: <AlertOctagon className="w-4 h-4" />,
    accent: 'bg-red-500/12 text-red-700',
  },
];

interface DocumentsDropdownProps {
  kind: 'student' | 'staff';
  lang: Language;
  onSelect: (docType: OfficialDocType) => void;
  compact?: boolean;
}

export const DocumentsDropdown: React.FC<DocumentsDropdownProps> = ({
  kind,
  lang,
  onSelect,
  compact = false,
}) => {
  const [open, setOpen] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 280,
  });
  const btnRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const items = kind === 'student' ? STUDENT_ITEMS : STAFF_ITEMS;

  const updatePosition = () => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const menuWidth = Math.min(288, window.innerWidth - 24);
    const estHeight = 296;

    // Flip upward if not enough room below
    const spaceBelow = window.innerHeight - rect.bottom;
    const top =
      spaceBelow < estHeight && rect.top > estHeight
        ? Math.max(12, rect.top - estHeight - 6)
        : Math.min(window.innerHeight - estHeight - 12, rect.bottom + 6);

    // Align nicely with the button edge while clamping inside viewport
    let left = lang === 'ar' ? rect.left : rect.right - menuWidth;
    if (left + menuWidth > window.innerWidth - 12) {
      left = window.innerWidth - menuWidth - 12;
    }
    if (left < 12) {
      left = 12;
    }
    setCoords({ top, left, width: menuWidth });
  };

  const toggleOpen = () => {
    if (!open) {
      updatePosition();
      setOpen(true);
    } else {
      setOpen(false);
    }
  };

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (
        menuRef.current &&
        !menuRef.current.contains(target) &&
        btnRef.current &&
        !btnRef.current.contains(target)
      ) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    const handleScrollOrResize = () => setOpen(false);

    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKey);
    window.addEventListener('scroll', handleScrollOrResize, true);
    window.addEventListener('resize', handleScrollOrResize);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKey);
      window.removeEventListener('scroll', handleScrollOrResize, true);
      window.removeEventListener('resize', handleScrollOrResize);
    };
  }, [open]);

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={toggleOpen}
        aria-expanded={open}
        aria-haspopup="menu"
        className={`inline-flex items-center justify-center gap-1.5 rounded-lg border font-bold transition-all whitespace-nowrap shrink-0 ${
          compact ? 'h-9 px-3 text-xs' : 'h-8 px-2.5 text-xs'
        } ${
          open
            ? 'bg-[#1E3A8A] text-white border-[#1E3A8A] shadow-sm'
            : 'bg-[#1E3A8A]/8 text-[#1E3A8A] border-[#1E3A8A]/20 hover:bg-[#1E3A8A] hover:text-white'
        }`}
      >
        <FileText className="w-3.5 h-3.5 shrink-0" />
        <span>
          {compact
            ? lang === 'ar'
              ? 'الوثائق'
              : 'Docs'
            : lang === 'ar'
            ? 'الوثائق الإدارية'
            : 'Documents'}
        </span>
        <ChevronDown
          className={`w-3.5 h-3.5 shrink-0 transition-transform ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          ref={menuRef}
          role="menu"
          style={{
            position: 'fixed',
            top: `${coords.top}px`,
            left: `${coords.left}px`,
            width: `${coords.width}px`,
          }}
          className="z-[70] rounded-2xl bg-white border border-slate-200 shadow-2xl shadow-slate-900/20 p-2 animate-fade-in"
        >
          <div className="px-2.5 pt-1.5 pb-2 border-b border-slate-100 mb-1.5 flex items-center justify-between gap-2">
            <span className="text-[11px] font-extrabold text-[#1E3A8A]">
              {kind === 'student'
                ? lang === 'ar'
                  ? 'وثائق التلميذ الإدارية'
                  : 'Documents de l’élève'
                : lang === 'ar'
                ? 'وثائق الموظف الإدارية'
                : 'Documents du personnel'}
            </span>
            <span className="text-[10px] font-semibold text-slate-400">A4 · PDF</span>
          </div>
          <div className="space-y-0.5">
            {items.map((item) => (
              <button
                key={item.id}
                type="button"
                role="menuitem"
                onClick={() => {
                  setOpen(false);
                  onSelect(item.id);
                }}
                className="w-full flex items-start gap-2.5 p-2 rounded-xl hover:bg-slate-50 text-start transition-colors group"
              >
                <span
                  className={`w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${item.accent}`}
                >
                  {item.icon}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-extrabold text-slate-900 group-hover:text-[#1E3A8A]">
                    {lang === 'ar' ? item.labelAr : item.labelFr}
                  </span>
                  <span className="block text-[10px] text-slate-500 leading-snug mt-0.5">
                    {lang === 'ar' ? item.descAr : item.descFr}
                  </span>
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </>
  );
};
