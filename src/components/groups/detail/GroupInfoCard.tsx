import { Edit2, Trash2, Archive, ArrowUpCircle, Users, Calendar, Clock, BookOpen, PlusCircle } from 'lucide-react'
import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import type { EnrichedGroupPublic, LevelDetailDTO } from '../../../api/academics'
import { LevelBadge } from '../shared/LevelBadge'
import { GroupStatusBadge } from '../shared/GroupStatusBadge'
import { useDebounce } from '../../../hooks/useDebounce'
import { formatTime } from '../../../utils/formatting'
import { LoadingSpinner } from '../../common/LoadingSpinner'
import { translateDay } from '../../../utils/dayTranslation'
import { useIsAdmin } from '../../../store/authStore'


interface GroupInfoCardProps {
  group: EnrichedGroupPublic
  currentLevel: LevelDetailDTO | null
  onEdit: () => void
  onDelete: () => void
  onArchive: () => void
  onLevelUp: () => void
  onCreateNewLevel: () => void
  canLevelUp: boolean
  onNotesChange?: (notes: string) => void
  isSavingNotes?: boolean
  isLevelUpPending?: boolean
}

export function GroupInfoCard({
  group,
  currentLevel,
  onEdit,
  onDelete,
  onArchive,
  onLevelUp,
  onCreateNewLevel,
  canLevelUp,
  onNotesChange,
  isSavingNotes,
  isLevelUpPending = false,
}: GroupInfoCardProps) {
  const isAdmin = useIsAdmin()
  const { t } = useTranslation('groups')
  const [notes, setNotes] = useState(group.notes || '')
  const debouncedNotes = useDebounce(notes, 500)
  const serverNotes = group.notes || ''

  // Adopt a *changed* server value (e.g. a refetch) while rendering. Gating on the change
  // is what keeps the autosave safe: right after a save the parent has not refetched yet,
  // so the server still holds the previous value, and re-adopting it here would wipe what
  // the user just typed. The two value checks then ignore an echo of our own save (the
  // settled value already equals it) and anything the user is in the middle of typing.
  const [prevServerNotes, setPrevServerNotes] = useState(serverNotes)
  if (serverNotes !== prevServerNotes) {
    setPrevServerNotes(serverNotes)
    if (serverNotes !== notes && serverNotes !== debouncedNotes) setNotes(serverNotes)
  }

  // Autosave once the debounce has caught up, and only when the settled value differs from
  // what the server already holds: an adopted value or the echo of an earlier save is a
  // no-op, and must not be sent back.
  useEffect(() => {
    if (debouncedNotes !== notes) return
    if (debouncedNotes === serverNotes) return
    onNotesChange?.(debouncedNotes)
  }, [debouncedNotes, notes, serverNotes, onNotesChange])

  const handleNotesChange = (value: string) => {
    setNotes(value)
  }

  return (
    <div className="bg-white rounded-md border border-slate-200/50 shadow-sm p-6">
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-4">
        <div>
          <h1 className="text-2xl font-extrabold font-headline text-slate-900 tracking-tight">{group.name}</h1>
          <div className="flex items-center gap-3 mt-2">
            <GroupStatusBadge status={group.status} />
            {currentLevel && (
              <span className="flex items-center gap-1.5 text-sm text-slate-600 font-body">
                <LevelBadge level={currentLevel.level_number} size="sm" isActive />
                {t('groupInfoCard.current_level')}
              </span>
            )}
          </div>
        </div>
        {/* Group and level changes are admin-only on the backend (#139) */}
        {isAdmin && <div className="flex flex-wrap items-center gap-2">
          {canLevelUp && (
            <button
              onClick={onLevelUp}
              disabled={isLevelUpPending}
              className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-green-700 bg-green-50 rounded hover:bg-green-100 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isLevelUpPending
                ? <LoadingSpinner size="sm" />
                : <ArrowUpCircle className="w-4 h-4" />}
              {isLevelUpPending ? t('groupInfoCard.leveling_up') : t('groupInfoCard.level_up')}
            </button>
          )}
          <button
            onClick={onCreateNewLevel}
            className="flex items-center gap-1.5 px-3 py-2 text-sm font-bold text-secondary bg-secondary/15 rounded hover:bg-secondary/25 transition-colors"
          >
            <PlusCircle className="w-4 h-4" />
            {t('groupInfoCard.new_level')}
          </button>
          <button
            onClick={onEdit}
            aria-label={t('groupInfoCard.edit_group_aria')}
            className="p-2 text-slate-600 hover:text-slate-900 hover:bg-slate-100 rounded transition-colors"
          >
            <Edit2 className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            onClick={onArchive}
            aria-label={t('groupInfoCard.archive_group_aria')}
            className="p-2 text-amber-600 hover:text-amber-700 hover:bg-amber-50 rounded transition-colors"
          >
            <Archive className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            onClick={onDelete}
            aria-label={t('groupInfoCard.delete_group_aria')}
            className="p-2 text-red-600 hover:text-red-700 hover:bg-red-50 rounded transition-colors"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded border border-slate-100">
          <Users className="w-5 h-5 text-slate-400" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('groupInfoCard.instructor')}</p>
            {group.instructor_id && isAdmin ? (
              <Link
                to={`/staff?search=${encodeURIComponent(group.instructor_name || '')}`}
                className="text-sm font-semibold text-secondary hover:underline"
              >
                {group.instructor_name || t('groupInfoCard.not_assigned')}
              </Link>
            ) : (
              <p className="text-sm font-semibold text-slate-900">{group.instructor_name || t('groupInfoCard.not_assigned')}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded border border-slate-100">
          <BookOpen className="w-5 h-5 text-slate-400" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('groupInfoCard.course')}</p>
            {group.course_id ? (
              <Link
                to={`/courses/${group.course_id}`}
                className="text-sm font-semibold text-secondary hover:underline"
              >
                {group.course_name || t('groupInfoCard.not_assigned')}
              </Link>
            ) : (
              <p className="text-sm font-semibold text-slate-900">{group.course_name || t('groupInfoCard.not_assigned')}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded border border-slate-100">
          <Calendar className="w-5 h-5 text-slate-400" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('groupInfoCard.schedule')}</p>
            <p className="text-sm font-semibold text-slate-900 flex items-center gap-1.5">
              {group.schedule?.day ? translateDay(group.schedule.day, t) : t('groupInfoCard.no_day')}
              <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
              {formatTime(group.schedule?.start_time || '') || '--:--'} - {formatTime(group.schedule?.end_time || '') || '--:--'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3 p-3 bg-slate-50 rounded border border-slate-100">
          <Users className="w-5 h-5 text-slate-400" aria-hidden="true" />
          <div>
            <p className="text-xs font-bold text-slate-500 uppercase tracking-wider">{t('groupInfoCard.students_in_level')}</p>
            <p className="text-sm font-semibold text-slate-900">
              {group.current_student_count ?? 0}
            </p>
          </div>
        </div>
      </div>

      {/* Notes Section */}
      <div className="mt-6 border-t border-slate-100 pt-6">
        <label htmlFor="group-notes" className="block text-xs font-bold text-slate-500 uppercase tracking-wider mb-2">
          {t('groupInfoCard.group_notes')}
          {isSavingNotes && <span className="ms-2 text-xs text-slate-400 font-normal normal-case">{t('groupInfoCard.saving')}</span>}
        </label>
        <textarea
          id="group-notes"
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          readOnly={!isAdmin}
          placeholder={t('groupInfoCard.notes_placeholder')}
          className="w-full px-1 py-2 text-sm text-slate-700 bg-transparent border-b-2 border-slate-200 focus:border-secondary focus:outline-none transition-colors resize-none"
          rows={3}
        />
      </div>
    </div>
  )
}
