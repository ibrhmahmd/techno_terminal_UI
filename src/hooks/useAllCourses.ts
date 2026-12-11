import { useQuery } from '@tanstack/react-query'
import { getCoursesPaginated, type Course } from '../api/academics'
import { queryKeys } from './queryKeys'

/** Fetch every course by paging until a short page; one shared cache entry for all pickers. */
export function useAllCourses(enabled = true) {
  return useQuery({
    queryKey: queryKeys.courses,
    queryFn: async () => {
      const all: Course[] = []
      const limit = 100
      for (let skip = 0; ; skip += limit) {
        const result = await getCoursesPaginated({ skip, limit })
        const items = result.items || []
        all.push(...items)
        if (items.length < limit) break
      }
      return all
    },
    enabled,
    staleTime: 5 * 60 * 1000,
  })
}
