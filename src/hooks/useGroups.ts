import { useState, useMemo, useCallback } from 'react'
import { useGroupsFlat, useGroupsGrouped } from './useGroupQueries'
import {
  type GroupByField,
  type GroupFilterOptions,
} from '../api/academics'

function isGroupByField(value: string | null): value is GroupByField {
  return value === null
    || value === 'day'
    || value === 'course'
    || value === 'instructor'
    || value === 'status'
}

export type SortField = 'name' | 'course_name' | 'instructor_name' | 'current_student_count'
export type SortDirection = 'asc' | 'desc'

const STORAGE_KEY = 'tt:groups:groupBy'

/**
 * Custom hook for groups logic to reduce component complexity.
 * Implements server-side pagination/filtering and local sorting,
 * localStorage persistence, and cache invalidation support.
 */
export function useGroups() {
  const [searchTerm, setSearchTerm] = useState('')
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(50)
  const [sortField, setSortField] = useState<SortField>('name')
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc')

  // Filter states
  const [selectedCourses, setSelectedCourses] = useState<number[]>([])
  const [selectedInstructors, setSelectedInstructors] = useState<number[]>([])
  const [selectedDays, setSelectedDays] = useState<string[]>([])
  const [selectedLevels, setSelectedLevels] = useState<number[]>([])
  const [selectedStatuses, setSelectedStatuses] = useState<string[]>(['active'])

  // Last choice from localStorage; first visit (or a bad value) opens the All view (#136)
  const [groupBy, setGroupByState] = useState<GroupByField>(() => {
    const stored = localStorage.getItem(STORAGE_KEY)
    return stored !== null && isGroupByField(stored) ? stored : null
  })
  const setGroupBy = useCallback((value: GroupByField) => {
    localStorage.setItem(STORAGE_KEY, String(value))
    setGroupByState(value)
  }, [])

  const isAllView = groupBy === null
  const isGroupedView = groupBy !== null

  // Build filter options
  const filterOptions: GroupFilterOptions = useMemo(() => ({
    q: searchTerm || undefined,
    course_ids: selectedCourses.length > 0 ? selectedCourses : undefined,
    instructor_ids: selectedInstructors.length > 0 ? selectedInstructors : undefined,
    level_numbers: selectedLevels.length > 0 ? selectedLevels : undefined,
    day: selectedDays.length > 0 ? selectedDays : undefined,
    status: selectedStatuses.length > 0 ? selectedStatuses : undefined,
    skip: (currentPage - 1) * pageSize,
    limit: pageSize,
  }), [searchTerm, selectedCourses, selectedInstructors, selectedDays, selectedLevels, selectedStatuses, currentPage, pageSize])

  // Flat query runs if we chose "All"
  const flatQuery = useGroupsFlat(filterOptions, isAllView)
  
  // Grouped query runs if we chose a grouping option
  const groupedQuery = useGroupsGrouped(
    groupBy as Exclude<GroupByField, null>,
    isGroupedView
  )

  const groups = useMemo(() => flatQuery.data?.items ?? [], [flatQuery.data?.items])
  const groupedData = groupedQuery.data ?? []
  const totalGroups = isGroupedView
    ? groupedData.reduce((sum, cat) => sum + cat.count, 0)
    : (flatQuery.data?.total ?? 0)
  const isLoading = flatQuery.isLoading || groupedQuery.isLoading
  const error = flatQuery.error?.message || groupedQuery.error?.message || null

  const refresh = () => {
    if (isAllView) flatQuery.refetch()
    else if (isGroupedView) groupedQuery.refetch()
  }

  const paginatedGroups = useMemo(() => {
    return [...groups].sort((a, b) => {
      const aRaw = a[sortField]
      const bRaw = b[sortField]

      const aValue = sortField === 'current_student_count' ? Number(aRaw) : aRaw
      const bValue = sortField === 'current_student_count' ? Number(bRaw) : bRaw

      if (typeof aValue === 'number' && typeof bValue === 'number') {
        const diff = aValue - bValue
        return sortDirection === 'asc' ? diff : -diff
      }

      const aStr = String(aValue || '').toLowerCase()
      const bStr = String(bValue || '').toLowerCase()

      const cmp = aStr.localeCompare(bStr)
      return sortDirection === 'asc' ? cmp : -cmp
    })
  }, [groups, sortField, sortDirection])
  const totalPages = Math.ceil(totalGroups / pageSize)

  const validSortFields: SortField[] = ['name', 'course_name', 'instructor_name', 'current_student_count']

  const handleSort = (field: string) => {
    const typedField = validSortFields.find(f => f === field) ?? 'name'
    if (sortField === typedField) {
      setSortDirection(prev => prev === 'asc' ? 'desc' : 'asc')
    } else {
      setSortField(typedField)
      setSortDirection('asc')
    }
    // We intentionally do NOT reset currentPage here so they stay on the same page while sorting
  }

  // Expose filter setters
  const filters = useMemo(() => ({
    selectedCourses, setSelectedCourses,
    selectedInstructors, setSelectedInstructors,
    selectedDays, setSelectedDays,
    selectedLevels, setSelectedLevels,
    selectedStatuses, setSelectedStatuses,
  }), [selectedCourses, selectedInstructors, selectedDays, selectedLevels, selectedStatuses])

  return {
    groups,
    totalGroups,
    isLoading,
    error,
    searchTerm,
    setSearchTerm,
    currentPage,
    setCurrentPage,
    pageSize,
    setPageSize,
    sortField,
    sortDirection,
    handleSort,
    paginatedGroups,
    totalPages,
    groupBy,
    setGroupBy,
    groupedData,
    isGroupedView,
    refresh,
    filters,
  }
}
