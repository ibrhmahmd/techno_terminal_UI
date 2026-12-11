import type { AttendanceStatus } from '../api/attendance'

/**
 * Attendance status toggle cycle: not_taken -> present -> absent -> not_taken
 * Single source of truth - shared by the desktop grid and the mobile sheet.
 */
export const ATTENDANCE_STATUSES = ['not_taken', 'present', 'absent'] as const

export function getNextStatus(current: AttendanceStatus, saved = false): AttendanceStatus {
  // A mark already saved on the server can't be cleared (the backend has no delete, #39),
  // so it only flips between present and absent.
  if (saved && current === 'present') return 'absent'
  if (saved && current === 'absent') return 'present'
  const map: Record<string, AttendanceStatus> = {
    'not_taken': 'present',
    'present': 'absent',
    'absent': 'not_taken',
  }
  return map[String(current)] ?? 'not_taken'
}
