import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { QuickActionWidget } from './QuickActionWidget'
import { StatWidget } from './StatWidget'
import { Modal } from '../common'
import { StudentForm } from '../crm/StudentForm'
import { useCreateStudent } from '../../hooks/useDirectory'
import { runStudentFollowUps } from '../../hooks/directory/studentFollowUps'
import { useAuthStore } from '../../store/authStore'
import { useToast } from '../common/useToast'
import type { ParentListItem, CreateStudentDTO, StudentStatus } from '../../api/crm'

interface QuickActionsGridProps {
  todaySessionCount: number
}

export function QuickActionsGrid({ todaySessionCount }: QuickActionsGridProps) {
  const navigate = useNavigate()
  const { t } = useTranslation('dashboard')
  const { showToast, ToastComponent } = useToast()
  const [isQuickRegisterOpen, setIsQuickRegisterOpen] = useState(false)
  
  const isInstructor = useAuthStore((s) => s.user?.role) === 'instructor'

  const createStudentMutation = useCreateStudent()

  const handleQuickRegister = () => {
    setIsQuickRegisterOpen(true)
  }

  const handleCreateStudent = async (
    data: CreateStudentDTO,
    selectedParent: ParentListItem | null,
    status: StudentStatus,
    initialActivity?: { activity_type: string; description: string }
  ) => {
    let newStudent
    try {
      newStudent = await createStudentMutation.mutateAsync({ ...data, status })
    } catch {
      showToast(t('quick_actions.student_register_failed'), 'error')
      return
    }

    const { warning } = await runStudentFollowUps(newStudent.id, selectedParent?.id ?? null, initialActivity)
    showToast(warning ?? t('quick_actions.student_registered_success'), warning ? 'error' : 'success')
    setIsQuickRegisterOpen(false)
  }

  return (
    <section className="w-full" aria-label={t('quick_actions.aria_label')}>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <QuickActionWidget
          icon="person_add"
          title={t('quick_actions.quick_register')}
          subtitle={t('quick_actions.quick_register_subtitle')}
          variant="primary"
          onClick={handleQuickRegister}
        />

        {!isInstructor && (
        <QuickActionWidget
          icon="payment"
          title={t('quick_actions.create_payment')}
          subtitle={t('quick_actions.create_payment_subtitle')}
          variant="secondary"
          onClick={() => navigate('/finance')}
        />
        )}

        <StatWidget
          value={todaySessionCount}
          label={t('quick_actions.todays_sessions')}
          icon="event_note"
          trend="neutral"
        />

        {!isInstructor && (
        <QuickActionWidget
          icon="analytics"
          title={t('quick_actions.quick_reports')}
          subtitle={t('quick_actions.quick_reports_subtitle')}
          variant="accent"
          onClick={() => navigate('/reports')}
        />
        )}
      </div>

      {/* Quick Register Modal */}
      <Modal
        isOpen={isQuickRegisterOpen}
        onClose={() => setIsQuickRegisterOpen(false)}
        title={t('quick_actions.quick_register_student')}
      >
        <StudentForm
          onSubmit={(data, parent, status, initialActivity) =>
            handleCreateStudent(data, parent, status, initialActivity)
          }
          onCancel={() => setIsQuickRegisterOpen(false)}
          mode="create"
        />
      </Modal>

      {ToastComponent}
    </section>
  )
}
