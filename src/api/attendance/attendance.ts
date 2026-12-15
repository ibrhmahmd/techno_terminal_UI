import { client } from '../client'

/** Returns the ids the backend skipped (not actively enrolled at the session's level). */
export async function markAttendance(
  sessionId: number,
  entries: { student_id: string; status: 'present' | 'absent' | 'not_taken' }[]
): Promise<number[]> {
  if (entries.length === 0) return []

  // not_taken clears a saved mark; for a student with no mark it is a no-op (backend #342)
  const response = await client.post<{ data?: { skipped?: number[] } }>(`/attendance/session/${sessionId}/mark`, {
    entries: entries.map(e => ({
      student_id: parseInt(e.student_id),
      status: e.status,
    }))
  })
  return response.data?.data?.skipped ?? []
}

// getAttendanceForLevel and its DTOs live in api/academics (source of truth).
export { getAttendanceForLevel } from '../academics'
export type { AttendanceLevelResponse } from '../academics'
