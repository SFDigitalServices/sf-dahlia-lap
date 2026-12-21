import { interceptInviteToApplyFlag } from '../../../cypress/support/utils'

describe('interceptInviteToApplyFlag', () => {
  const as = jest.fn()

  beforeEach(() => {
    global.Cypress = { env: jest.fn() }
    global.cy = { intercept: jest.fn(() => ({ as })) }
  })

  afterEach(() => {
    delete global.Cypress
    delete global.cy
  })

  it.each([
    ['https://features.example.com/api/', 'https://features.example.com/api/frontend**'],
    ['https://features.example.com/api', 'https://features.example.com/frontend**']
  ])('intercepts the frontend URL resolved from %s', (baseUrl, expectedUrl) => {
    Cypress.env.mockReturnValue(baseUrl)

    interceptInviteToApplyFlag('listing-id')

    expect(Cypress.env).toHaveBeenCalledWith('UNLEASH_URL')
    expect(cy.intercept).toHaveBeenCalledWith(
      'GET',
      expectedUrl,
      expect.objectContaining({
        body: {
          toggles: [
            {
              name: 'partners.inviteToApply',
              enabled: true,
              variant: { name: 'enabled_listing', payload: { value: 'listing-id' } }
            }
          ]
        }
      })
    )
    expect(as).toHaveBeenCalledWith('inviteToApplyFeatureFlag')
  })

  it('reports a missing UNLEASH_URL', () => {
    expect(() => interceptInviteToApplyFlag('listing-id')).toThrow('UNLEASH_URL must be set')
    expect(cy.intercept).not.toHaveBeenCalled()
  })
})
