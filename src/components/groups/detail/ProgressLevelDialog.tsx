import { useEffect, useRef } from 'react'
import { X, ArrowRightCircle, Users, BookOpen, Calendar as CalendarIcon, DollarSign, CheckCircle2, Info } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { LoadingSpinner } from '../../common/LoadingSpinner'
import { useProgressLevelForm } from '../../../hooks/useProgressLevelForm'
import { SearchablePillSelector } from '../../common/SearchablePillSelector'
import type { ProgressGroupLevelRequest } from '../../../api/academics'
import { toLocalISODate } from '../../../utils/formatting'

interface ProgressLevelDialogProps {
  isOpen: boolean
  groupId: number
  currentLevelNumber: number
  currentInstructorId: number
  currentCourseId: number
  currentGroupName: string
  currentPriceOverride: number | null | undefined
  onClose: () => void
  onConfirm: (data: ProgressGroupLevelRequest) => Promise<void>
  isLoading: boolean
  triggerRef?: React.RefObject<HTMLElement | null>
}

export function ProgressLevelDialog({
  isOpen,
  groupId,
  currentLevelNumber,
  currentInstructorId,
  currentCourseId,
  currentGroupName,
  currentPriceOverride,
  onClose,
  onConfirm,
  isLoading,
  triggerRef,
}: ProgressLevelDialogProps) {
  const { t } = useTranslation('groups')
  const dialogRef = useRef<HTMLDivElement>(null)
  const {
    formData,
    setTargetLevel,
    setInstructorId,
    setCourseId,
    setGroupName,
    setSessionStartDate,
    setPriceOverride,
    setAutoMigrateEnrollments,
    setCompleteCurrentLevel,
    resetForm,
    courses,
    employees,
    isLoadingCourses,
    isLoadingEmployees,
    isValid,
    toApiRequest,
  } = useProgressLevelForm(groupId, undefined, isOpen)

  // Reset form with defaults when dialog opens
  useEffect(() => {
    if (isOpen) {
      const defaultStartDate = new Date()
      defaultStartDate.setDate(defaultStartDate.getDate() + 7)

      resetForm({
        target_level: currentLevelNumber + 1,
        instructor_id: currentInstructorId,
        course_id: currentCourseId,
        group_name: currentGroupName,
        session_start_date: toLocalISODate(defaultStartDate),
        price_override: currentPriceOverride ?? null,
        auto_migrate_enrollments: true,
        complete_current_level: true,
      })
    }
  }, [isOpen, currentLevelNumber, currentInstructorId, currentCourseId, currentGroupName, currentPriceOverride, resetForm])

  // Block Escape key from closing the dialog while loading
  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isLoading) {
        e.stopPropagation()
        e.preventDefault()
      }
    }
    document.addEventListener('keydown', handleKeyDown, true) // capture phase
    return () => document.removeEventListener('keydown', handleKeyDown, true)
  }, [isOpen, isLoading])

  // Focus trap and focus return
  useEffect(() => {
    if (!isOpen || !dialogRef.current) return
    const dialog = dialogRef.current
    const trigger = triggerRef?.current
    const focusable = dialog.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )
    const first = focusable[0]
    const last = focusable[focusable.length - 1]
    first?.focus()

    const handleTab = (e: KeyboardEvent) => {
      if (e.key !== 'Tab') return
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last?.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first?.focus()
      }
    }
    dialog.addEventListener('keydown', handleTab)
    return () => {
      dialog.removeEventListener('keydown', handleTab)
      trigger?.focus()
    }
  }, [isOpen, triggerRef])

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!isValid || isLoading) return   // ← guard both conditions

    await onConfirm(toApiRequest())
  }


  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-slate-900/40 backdrop-blur-sm" onClick={isLoading ? undefined : onClose} />
      <div 
        ref={dialogRef} 
        role="dialog" 
        aria-modal="true" 
        aria-labelledby="progress-level-title" 
        className="relative bg-surface rounded-xl shadow-2xl w-full max-w-2xl mx-4 max-h-[90vh] overflow-hidden flex flex-col"
      >
        <div className="flex items-center justify-between p-6 bg-surface-container-lowest border-b border-surface-container-low">
          <div>
            <h2 id="progress-level-title" className="text-xl font-headline font-bold text-slate-900 flex items-center gap-2">
              <ArrowRightCircle className="w-6 h-6 text-secondary" />
              {t('progressDialog.title')}
            </h2>
            <p className="text-sm text-slate-500 mt-1">
              {t('progressDialog.subtitle')}
            </p>
          </div>
          <button
            onClick={onClose}
            disabled={isLoading}
            className="p-2 hover:bg-surface-container rounded-lg transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
            aria-label={t('progressDialog.close_aria')}
          >
            <X className="w-5 h-5 text-slate-500" />
          </button>
        </div>

        <form id="progress-level-form" onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6 space-y-8 bg-surface">

          {/* Dynamic Action Summary Disclaimer */}
          <div className="flex gap-3 p-4 rounded-lg bg-blue-50 border border-blue-200 ring-1 ring-blue-100">
            <Info className="w-5 h-5 text-blue-500 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="flex-1">
              <p className="text-sm font-bold text-blue-800 mb-1.5">{t('progressDialog.action_will')}</p>
              <ul className="space-y-1">
                <li className="flex items-center gap-1.5 text-sm text-blue-700">
                  <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                  {t('progressDialog.create_level', { level: formData.target_level })}
                </li>
                {formData.complete_current_level && (
                  <li className="flex items-center gap-1.5 text-sm text-blue-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    {t('progressDialog.mark_completed', { level: currentLevelNumber })}
                  </li>
                )}
                {formData.auto_migrate_enrollments && (
                  <li className="flex items-center gap-1.5 text-sm text-blue-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    {t('progressDialog.migrate_enrollments')}
                  </li>
                )}
                {formData.session_start_date && (
                  <li className="flex items-center gap-1.5 text-sm text-blue-700">
                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                    {t('progressDialog.generate_sessions', { date: formData.session_start_date })}
                  </li>
                )}
              </ul>
              <p className="text-xs text-blue-500 mt-2 font-medium">⚠️ {t('progressDialog.cannot_undone')}</p>
            </div>
          </div>
          <section>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-secondary" />
              {t('progressDialog.level_details')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface-container-lowest p-4 rounded-lg border border-surface-container-low">
              
              <div>
                <label htmlFor="target-level" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('progressDialog.target_level')} <span className="text-red-500">*</span>
                </label>
                <input
                  id="target-level"
                  type="number"
                  min={currentLevelNumber + 1}
                  value={formData.target_level}
                  onChange={(e) => setTargetLevel(Number(e.target.value))}
                  disabled={isLoading}
                  className="w-full px-3 py-2 bg-transparent border-0 border-b-2 border-surface-container-high focus:ring-0 focus:border-secondary outline-none transition-all rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
                  required
                />
                <p className="text-xs text-slate-500 mt-1">
                  {t('progressDialog.must_be_gt', { level: currentLevelNumber })}
                </p>
              </div>

              <div>
                <label htmlFor="progress-group-name" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('progressDialog.group_name_override')}
                </label>
                <input
                  id="progress-group-name"
                  type="text"
                  value={formData.group_name}
                  onChange={(e) => setGroupName(e.target.value)}
                  placeholder={currentGroupName}
                  maxLength={255}
                  disabled={isLoading}
                  className="w-full px-3 py-2 bg-transparent border-0 border-b-2 border-surface-container-high focus:ring-0 focus:border-secondary outline-none transition-all rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('progressDialog.course')}
                </label>
                <SearchablePillSelector
                  options={courses.map(c => ({ id: c.id, label: c.name, subLabel: c.category }))}
                  value={formData.course_id ?? null}
                  onChange={(val) => setCourseId(val ? Number(val) : null)}
                  placeholder={t('progressDialog.keep_current')}
                  disabled={isLoadingCourses || isLoading}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1">
                  {t('progressDialog.instructor')}
                </label>
                <SearchablePillSelector
                  options={employees.map(emp => ({ id: emp.id, label: emp.full_name, subLabel: emp.job_title }))}
                  value={formData.instructor_id ?? null}
                  onChange={(val) => setInstructorId(val ? Number(val) : null)}
                  placeholder={t('progressDialog.keep_current')}
                  disabled={isLoadingEmployees || isLoading}
                />
              </div>

            </div>
          </section>

          {/* Pricing & Scheduling */}
          <section>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-secondary" />
              {t('progressDialog.scheduling_pricing')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface-container-lowest p-4 rounded-lg border border-surface-container-low">
              
              <div>
                <label htmlFor="progress-start-date" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('progressDialog.session_start_date')} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <input
                    id="progress-start-date"
                    type="date"
                    value={formData.session_start_date}
                    onChange={(e) => setSessionStartDate(e.target.value)}
                    disabled={isLoading}
                    className="w-full ps-9 pe-3 py-2 bg-transparent border-0 border-b-2 border-surface-container-high focus:ring-0 focus:border-secondary outline-none transition-all rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
                    required
                  />
                  <CalendarIcon className="w-4 h-4 text-slate-400 absolute start-1 top-2.5 pointer-events-none" />
                </div>
              </div>

              <div>
                <label htmlFor="progress-price" className="block text-sm font-medium text-slate-700 mb-1">
                  {t('progressDialog.price_override')}
                </label>
                <div className="relative">
                  <input
                    id="progress-price"
                    type="number"
                    min={0}
                    step={0.01}
                    value={formData.price_override ?? ''}
                    onChange={(e) => setPriceOverride(e.target.value ? Number(e.target.value) : null)}
                    onWheel={(e) => (e.target as HTMLInputElement).blur()}
                    onKeyDown={(e) => { if (e.key === 'ArrowUp' || e.key === 'ArrowDown') e.preventDefault() }}
                    placeholder={t('progressDialog.course_default')}
                    disabled={isLoading}
                    className="w-full ps-9 pe-3 py-2 bg-transparent border-0 border-b-2 border-surface-container-high focus:ring-0 focus:border-secondary outline-none transition-all rounded-none disabled:opacity-50 disabled:cursor-not-allowed"
                  />
                  <DollarSign className="w-4 h-4 text-slate-400 absolute start-1 top-2.5 pointer-events-none" />
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  {t('progressDialog.leave_empty_hint')}
                </p>
              </div>

            </div>
          </section>

          {/* Lifecycle Actions */}
          <section>
            <h3 className="text-sm font-bold text-slate-900 uppercase tracking-wider mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-secondary" />
              {t('progressDialog.lifecycle_actions')}
            </h3>
            <div className="flex flex-col gap-3">
              
              <label
                className={`flex items-center gap-4 p-4 rounded-lg border transition-all ${
                  isLoading
                    ? 'opacity-60 cursor-not-allowed'
                    : 'cursor-pointer'
                } ${
                  formData.auto_migrate_enrollments 
                    ? 'bg-secondary/5 border-secondary/30 ring-1 ring-secondary/20' 
                    : 'bg-surface-container-lowest border-surface-container-low hover:border-surface-container-highest'
                }`}
              >
                <div className="flex-1">
                  <span className="block text-sm font-bold text-slate-900">{t('progressDialog.auto_migrate')}</span>
                  <span className="block text-xs text-slate-500 mt-0.5">{t('progressDialog.auto_migrate_desc')}</span>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${
                  formData.auto_migrate_enrollments ? 'bg-secondary' : 'bg-slate-300'
                }`}>
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform ${
                    formData.auto_migrate_enrollments ? 'translate-x-4' : 'translate-x-0'
                  }`} />
                </div>
                {/* Hidden input for accessibility */}
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={formData.auto_migrate_enrollments}
                  disabled={isLoading}
                  onChange={(e) => setAutoMigrateEnrollments(e.target.checked)}
                />
              </label>

              <label
                className={`flex items-center gap-4 p-4 rounded-lg border transition-all ${
                  isLoading
                    ? 'opacity-60 cursor-not-allowed'
                    : 'cursor-pointer'
                } ${
                  formData.complete_current_level 
                    ? 'bg-emerald-50 border-emerald-200 ring-1 ring-emerald-100' 
                    : 'bg-surface-container-lowest border-surface-container-low hover:border-surface-container-highest'
                }`}
              >
                <div className="flex-1">
                  <span className="block text-sm font-bold text-slate-900">{t('progressDialog.complete_level')}</span>
                  <span className="block text-xs text-slate-500 mt-0.5">{t('progressDialog.complete_level_desc', { level: currentLevelNumber })}</span>
                </div>
                <div className={`w-10 h-6 rounded-full transition-colors flex items-center px-1 ${
                  formData.complete_current_level ? 'bg-emerald-500' : 'bg-slate-300'
                }`}>
                  <div className={`w-4 h-4 rounded-full bg-white transition-transform flex items-center justify-center ${
                    formData.complete_current_level ? 'translate-x-4' : 'translate-x-0'
                  }`}>
                    {formData.complete_current_level && <CheckCircle2 className="w-3 h-3 text-emerald-500" />}
                  </div>
                </div>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={formData.complete_current_level}
                  disabled={isLoading}
                  onChange={(e) => setCompleteCurrentLevel(e.target.checked)}
                />
              </label>

            </div>
          </section>

        </form>

        <div className="p-6 bg-surface-container-lowest border-t border-surface-container-low flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-slate-600 hover:text-slate-900 hover:bg-surface-container rounded-lg transition-colors"
          >
            {t('progressDialog.cancel')}
          </button>
          <button
            type="submit"
            form="progress-level-form"
            disabled={isLoading || !isValid}
            className="px-6 py-2 bg-secondary text-white text-sm font-bold rounded-lg hover:bg-secondary/90 disabled:opacity-50 flex items-center gap-2 transition-colors shadow-sm"
          >
            {isLoading && <LoadingSpinner size="sm" />}
            {t('progressDialog.confirm_progression')}
          </button>
        </div>
      </div>
    </div>
  )
}
