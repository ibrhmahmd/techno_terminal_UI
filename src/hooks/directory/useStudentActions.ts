import { useState, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useToast } from '../../components/common/useToast'
import { queryKeys } from '../queryKeys'
import { extractErrorMessage } from '../../utils/apiErrors'
import {
  useCreateStudent,
  useUpdateStudent,
  useSoftDeleteStudent,
  useRestoreStudent,
  useHardDeleteStudent,
} from '../useDirectory'
import {
  linkParentToStudent,
  updateStudentStatus,
  type StudentListItem,
  type ParentListItem,
  type CreateStudentDTO,
  type UpdateStudentDTO,
  type StudentStatus,
} from '../../api/crm'
import { runStudentFollowUps } from './studentFollowUps'
import i18n from '../../i18n'

interface UseStudentActionsReturn {
  handleCreateStudent: (
    data: CreateStudentDTO,
    selectedParent: ParentListItem | null,
    status: StudentStatus,
    initialActivity?: { activity_type: string; description: string }
  ) => Promise<void>
  handleEditStudent: (
    student: StudentListItem,
    data: UpdateStudentDTO,
    selectedParent: ParentListItem | null,
    status: StudentStatus
  ) => Promise<void>
  handleSoftDeleteStudent: (student: StudentListItem) => void
  handleRestoreStudent: (student: StudentListItem) => void
  handleHardDeleteStudent: (student: StudentListItem) => void
  isLoading: boolean
}

export function useStudentActions(
  closeCreateModal: () => void,
  closeEditModal: () => void,
  clearSearch: () => void
): UseStudentActionsReturn {
  const { showToast } = useToast()
  const queryClient = useQueryClient()
  const [isLoading, setIsLoading] = useState(false)

  const createStudentMutation = useCreateStudent()
  const updateStudentMutation = useUpdateStudent()
  const softDeleteStudentMutation = useSoftDeleteStudent()
  const restoreStudentMutation = useRestoreStudent()
  const hardDeleteStudentMutation = useHardDeleteStudent()

  const handleCreateStudent = useCallback(
    async (
      data: CreateStudentDTO,
      selectedParent: ParentListItem | null,
      status: StudentStatus,
      initialActivity?: { activity_type: string; description: string }
    ) => {
      setIsLoading(true)
      try {
        let newStudent
        try {
          newStudent = await createStudentMutation.mutateAsync({ ...data, status })
        } catch (err: unknown) {
          // Only a failed create keeps the modal open for a retry.
          showToast(extractErrorMessage(err), 'error')
          return
        }

        const { parentLinked, warning } = await runStudentFollowUps(
          newStudent.id,
          selectedParent?.id ?? null,
          initialActivity,
        )
        if (parentLinked) {
          queryClient.invalidateQueries({ queryKey: queryKeys.directory.parents.all })
        }

        showToast(warning ?? i18n.t('directory:toast.student_created'), warning ? 'error' : 'success')
        closeCreateModal()
        clearSearch()
      } finally {
        setIsLoading(false)
      }
    },
    [createStudentMutation, closeCreateModal, clearSearch, showToast, queryClient]
  )

  const handleEditStudent = useCallback(
    async (
      student: StudentListItem,
      data: UpdateStudentDTO,
      selectedParent: ParentListItem | null,
      status: StudentStatus
    ) => {
      setIsLoading(true)
      try {
        const calls: Promise<unknown>[] = [
          updateStudentMutation.mutateAsync({ id: student.id, data }),
        ]
        if (selectedParent) {
          calls.push(linkParentToStudent(student.id, selectedParent.id))
        }
        if (status !== student.status) {
          calls.push(updateStudentStatus(student.id, { status }))
        }

        const results = await Promise.allSettled(calls)
        const failures = results.filter((r) => r.status === 'rejected')

        if (failures.length > 0) {
          showToast(i18n.t('common:errors.updateStudent'), 'error')
          setIsLoading(false)
          return
        }

        queryClient.invalidateQueries({ queryKey: queryKeys.directory.parents.all })

        showToast('Student updated successfully', 'success')
        closeEditModal()
      } catch {
        showToast(i18n.t('common:errors.updateStudent'), 'error')
      } finally {
        setIsLoading(false)
      }
    },
    [updateStudentMutation, closeEditModal, showToast, queryClient]
  )

  const handleSoftDeleteStudent = useCallback(
    (student: StudentListItem) => {
      softDeleteStudentMutation.mutate(student.id, {
        onSuccess: () => {
          showToast(`Student "${student.full_name}" moved to trash`, 'success')
        },
        onError: () => {
          showToast(i18n.t('common:errors.deleteStudent'), 'error')
        },
      })
    },
    [softDeleteStudentMutation, showToast]
  )

  const handleRestoreStudent = useCallback(
    (student: StudentListItem) => {
      restoreStudentMutation.mutate(student.id, {
        onSuccess: () => {
          showToast(`Student "${student.full_name}" restored`, 'success')
        },
        onError: () => {
          showToast(i18n.t('common:errors.restoreStudent'), 'error')
        },
      })
    },
    [restoreStudentMutation, showToast]
  )

  const handleHardDeleteStudent = useCallback(
    (student: StudentListItem) => {
      hardDeleteStudentMutation.mutate(student.id, {
        onSuccess: () => {
          showToast(`Student "${student.full_name}" permanently deleted`, 'success')
        },
        onError: () => {
          showToast(i18n.t('common:errors.deleteStudentPermanent'), 'error')
        },
      })
    },
    [hardDeleteStudentMutation, showToast]
  )

  return {
    handleCreateStudent,
    handleEditStudent,
    handleSoftDeleteStudent,
    handleRestoreStudent,
    handleHardDeleteStudent,
    isLoading:
      isLoading ||
      createStudentMutation.isPending ||
      updateStudentMutation.isPending ||
      softDeleteStudentMutation.isPending ||
      restoreStudentMutation.isPending ||
      hardDeleteStudentMutation.isPending,
  }
}
