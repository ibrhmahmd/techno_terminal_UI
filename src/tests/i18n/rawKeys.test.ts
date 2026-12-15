import i18n from '../../i18n'
import { translateDay } from '../../utils/dayTranslation'

// UX-58/64/65 (#135, #141, #142): these keys rendered as raw strings.
describe.each(['en', 'ar'])('raw i18n keys (%s)', (lng) => {
  it('translates common keys used by Directory, Staff and course delete', () => {
    const t = i18n.getFixedT(lng, 'common')
    for (const key of ['buttons.delete', 'labels.searchPlaceholder', 'labels.status', 'labels.student', 'errors.somethingWentWrong', 'errors.tryAgain']) {
      expect(i18n.exists(key, { lng, ns: 'common' })).toBe(true)
      expect(t(key)).not.toBe(key)
    }
  })

  it('translateDay works with a t bound to another namespace', () => {
    const t = i18n.getFixedT(lng, 'groups')
    expect(translateDay('Monday', t)).toBe(i18n.getFixedT(lng, 'dashboard')('days.monday'))
    expect(translateDay('Monday', t)).not.toContain('days.')
  })
})
