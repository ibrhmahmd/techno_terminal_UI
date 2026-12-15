import { useState, useCallback } from 'react'
import {
  getStudentBalance,
  getUnpaidEnrollments,
} from '../../api/finance'
import type {
  StudentBalance,
  UnpaidEnrollment,
} from '../../api/crm/students/types/finance'
import type { PaginationParams, PaginationResult } from '../../types/pagination'
import { extractErrorMessage } from '../../utils/apiErrors'

export interface UseBalanceResult {
  // Data
  balance: StudentBalance | null
  unpaidEnrollments: PaginationResult<UnpaidEnrollment> | null

  // Loading states
  isLoadingBalance: boolean
  isLoadingUnpaidEnrollments: boolean

  // Errors
  balanceError: Error | null
  unpaidEnrollmentsError: Error | null

  // Actions
  fetchBalance: (studentId: number, useMaterialized?: boolean) => Promise<StudentBalance>
  fetchUnpaidEnrollments: (params?: PaginationParams & { group_id?: number }) => Promise<PaginationResult<UnpaidEnrollment>>

  // Utils
  clearErrors: () => void
}

export function useBalance(): UseBalanceResult {
  // Data states
  const [balance, setBalance] = useState<StudentBalance | null>(null)
  const [unpaidEnrollments, setUnpaidEnrollments] = useState<PaginationResult<UnpaidEnrollment> | null>(null)

  // Loading states
  const [isLoadingBalance, setIsLoadingBalance] = useState(false)
  const [isLoadingUnpaidEnrollments, setIsLoadingUnpaidEnrollments] = useState(false)

  // Error states
  const [balanceError, setBalanceError] = useState<Error | null>(null)
  const [unpaidEnrollmentsError, setUnpaidEnrollmentsError] = useState<Error | null>(null)

  const fetchBalance = useCallback(async (studentId: number, useMaterialized: boolean = true) => {
    setIsLoadingBalance(true)
    setBalanceError(null)
    try {
      const data = await getStudentBalance(studentId, useMaterialized)
      setBalance(data)
      return data
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(extractErrorMessage(err))
      setBalanceError(error)
      throw error
    } finally {
      setIsLoadingBalance(false)
    }
  }, [])

  const fetchUnpaidEnrollments = useCallback(async (params: PaginationParams & { group_id?: number } = {}) => {
    setIsLoadingUnpaidEnrollments(true)
    setUnpaidEnrollmentsError(null)
    try {
      const data = await getUnpaidEnrollments(params)
      setUnpaidEnrollments(data)
      return data
    } catch (err: unknown) {
      const error = err instanceof Error ? err : new Error(extractErrorMessage(err))
      setUnpaidEnrollmentsError(error)
      throw error
    } finally {
      setIsLoadingUnpaidEnrollments(false)
    }
  }, [])


  const clearErrors = useCallback(() => {
    setBalanceError(null)
    setUnpaidEnrollmentsError(null)
  }, [])

  return {
    // Data
    balance,
    unpaidEnrollments,

    // Loading states
    isLoadingBalance,
    isLoadingUnpaidEnrollments,

    // Errors
    balanceError,
    unpaidEnrollmentsError,

    // Actions
    fetchBalance,
    fetchUnpaidEnrollments,

    // Utils
    clearErrors,
  }
}
