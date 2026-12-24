import React from 'react'

import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { BrowserRouter } from 'react-router-dom'

import Provider from 'context/Provider'
import LeaseUpRoutes from 'routes/LeaseUpRoutes'

const mockFetchApplications = jest.fn()

jest.mock('@unleash/proxy-client-react')

jest.mock('utils/hooks/useFeatureFlag', () => ({
  useFeatureFlag: () => ({ flagsReady: true, unleashFlag: false, variant: null })
}))

jest.mock('apiService', () => ({
  getLeaseUpListing: async (id) => ({ id, name: 'Listing', listing_lottery_preferences: [] }),
  // Each server page has 200 applications, which is 10 pages in the table.
  fetchLeaseUpApplicationsPagination: async (_, serverPage, { filters }) => {
    mockFetchApplications(serverPage, filters)
    // Respond after a delay so that the url update always lands before the response does.
    await new Promise((resolve) => setTimeout(resolve, 20))
    return {
      pages: 5,
      records: Array.from({ length: 200 }, (_, i) => {
        const id = `APP-${serverPage * 200 + i + 1}`
        return { id, application_id: id, application: { id, name: id, applicant: {} } }
      })
    }
  },
  // Never resolve, the application page's own content isn't under test.
  getShortFormApplication: () => new Promise(() => {}),
  getSupplementalApplication: () => new Promise(() => {}),
  getStatusHistory: () => new Promise(() => {}),
  getRentalAssistances: () => new Promise(() => {}),
  getLease: () => new Promise(() => {}),
  getUnits: () => new Promise(() => {}),
  getAMI: () => new Promise(() => {})
}))

const LISTING_PATH = '/lease-ups/listings/listingId'

// Use the same router as the app, because pagination depends on when it applies url updates.
const renderAt = async (query = '') => {
  window.history.pushState({}, '', `${LISTING_PATH}${query}`)
  await act(async () => {
    render(
      <Provider>
        <BrowserRouter>
          <LeaseUpRoutes />
        </BrowserRouter>
      </Provider>
    )
  })
}

const expectPage = async (page, query) => {
  await waitFor(() => {
    expect(screen.getAllByText(/^APP-\d+$/)[0]).toHaveTextContent(
      new RegExp(`^APP-${(page - 1) * 20 + 1}$`)
    )
  })
  expect(screen.getByRole('spinbutton')).toHaveValue(page)
  expect(window.location.search).toBe(query)
}

const click = async (text) => {
  await act(async () => {
    fireEvent.click(screen.getByText(text))
  })
}

const jumpToPage = async (page) => {
  const input = screen.getByRole('spinbutton')
  await act(async () => {
    fireEvent.change(input, { target: { value: String(page) } })
    fireEvent.blur(input)
  })
}

describe('LeaseUpApplicationsPage pagination', () => {
  afterEach(() => {
    jest.clearAllMocks()
    window.history.pushState({}, '', '/')
  })

  test('goes to the next page and back to the first page', async () => {
    await renderAt()
    await expectPage(1, '')

    await click('Next')
    await expectPage(2, '?page=2')

    await click('Previous')
    await expectPage(1, '')
  })

  test('shows the matching rows when jumping to a different server page', async () => {
    await renderAt()
    await expectPage(1, '')

    await jumpToPage(11)
    await expectPage(11, '?page=11')
    expect(mockFetchApplications.mock.calls.map(([serverPage]) => serverPage)).toEqual([0, 1])
  })

  test('keeps filters when changing pages', async () => {
    await renderAt('?status=Approved&page=11')
    await expectPage(11, '?status=Approved&page=11')

    await jumpToPage(1)
    await expectPage(1, '?status=Approved')
    expect(mockFetchApplications.mock.calls).toEqual([
      [1, { status: ['Approved'] }],
      [0, { status: ['Approved'] }]
    ])
  })

  test('returns to the first page when a search is submitted', async () => {
    await renderAt('?page=11')
    await expectPage(11, '?page=11')

    await click('Search')
    await expectPage(1, '')
  })

  test('returns to the same page from the application breadcrumb', async () => {
    await renderAt('?page=3')
    await expectPage(3, '?page=3')

    await click('APP-41')
    expect(window.location.pathname).toBe('/lease-ups/applications/APP-41')

    await click('Listing')
    expect(window.location.pathname).toBe(LISTING_PATH)
    await expectPage(3, '?page=3')
  })
})
