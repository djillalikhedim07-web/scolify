import type { StaffMember, Student } from '../types';

function numericSuffix(rawId: string, fallbackMod = 999): number {
  const digits = rawId.replace(/\D/g, '');
  if (digits.length > 0) {
    const val = parseInt(digits.slice(-4), 10);
    if (Number.isFinite(val) && val > 0) {
      return val > 999 ? (val % fallbackMod) + 1 : val;
    }
  }
  let hash = 0;
  for (let i = 0; i < rawId.length; i++) {
    hash = (hash * 31 + rawId.charCodeAt(i)) % fallbackMod;
  }
  return hash + 1;
}

export function getStudentOfficialId(student: Pick<Student, 'id' | 'schoolIdCode'>): string {
  if (student.schoolIdCode && student.schoolIdCode.trim()) {
    return student.schoolIdCode.trim();
  }
  const num = numericSuffix(student.id);
  return `SC-2026-${String(num).padStart(3, '0')}`;
}

export function getStaffOfficialId(member: Pick<StaffMember, 'id' | 'employeeIdCode'>): string {
  if (member.employeeIdCode && member.employeeIdCode.trim()) {
    return member.employeeIdCode.trim();
  }
  const num = numericSuffix(member.id);
  return `EMP-2026-${String(num).padStart(3, '0')}`;
}

export function generateNextStudentId(existing: Student[]): string {
  let max = 0;
  for (const st of existing) {
    const code = getStudentOfficialId(st);
    const match = code.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return `SC-2026-${String(max + 1).padStart(3, '0')}`;
}

export function generateNextStaffId(existing: StaffMember[]): string {
  let max = 0;
  for (const m of existing) {
    const code = getStaffOfficialId(m);
    const match = code.match(/(\d+)$/);
    if (match) {
      const n = parseInt(match[1], 10);
      if (Number.isFinite(n) && n > max) max = n;
    }
  }
  return `EMP-2026-${String(max + 1).padStart(3, '0')}`;
}
