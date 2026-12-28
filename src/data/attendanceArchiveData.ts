import type {
  AcademicMonthMeta,
  ArchivedMonthRecord,
  StaffDayLogEntry,
  StaffDayStatus,
  StaffMember,
  Student,
  StudentDayLogEntry,
  StudentDayStatus,
} from '../types';
import { INITIAL_SCHOOLS, INITIAL_STAFF, INITIAL_STUDENTS } from './initialData';

export const ACADEMIC_YEARS = ['2026/2027', '2025/2026'] as const;

export const ACADEMIC_MONTHS: AcademicMonthMeta[] = [
  // Active Academic Year: 2026/2027
  {
    key: '2026-09',
    academicYear: '2026/2027',
    monthNum: 9,
    labelAr: 'سبتمبر 2026',
    labelFr: 'Septembre 2026',
    shortAr: 'سبتمبر',
    shortFr: 'Sept',
    workingDays: 21,
  },
  {
    key: '2026-10',
    academicYear: '2026/2027',
    monthNum: 10,
    labelAr: 'أكتوبر 2026',
    labelFr: 'Octobre 2026',
    shortAr: 'أكتوبر',
    shortFr: 'Oct',
    workingDays: 21,
  },
  {
    key: '2026-11',
    academicYear: '2026/2027',
    monthNum: 11,
    labelAr: 'نوفمبر 2026',
    labelFr: 'Novembre 2026',
    shortAr: 'نوفمبر',
    shortFr: 'Nov',
    workingDays: 20,
  },
  {
    key: '2026-12',
    academicYear: '2026/2027',
    monthNum: 12,
    labelAr: 'ديسمبر 2026',
    labelFr: 'Décembre 2026',
    shortAr: 'ديسمبر',
    shortFr: 'Déc',
    workingDays: 22,
    isCurrent: true,
  },

  // Archived Academic Year: 2025/2026
  {
    key: '2025-09',
    academicYear: '2025/2026',
    monthNum: 9,
    labelAr: 'سبتمبر 2025',
    labelFr: 'Septembre 2025',
    shortAr: 'سبتمبر',
    shortFr: 'Sept',
    workingDays: 21,
  },
  {
    key: '2025-10',
    academicYear: '2025/2026',
    monthNum: 10,
    labelAr: 'أكتوبر 2025',
    labelFr: 'Octobre 2025',
    shortAr: 'أكتوبر',
    shortFr: 'Oct',
    workingDays: 22,
  },
  {
    key: '2025-11',
    academicYear: '2025/2026',
    monthNum: 11,
    labelAr: 'نوفمبر 2025',
    labelFr: 'Novembre 2025',
    shortAr: 'نوفمبر',
    shortFr: 'Nov',
    workingDays: 20,
  },
  {
    key: '2025-12',
    academicYear: '2025/2026',
    monthNum: 12,
    labelAr: 'ديسمبر 2025',
    labelFr: 'Décembre 2025',
    shortAr: 'ديسمبر',
    shortFr: 'Déc',
    workingDays: 22,
  },
  {
    key: '2026-01',
    academicYear: '2025/2026',
    monthNum: 1,
    labelAr: 'جانفي 2026',
    labelFr: 'Janvier 2026',
    shortAr: 'جانفي',
    shortFr: 'Janv',
    workingDays: 21,
  },
  {
    key: '2026-02',
    academicYear: '2025/2026',
    monthNum: 2,
    labelAr: 'فيفري 2026',
    labelFr: 'Février 2026',
    shortAr: 'فيفري',
    shortFr: 'Févr',
    workingDays: 20,
  },
  {
    key: '2026-03',
    academicYear: '2025/2026',
    monthNum: 3,
    labelAr: 'مارس 2026',
    labelFr: 'Mars 2026',
    shortAr: 'مارس',
    shortFr: 'Mars',
    workingDays: 22,
  },
  {
    key: '2026-04',
    academicYear: '2025/2026',
    monthNum: 4,
    labelAr: 'أفريل 2026',
    labelFr: 'Avril 2026',
    shortAr: 'أفريل',
    shortFr: 'Avr',
    workingDays: 21,
  },
  {
    key: '2026-05',
    academicYear: '2025/2026',
    monthNum: 5,
    labelAr: 'ماي 2026',
    labelFr: 'Mai 2026',
    shortAr: 'ماي',
    shortFr: 'Mai',
    workingDays: 20,
  },
  {
    key: '2026-06',
    academicYear: '2025/2026',
    monthNum: 6,
    labelAr: 'جوان 2026',
    labelFr: 'Juin 2026',
    shortAr: 'جوان',
    shortFr: 'Juin',
    workingDays: 20,
  },
];

// Deterministic Algerian school-week (Sun–Thu) dates for a YYYY-MM month
export function getMonthSchoolDates(monthKey: string): string[] {
  const [yearStr, monthStr] = monthKey.split('-');
  const year = Number(yearStr);
  const month = Number(monthStr);
  const daysInMonth = new Date(year, month, 0).getDate();
  const dates: string[] = [];
  for (let d = 1; d <= daysInMonth; d++) {
    const dt = new Date(year, month - 1, d);
    const dow = dt.getDay(); // 0=Sun .. 4=Thu, 5=Fri, 6=Sat (Algerian weekend Fri-Sat)
    if (dow !== 5 && dow !== 6) {
      dates.push(
        `${year}-${String(month).padStart(2, '0')}-${String(d).padStart(2, '0')}`
      );
    }
  }
  return dates;
}

export function getStudentMonthLogKey(studentId: string, monthKey: string): string {
  return `${studentId}::${monthKey}`;
}

export function getStaffMonthLogKey(staffId: string, monthKey: string): string {
  return `${staffId}::${monthKey}`;
}

function hashSeed(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const EXCUSED_NOTES: [string, string][] = [
  ['شهادة طبية مقدمة من ولي الأمر', 'Certificat médical présenté'],
  ['موعد طبي مع الوالدين', 'Rendez-vous médical'],
  ['ظرف عائلي مبرر', 'Motif familial justifié'],
];

const UNEXCUSED_NOTES: [string, string][] = [
  ['غياب بدون إشعار مسبق', 'Absence sans justificatif'],
  ['لم يتم إرسال تبرير بعد', 'Justificatif non reçu'],
];

const LATE_NOTES: [string, string][] = [
  ['ازدحام مروري صباحي', 'Embouteillage matinal'],
  ['تأخر في الحافلة المدرسية', 'Retard transport scolaire'],
  ['وصول بعد 08:30 صباحاً', 'Arrivée après 08h30'],
];

const STAFF_LEAVE_NOTES: [string, string][] = [
  ['عطلة سنوية / مرضية معتمدة', 'Congé annuel / maladie approuvé'],
  ['رخصة غياب إدارية', 'Autorisation administrative'],
];

const STAFF_LATE_NOTES: [string, string][] = [
  ['تأخر بسيط في حركة المرور', 'Léger retard de trajet'],
  ['ظرف طارئ صباحي', 'Imprévu matinal'],
];

export function generateStudentMonthEntries(
  student: Student,
  monthKey: string
): StudentDayLogEntry[] {
  const dates = getMonthSchoolDates(monthKey);
  const seedBase = hashSeed(`${student.id}:${monthKey}`);
  const profileBias = hashSeed(student.id) % 5; // 0-1 very punctual, 2-3 average, 4 slightly more absences

  return dates.map((date, idx) => {
    const roll = hashSeed(`${student.id}:${date}:${seedBase}`) % 100;
    const lastDay = idx === dates.length - 1;

    // Align the latest day of current month with live daily status
    if (monthKey === '2026-12' && lastDay) {
      if (student.attendance === 'late') {
        return {
          date,
          status: 'late' as StudentDayStatus,
          checkIn: student.checkInTime !== '—' ? student.checkInTime : '08:38',
          noteAr: 'وصول متأخر مسجل اليوم',
          noteFr: 'Retard enregistré aujourd’hui',
        };
      }
      if (student.attendance === 'absent') {
        return {
          date,
          status: 'unexcused' as StudentDayStatus,
          noteAr: 'غياب مسجل في المتابعة اليومية',
          noteFr: 'Absence du suivi quotidien',
        };
      }
      return {
        date,
        status: 'present' as StudentDayStatus,
        checkIn: student.checkInTime !== '—' ? student.checkInTime : '08:08',
      };
    }

    const absThreshold = profileBias === 4 ? 14 : profileBias === 3 ? 9 : 5;
    const lateThreshold = absThreshold + (profileBias >= 2 ? 9 : 5);

    if (roll < absThreshold) {
      const isExcused = roll % 3 !== 0;
      const notePair = isExcused
        ? EXCUSED_NOTES[roll % EXCUSED_NOTES.length]
        : UNEXCUSED_NOTES[roll % UNEXCUSED_NOTES.length];
      return {
        date,
        status: (isExcused ? 'excused' : 'unexcused') as StudentDayStatus,
        noteAr: notePair[0],
        noteFr: notePair[1],
      };
    }

    if (roll < lateThreshold) {
      const notePair = LATE_NOTES[roll % LATE_NOTES.length];
      const mins = 25 + (roll % 28);
      return {
        date,
        status: 'late' as StudentDayStatus,
        checkIn: `08:${String(mins).padStart(2, '0')}`,
        noteAr: notePair[0],
        noteFr: notePair[1],
      };
    }

    const mins = 2 + (roll % 21);
    return {
      date,
      status: 'present' as StudentDayStatus,
      checkIn: `08:${String(mins).padStart(2, '0')}`,
    };
  });
}

export function generateStaffMonthEntries(
  member: StaffMember,
  monthKey: string
): StaffDayLogEntry[] {
  const dates = getMonthSchoolDates(monthKey);
  const seedBase = hashSeed(`staff:${member.id}:${monthKey}`);

  return dates.map((date, idx) => {
    const roll = hashSeed(`staff:${member.id}:${date}:${seedBase}`) % 100;
    const isOnLeaveNow =
      member.hrStatus === 'leave' && monthKey === '2026-12' && idx >= dates.length - 5;
    const isAbsentNow =
      member.hrStatus === 'absent' && monthKey === '2026-12' && idx >= dates.length - 2;

    if (isOnLeaveNow) {
      return {
        date,
        status: 'leave' as StaffDayStatus,
        noteAr: 'عطلة معتمدة مع توفير بديل',
        noteFr: 'Congé approuvé avec suppléance',
      };
    }

    if (isAbsentNow) {
      return {
        date,
        status: 'absent' as StaffDayStatus,
        noteAr: 'غياب مسجل في الموارد البشرية',
        noteFr: 'Absence RH enregistrée',
      };
    }

    if (roll < 3) {
      const notePair = STAFF_LEAVE_NOTES[roll % STAFF_LEAVE_NOTES.length];
      return {
        date,
        status: 'leave' as StaffDayStatus,
        noteAr: notePair[0],
        noteFr: notePair[1],
      };
    }

    if (roll < 6) {
      return {
        date,
        status: 'absent' as StaffDayStatus,
        noteAr: 'غياب طارئ',
        noteFr: 'Absence imprévue',
      };
    }

    if (roll < 15) {
      const lateMinutes = 10 + (roll % 25);
      const notePair = STAFF_LATE_NOTES[roll % STAFF_LATE_NOTES.length];
      return {
        date,
        status: 'late' as StaffDayStatus,
        checkIn: `08:${String(lateMinutes).padStart(2, '0')}`,
        checkOut: `16:${String(15 + (roll % 20)).padStart(2, '0')}`,
        lateMinutes,
        noteAr: notePair[0],
        noteFr: notePair[1],
      };
    }

    return {
      date,
      status: 'present' as StaffDayStatus,
      checkIn: `07:${String(42 + (roll % 16)).padStart(2, '0')}`,
      checkOut: `16:${String(10 + (roll % 25)).padStart(2, '0')}`,
      lateMinutes: 0,
    };
  });
}

export function buildInitialStudentLogs(): Record<string, StudentDayLogEntry[]> {
  const map: Record<string, StudentDayLogEntry[]> = {};
  for (const st of INITIAL_STUDENTS) {
    for (const m of ACADEMIC_MONTHS) {
      map[getStudentMonthLogKey(st.id, m.key)] = generateStudentMonthEntries(st, m.key);
    }
  }
  return map;
}

export function buildInitialStaffLogs(): Record<string, StaffDayLogEntry[]> {
  const map: Record<string, StaffDayLogEntry[]> = {};
  for (const sf of INITIAL_STAFF) {
    for (const m of ACADEMIC_MONTHS) {
      map[getStaffMonthLogKey(sf.id, m.key)] = generateStaffMonthEntries(sf, m.key);
    }
  }
  return map;
}

export function buildInitialArchivedMonths(): ArchivedMonthRecord[] {
  const records: ArchivedMonthRecord[] = [];
  const closedMonths = ACADEMIC_MONTHS.filter((m) => !m.isCurrent);
  for (const sch of INITIAL_SCHOOLS) {
    for (const m of closedMonths) {
      const [y, mo] = m.key.split('-').map(Number);
      const nextY = mo === 12 ? y + 1 : y;
      const nextMo = mo === 12 ? 1 : mo + 1;
      records.push({
        id: `arch-${sch.id}-${m.key}`,
        schoolId: sch.id,
        academicYear: m.academicYear,
        monthKey: m.key,
        closedAt: `${nextY}-${String(nextMo).padStart(2, '0')}-02`,
        closedByAr: sch.directorAr,
        closedByFr: sch.directorFr,
        noteAr:
          m.monthNum === 6
            ? 'أرشيف ختام السنة الدراسية'
            : 'تمت المصادقة والأرشفة الشهرية',
        noteFr:
          m.monthNum === 6
            ? "Archive de fin d'année scolaire"
            : 'Validé et archivé mensuellement',
      });
    }
  }
  return records;
}

export interface StudentMonthSummary {
  totalDays: number;
  present: number;
  late: number;
  excused: number;
  unexcused: number;
  attendanceRate: number;
}

export function computeStudentMonthSummary(
  entries: StudentDayLogEntry[]
): StudentMonthSummary {
  let present = 0;
  let late = 0;
  let excused = 0;
  let unexcused = 0;
  for (const e of entries) {
    if (e.status === 'present') present++;
    else if (e.status === 'late') late++;
    else if (e.status === 'excused') excused++;
    else if (e.status === 'unexcused') unexcused++;
  }
  const totalDays = entries.length;
  const attendanceRate =
    totalDays > 0 ? Math.round(((present + late) / totalDays) * 1000) / 10 : 100;
  return { totalDays, present, late, excused, unexcused, attendanceRate };
}

export interface StaffMonthSummary {
  totalDays: number;
  workingDays: number;
  present: number;
  lateCount: number;
  lateMinutes: number;
  leaveDays: number;
  absentDays: number;
  attendanceRate: number;
}

export function computeStaffMonthSummary(
  entries: StaffDayLogEntry[]
): StaffMonthSummary {
  let present = 0;
  let lateCount = 0;
  let lateMinutes = 0;
  let leaveDays = 0;
  let absentDays = 0;
  for (const e of entries) {
    if (e.status === 'present') present++;
    else if (e.status === 'late') {
      lateCount++;
      lateMinutes += e.lateMinutes ?? 15;
    } else if (e.status === 'leave') leaveDays++;
    else if (e.status === 'absent') absentDays++;
  }
  const totalDays = entries.length;
  const workingDays = present + lateCount;
  const expectedDays = totalDays - leaveDays;
  const attendanceRate =
    expectedDays > 0
      ? Math.round((workingDays / expectedDays) * 1000) / 10
      : 100;
  return {
    totalDays,
    workingDays,
    present,
    lateCount,
    lateMinutes,
    leaveDays,
    absentDays,
    attendanceRate,
  };
}
