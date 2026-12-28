import type {
  ClassGroup,
  School,
  StaffMember,
  Student,
  UserCredentialRecord,
  UserRole,
} from '../types';
import { INITIAL_SCHOOLS, TODAY_ISO } from '../data/initialData';

export interface DemoAccountPreset {
  role: UserRole;
  labelAr: string;
  labelFr: string;
  displayNameAr: string;
  displayNameFr: string;
  username: string;
  phone?: string;
  schoolId?: string;
  assignedClassId?: string;
  studentId?: string;
}

export const DEMO_ACCOUNTS: DemoAccountPreset[] = [
  {
    role: 'superadmin',
    labelAr: 'دخول كمالك المنصة',
    labelFr: 'Super Admin',
    displayNameAr: 'إدارة منصة Scolify',
    displayNameFr: 'Direction Scolify',
    username: 'owner@scolify.dz',
    phone: '+213 550 00 00 01',
    schoolId: INITIAL_SCHOOLS[0]?.id,
  },
  {
    role: 'admin',
    labelAr: 'دخول كمدير روضة',
    labelFr: 'Directeur',
    displayNameAr: 'أ. سلمى بلحاج',
    displayNameFr: 'Mme Salma Belhadj',
    username: 'director@baraem.dz',
    phone: '+213 550 48 19 62',
    schoolId: 'sch-baraem',
  },
  {
    role: 'teacher',
    labelAr: 'دخول كمربية',
    labelFr: 'Éducatrice',
    displayNameAr: 'سارة بن خالدي',
    displayNameFr: 'Sara Benkhaldi',
    username: 's.benkhaldi@scolify.dz',
    phone: '+213 552 19 44 08',
    schoolId: 'sch-baraem',
    assignedClassId: 'baraem',
  },
  {
    role: 'parent',
    labelAr: 'دخول كولي أمر',
    labelFr: 'Parent',
    displayNameAr: 'كريم بن عيسى',
    displayNameFr: 'Karim Benaisa',
    username: 'k.benaisa@algerie.dz',
    phone: '+213 554 21 89 03',
    schoolId: 'sch-baraem',
    studentId: 'st-1',
  },
];

export function generateTempPassword(): string {
  const arr = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    arr[0] = Math.floor(Math.random() * 900000);
  }
  const digits = String(1000 + (arr[0] % 9000));
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const ch1 = letters[arr[0] % letters.length];
  const ch2 = letters[(arr[0] >> 5) % letters.length];
  return `SC-${ch1}${ch2}${digits}`;
}

export function generateOtpCode(): string {
  const arr = new Uint32Array(1);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(arr);
  } else {
    arr[0] = Math.floor(Math.random() * 9000);
  }
  return String(1000 + (arr[0] % 9000));
}

export function normalizePhone(value: string): string {
  return value.replace(/\D/g, '');
}

function slugifyAscii(raw: string, fallback: string): string {
  const cleaned = raw
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '.')
    .replace(/^\.+|\.+$/g, '');
  return cleaned || fallback;
}

export function buildStaffCredential(
  member: StaffMember,
  school: School,
  assignedClass?: ClassGroup
): UserCredentialRecord {
  const slug = slugifyAscii(member.fullNameFr, `staff.${member.id.slice(-4)}`);
  const username = member.email?.includes('@')
    ? member.email
    : `${slug}@${school.code.toLowerCase()}.scolify.dz`;
  return {
    id: `cred-sf-${member.id}`,
    role: 'teacher',
    displayNameAr: member.fullNameAr,
    displayNameFr: member.fullNameFr,
    username,
    phone: member.phone,
    tempPassword: generateTempPassword(),
    schoolId: school.id,
    schoolNameAr: school.nameAr,
    schoolNameFr: school.nameFr,
    schoolCode: school.code,
    subtitleAr: assignedClass
      ? `${member.roleAr} — ${assignedClass.nameAr}`
      : member.roleAr,
    subtitleFr: assignedClass
      ? `${member.roleFr} — ${assignedClass.nameFr}`
      : member.roleFr,
    assignedClassId: assignedClass?.id,
    createdAt: TODAY_ISO,
  };
}

export function buildParentCredential(
  student: Student,
  school: School,
  cls?: ClassGroup
): UserCredentialRecord {
  const phoneClean = student.parentPhone.trim();
  const slug = slugifyAscii(student.parentNameFr, `parent.${student.id.slice(-4)}`);
  return {
    id: `cred-st-${student.id}`,
    role: 'parent',
    displayNameAr: student.parentNameAr,
    displayNameFr: student.parentNameFr,
    username: phoneClean || `${slug}@scolify.dz`,
    phone: phoneClean,
    tempPassword: generateTempPassword(),
    schoolId: school.id,
    schoolNameAr: school.nameAr,
    schoolNameFr: school.nameFr,
    schoolCode: school.code,
    subtitleAr: cls
      ? `ولي أمر: ${student.fullNameAr} (${cls.nameAr})`
      : `ولي أمر: ${student.fullNameAr}`,
    subtitleFr: cls
      ? `Parent de : ${student.fullNameFr} (${cls.nameFr})`
      : `Parent de : ${student.fullNameFr}`,
    studentId: student.id,
    createdAt: TODAY_ISO,
  };
}
