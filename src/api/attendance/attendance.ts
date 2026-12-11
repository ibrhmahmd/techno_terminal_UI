import { client } from '../client'

/** Returns the ids the backend skipped (not actively enrolled at the session's level). */
export async function markAttendance(
  sessionId: number,
  entries: { student_id: string; status: 'present' | 'absent' | 'not_taken' }[]
): Promise<number[]> {
  // not_taken only reaches here for never-saved cells, so there is nothing to send for it
  const validEntries = entries.filter(e => e.status !== 'not_taken')
  if (validEntries.length === 0) return []

  const response = await client.post<{ data?: { skipped?: number[] } }>(`/attendance/session/${sessionId}/mark`, {
    entries: validEntries.map(e => ({
      student_id: parseInt(e.student_id),
      status: e.status,
    }))
  })
  return response.data?.data?.skipped ?? []
}

// getAttendanceForLevel and its DTOs live in api/academics (source of truth).
export { getAttendanceForLevel } from '../academics'
export type { AttendanceLevelResponse } from '../academics'
