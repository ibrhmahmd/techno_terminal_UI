import { useQuery } from '@tanstack/react-query'
import {
  getGroupsPaginated,
  getGroupsGrouped,
  getGroupsByCourse,
  type GroupByField,
  type GroupGroup,
  type GroupFilterOptions,
} from '../api/academics'
import { queryKeys } from './queryKeys'

// ── Query Keys ──────────────────────────────────────────

const groupKeys = {
  all:     queryKeys.groups,
  flat:    queryKeys.groupFlat,
  grouped: queryKeys.groupGrouped,
  byCourse: queryKeys.groupByCourse,
}

// ── Queries ───────────────────────────────────────────────────────────────────

/** Flat all-groups list with server-side filters (used when groupBy === null / ALL) */
export function useGroupsFlat(filters: GroupFilterOptions | undefined, enabled: boolean) {
  return useQuery({
    queryKey: groupKeys.flat(filters),
    queryFn: () => getGroupsPaginated(filters),
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}

/** Grouped view (used when groupBy is day | course | instructor | status) */
export function useGroupsGrouped(groupBy: Exclude<GroupByField, null>, enabled: boolean) {
  return useQuery({
    queryKey: groupKeys.grouped(groupBy),
    queryFn: async () => {
      // The backend pages over buckets (one per course/day/...), max 200 a page; fetch them all.
      const limit = 200
      const buckets: GroupGroup[] = []
      for (let skip = 0; ; skip += limit) {
        const page = await getGroupsGrouped(groupBy, { skip, limit })
        buckets.push(...page.groups)
        if (page.groups.length < limit || buckets.length >= page.total) return buckets
      }
    },
    staleTime: 5 * 60 * 1000,
    enabled,
  })
}

/** Get groups by course ID */
export function useGroupsByCourse(courseId: number, enabled: boolean = true) {
  return useQuery({
    queryKey: groupKeys.byCourse(courseId),
    queryFn: () => getGroupsByCourse(courseId),
    enabled: enabled && courseId > 0,
    staleTime: 5 * 60 * 1000,
  })
}


