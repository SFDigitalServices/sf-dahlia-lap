import { getPageFromUrlParams, setPageInUrlParams } from 'components/lease_ups/utils/pageUrlParams'

describe('getPageFromUrlParams', () => {
  const get = (query) => getPageFromUrlParams(new URLSearchParams(query))

  test('converts the 1-indexed url page to a 0-indexed page', () => {
    expect(get('page=1')).toBe(0)
    expect(get('page=15')).toBe(14)
  })

  test('defaults to the first page when the page is missing or invalid', () => {
    expect(get('')).toBe(0)
    expect(get('status=Approved')).toBe(0)
    expect(get('page=0')).toBe(0)
    expect(get('page=-3')).toBe(0)
    expect(get('page=abc')).toBe(0)
    expect(get('page=2.5')).toBe(0)
  })
})

describe('setPageInUrlParams', () => {
  const set = (query, page) => setPageInUrlParams(new URLSearchParams(query), page).toString()

  test('sets the 1-indexed page and keeps other params', () => {
    expect(set('status=Approved', 14)).toBe('status=Approved&page=15')
    expect(set('page=2&status=Approved', 2)).toBe('page=3&status=Approved')
  })

  test('removes the param for the first page', () => {
    expect(set('status=Approved&page=2', 0)).toBe('status=Approved')
  })

  test('does not modify the original params', () => {
    const params = new URLSearchParams('page=2')
    setPageInUrlParams(params, 4)
    expect(params.toString()).toBe('page=2')
  })
})
