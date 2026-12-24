import React from 'react'

import { setPageInUrlParams } from 'components/lease_ups/utils/pageUrlParams'
import appPaths from 'utils/appPaths'

// Link back to the applications table page the user came from. The link doesn't restore filters,
// and a filtered page number is meaningless without them, so go to the first page in that case.
const getListingLink = (listingId, { page = 0, appliedFilters = {} } = {}) => {
  const linkPage = Object.keys(appliedFilters).length > 0 ? 0 : page
  const query = setPageInUrlParams(new URLSearchParams(), linkPage).toString()

  return `${appPaths.toListingLeaseUps(listingId)}${query && `?${query}`}`
}

export const getPageHeaderData = (application, listing, applicationsListData) => {
  const rootBreadcrumb = {
    title: 'Lease Ups',
    link: appPaths.toLeaseUps(),
    renderAsRouterLink: true
  }

  const emptyBreadCrumb = {
    title: '',
    link: '#'
  }

  const applicationNumber = application?.number
  const applicantName = application?.applicantFullName

  const title =
    !!applicantName && !!applicationNumber ? (
      `${applicationNumber}: ${applicantName}`
    ) : (
      <span>&nbsp;</span>
    )

  return {
    title,
    breadcrumbs: [
      rootBreadcrumb,
      listing?.name
        ? {
            title: listing?.name ?? '',
            link: getListingLink(listing.id, applicationsListData),
            renderAsRouterLink: true
          }
        : emptyBreadCrumb,
      application?.number ? { title: application?.number ?? '', link: '#' } : emptyBreadCrumb
    ]
  }
}
