import { linkParentToStudent } from '../../api/crm'
import { logActivity } from '../../api/crm/students/activity'
import i18n from '../../i18n'

/**
 * Runs the calls that follow creating a student (link parent, log first activity).
 * Never throws: the student already exists, so a failure here must not look like a
 * failed create, or staff retry and get a duplicate (#40).
 * Returns a warning naming the failed steps, or null when all succeeded.
 */
export async function runStudentFollowUps(
  studentId: number,
  parentId: number | null,
  initialActivity?: { activity_type: string; description: string },
): Promise<{ parentLinked: boolean; warning: string | null }> {
  const steps: [string, Promise<unknown>][] = []
  if (parentId != null) steps.push(['step_link_parent', linkParentToStudent(studentId, parentId)])
  if (initialActivity?.description) steps.push(['step_log_activity', logActivity(studentId, initialActivity)])

  const results = await Promise.allSettled(steps.map(([, p]) => p))
  const failed = steps.filter((_, i) => results[i].status === 'rejected').map(([key]) => key)
  const parentLinked = parentId != null && !failed.includes('step_link_parent')
  if (failed.length === 0) return { parentLinked, warning: null }

  const names = failed.map((key) => i18n.t(`directory:toast.${key}`)).join(', ')
  return { parentLinked, warning: i18n.t('directory:toast.created_followup_failed', { steps: names }) }
}
