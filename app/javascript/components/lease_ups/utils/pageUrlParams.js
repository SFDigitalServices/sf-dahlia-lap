// The applications table page is stored in the url (1-indexed, e.g. ?page=15)
// so that refreshing the browser keeps the user on the same page.
const PAGE_URL_PARAM = 'page'

/**
 * @param {URLSearchParams} searchParams
 * @returns {number} the 0-indexed page from the url, or 0 (the first page) if not present/invalid
 */
export const getPageFromUrlParams = (searchParams) => {
  const value = searchParams.get(PAGE_URL_PARAM)
  if (!value || !/^\d+$/.test(value)) return 0

  return Math.max(parseInt(value, 10) - 1, 0)
}

/**
 * @param {URLSearchParams} searchParams
 * @param {number} page the 0-indexed page. The first page is represented by omitting the param.
 * @returns {URLSearchParams} a copy of searchParams with the page set
 */
export const setPageInUrlParams = (searchParams, page) => {
  const newParams = new URLSearchParams(searchParams)
  if (page > 0) {
    newParams.set(PAGE_URL_PARAM, page + 1)
  } else {
    newParams.delete(PAGE_URL_PARAM)
  }
  return newParams
}
