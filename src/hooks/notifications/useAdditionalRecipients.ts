// Additional Recipients Hooks
// React Query hooks for managing additional email recipients

import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  addRecipient,
  updateRecipient,
  deleteRecipient,
  type AddRecipientRequest,
  type UpdateRecipientRequest,
} from '../../api/notifications'
import { toastError } from '../../components/common/useToast'
import { queryKeys } from '../queryKeys'
const notificationKeys = queryKeys.notifications

/**
 * Hook to add a new additional recipient
 */
export function useAddRecipient() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (request: AddRecipientRequest) => addRecipient(request),
    onError: toastError,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.admin.recipients() })
    },
  })
}

/**
 * Hook to update an existing recipient
 */
export function useUpdateRecipient() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: ({ id, request }: { id: number; request: UpdateRecipientRequest }) =>
      updateRecipient(id, request),
    onError: toastError,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.admin.recipients() })
    },
  })
}

/**
 * Hook to delete a recipient
 */
export function useDeleteRecipient() {
  const queryClient = useQueryClient()
  
  return useMutation({
    mutationFn: (id: number) => deleteRecipient(id),
    onError: toastError,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: notificationKeys.admin.recipients() })
    },
  })
}


