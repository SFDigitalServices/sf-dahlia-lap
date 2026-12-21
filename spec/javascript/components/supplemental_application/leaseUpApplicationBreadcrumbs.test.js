import { getPageHeaderData } from 'components/supplemental_application/leaseUpApplicationBreadcrumbs'

describe('getPageHeaderData', () => {
  const getListingLink = (applicationsListData) =>
    getPageHeaderData({}, { id: 'listingId', name: 'Listing' }, applicationsListData).breadcrumbs[1]
      .link

  test('links to the first page of the listing by default', () => {
    expect(getListingLink()).toBe('/lease-ups/listings/listingId')
    expect(getListingLink({ page: 0, appliedFilters: {} })).toBe('/lease-ups/listings/listingId')
  })

  test('links to the page the user came from', () => {
    expect(getListingLink({ page: 2, appliedFilters: {} })).toBe(
      '/lease-ups/listings/listingId?page=3'
    )
  })

  test('links to the first page if the user came from a filtered page', () => {
    expect(getListingLink({ page: 2, appliedFilters: { status: ['Approved'] } })).toBe(
      '/lease-ups/listings/listingId'
    )
  })
})
