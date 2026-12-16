import React, { forwardRef, useEffect, useImperativeHandle } from 'react'

import classNames from 'classnames'
import arrayMutators from 'final-form-arrays'
import { map } from 'lodash'
import moment from 'moment'

import apiService from 'apiService'
import Alerts from 'components/Alerts'
import FormGrid from 'components/molecules/FormGrid'
import InfoAlert from 'components/molecules/InfoAlert'
import FormModal from 'components/organisms/FormModal'
import { useStateObject } from 'utils/customHooks'
import { InputField, HelpText } from 'utils/form/final_form/Field'
import { MultiDateField } from 'utils/form/final_form/MultiDateField'
import validate from 'utils/form/validations'
import { INVITE_EMAILS_CONTEXT } from 'utils/inviteEmail'

import InviteToApplyUploadUrlTable, { UPLOAD_URL_INPUT_PREFIX } from './InviteToApplyUploadUrlTable'
import { buildRowData } from './LeaseUpApplicationsTableContainer'

const InfoCircleIcon = () => (
  <svg width='20' height='20' viewBox='0 0 20 20' fill='none' aria-hidden='true'>
    <path
      d='M9.59961 0C14.9015 0 19.1992 4.29768 19.1992 9.59961C19.1992 14.9015 14.9015 19.1992 9.59961 19.1992C4.29768 19.1992 0 14.9015 0 9.59961C2.09392e-07 4.29768 4.29768 2.09398e-07 9.59961 0ZM8.39941 8.39941C7.90245 8.39952 7.5 8.80281 7.5 9.2998C7.50011 9.79671 7.90251 10.1991 8.39941 10.1992H8.7041C8.89576 10.1995 9.0376 10.3773 8.99609 10.5645L8.44531 13.0439C8.1539 14.3553 9.15186 15.5993 10.4951 15.5996H10.7998C11.2968 15.5995 11.6992 15.1962 11.6992 14.6992C11.699 14.2024 11.2966 13.7999 10.7998 13.7998H10.4951C10.3034 13.7995 10.1615 13.6218 10.2031 13.4346L10.7539 10.9551C11.0452 9.64379 10.0473 8.39968 8.7041 8.39941H8.39941ZM9.59961 3.59961C8.93687 3.59961 8.39941 4.13706 8.39941 4.7998C8.39952 5.46246 8.93693 6 9.59961 6C10.2623 6 10.7997 5.46246 10.7998 4.7998C10.7998 4.13706 10.2624 3.59961 9.59961 3.59961Z'
      fill='#0067BE'
    />
  </svg>
)

const PaperPlaneTopIcon = () => (
  <svg width='20' height='20' viewBox='0 0 20 20' fill='none' aria-hidden='true'>
    <path
      d='M5.00044 10.0052L2.72461 2.60938C8.16867 4.19271 13.3024 6.69392 17.9046 10.0052C13.3027 13.3164 8.16921 15.8176 2.72544 17.401L5.00044 10.0052ZM5.00044 10.0052H11.2504'
      fill='none'
      stroke='currentColor'
      strokeWidth='1.5'
      strokeLinecap='round'
      strokeLinejoin='round'
    />
  </svg>
)

const InviteModalHeader = ({ title, subtitle, className }) => (
  <header className={classNames('modal--invite_header', className)}>
    <h1 className='modal-title no-margin'>{title}</h1>
    <p>{subtitle}</p>
  </header>
)

export const InviteToApplyModals = forwardRef((props, ref) => {
  const INVITE_APPLY_UPLOAD_KEY = 'invite-to-apply-file-upload-url'
  const INVITE_APPLY_PER_APP_UPLOAD_KEY = 'invite-to-apply-per-app-upload-url'
  const INVITE_APPLY_DEADLINE_KEY = 'invite-to-apply-deadline'
  const INVITE_APPLY_EXAMPLE_EMAIL = 'invite-to-apply-example-email'

  const [inviteModalState, setInviteModalState] = useStateObject({
    // modal hide/show states
    uploadUrl: false,
    urlPerApp: false,
    setDeadline: false,
    review: false,
    example: false,
    current: ''
  })

  const [inviteContext, setInviteContext] = useStateObject(INVITE_EMAILS_CONTEXT.i2a)

  const [exampleSuccessAlertState, setExampleSuccessAlertState] = useStateObject({
    show: false,
    email: ''
  })

  const [inviteModalValues, setInviteModalValues] = useStateObject({
    [INVITE_APPLY_UPLOAD_KEY]: '',
    [INVITE_APPLY_DEADLINE_KEY]: {
      month: '',
      day: '',
      year: ''
    },
    [INVITE_APPLY_PER_APP_UPLOAD_KEY]: {}
  })

  const handleSetUpInvitationApply = (inviteType) => {
    const context = INVITE_EMAILS_CONTEXT[inviteType]
    setInviteContext(context)
    setExampleSuccessAlertState({ show: false, email: '' })
    if (!(context && context.url && context.url.urlPerApp) && typeof window !== 'undefined') {
      window.localStorage.removeItem('urlPerAppMode')
    }
    const defaultUploadUrls = getDefaultUploadUrls()
    setInviteModalValues({ [INVITE_APPLY_PER_APP_UPLOAD_KEY]: defaultUploadUrls })
    showNextModal(
      {
        ...inviteModalValues,
        [INVITE_APPLY_PER_APP_UPLOAD_KEY]: defaultUploadUrls
      },
      inviteModalState
    )
  }
  // expose handleSetupInvitationApply to parent
  useImperativeHandle(ref, () => ({
    setUpInvitationToApply: handleSetUpInvitationApply
  }))

  const handleCloseInviteModal = () => {
    const stateObj = {}
    for (const key of Object.keys(inviteModalState)) {
      stateObj[key] = false
    }
    setInviteModalState(stateObj)
  }

  const closeExampleModal = () => {
    showInviteModal('review')
    setExampleSuccessAlertState({ show: false, email: '' })
  }

  const showInviteModal = (key, callback) => {
    handleCloseInviteModal()
    const stateObj = {}
    stateObj[key] = true
    stateObj.current = key
    setInviteModalState(stateObj, callback)
  }

  const isUrlPerAppMode = () => {
    return localStorage.getItem('urlPerAppMode') === 'true'
  }

  const trimDictionaryStringValues = (dict) => {
    return Object.fromEntries(
      Object.entries(dict).map(([key, value]) => [
        key,
        typeof value === 'string' ? value.trim() : value
      ])
    )
  }

  const uploadUrlModalSubmit = (submittedValues) => {
    const trimmedValues = trimDictionaryStringValues(submittedValues)
    setInviteModalValues(trimmedValues)
    showNextModal(
      {
        ...inviteModalValues,
        ...trimmedValues
      },
      inviteModalState
    )
  }

  const oneUploadPerAppSubmit = (submittedValues) => {
    const trimmedValues = trimDictionaryStringValues(submittedValues)
    // update state object
    setInviteModalValues({ [INVITE_APPLY_PER_APP_UPLOAD_KEY]: trimmedValues })

    // show the next modal
    showNextModal(
      {
        ...inviteModalValues,
        ...trimmedValues
      },
      inviteModalState
    )
  }

  const showNextModal = (latestModalValues, latestModalState) => {
    // determine which modals to show based on whether
    // certain variables have been set
    if (!latestModalValues[INVITE_APPLY_UPLOAD_KEY] && !isUrlPerAppMode()) {
      showInviteModal('uploadUrl')
    } else if (isUrlPerAppMode() && latestModalState.current !== 'urlPerApp') {
      showInviteModal('urlPerApp')
    } else if (Object.keys(validateDeadline(latestModalValues)).length !== 0) {
      showInviteModal('setDeadline')
    } else {
      showInviteModal('review')
    }
  }

  const setUrlPerApplcation = (isPerAppMode) => {
    localStorage.setItem('urlPerAppMode', isPerAppMode)
    if (isPerAppMode) {
      showInviteModal('urlPerApp')
    } else {
      showInviteModal('uploadUrl')
    }
  }

  const getSelectedApplicationIds = () => {
    return Object.entries(props.bulkCheckboxesState)
      .filter(([_, checked]) => checked)
      .map(([id, _]) => id)
  }

  const getSelectedApplicationData = () => {
    const selectedIds = getSelectedApplicationIds()
    const selectedData = props.applications.filter((app) =>
      selectedIds.includes(app.application_id)
    )
    return map(selectedData, buildRowData)
  }

  const selectedAppData = getSelectedApplicationData()

  const getDefaultUploadUrls = () => {
    // build 1 url per app defaults from initial salesforce application data
    const defaultUploadUrls = {}
    for (const app of selectedAppData) {
      const fieldInputKey = UPLOAD_URL_INPUT_PREFIX + app.application_id
      // give priority to any changed values stored in memory
      if (inviteModalValues[INVITE_APPLY_PER_APP_UPLOAD_KEY][fieldInputKey]) {
        defaultUploadUrls[fieldInputKey] =
          inviteModalValues[INVITE_APPLY_PER_APP_UPLOAD_KEY][fieldInputKey]
      } else if (app.upload_url) {
        // fall back to url from salesforce on initial page load
        defaultUploadUrls[fieldInputKey] = app.upload_url
      }
    }
    return defaultUploadUrls
  }

  const setdeadlineModalSubmit = (submittedValues) => {
    setInviteModalValues(submittedValues)
    showInviteModal('review')
  }

  const validateDeadline = (submittedValues) => {
    const errs = {}
    const dateInput = submittedValues[INVITE_APPLY_DEADLINE_KEY]
    const errMsg = 'Enter a date like: MM DD YYYY.  It must be after today.'
    if (dateInput) {
      const validation = validate.isFutureDate(errMsg)([
        dateInput.year,
        dateInput.month,
        dateInput.day
      ])
      if (validation) {
        errs[INVITE_APPLY_DEADLINE_KEY] = {
          all: validation,
          year: validation,
          month: validation,
          day: validation
        }
      }
    } else {
      errs[INVITE_APPLY_DEADLINE_KEY] = {
        all: errMsg,
        year: errMsg,
        month: errMsg,
        day: errMsg
      }
    }

    return errs
  }

  const validateUniqueUrls = (submittedValues) => {
    const errs = {}
    const dupes = new Set()
    const uniques = new Set()
    const values = Object.values(submittedValues)

    values.forEach((val) => {
      if (uniques.has(val)) {
        dupes.add(val)
      } else {
        uniques.add(val)
      }
    })

    if (dupes.size > 0) {
      for (const key in submittedValues) {
        if (dupes.has(submittedValues[key])) {
          errs[key] =
            'Duplicate URL found.  Make sure you have the correct link for this applicant.'
        }
      }
    }

    return errs
  }

  const checkedAppsWithoutEmail = () => {
    const selectedIds = getSelectedApplicationIds()
    return props.applications.filter(
      (app) => !app.email && selectedIds.includes(app.application_id)
    ).length
  }

  useEffect(() => {
    // uncheck any selected checkboxes when loading is finished to reset the page state after sending invites
    if (props.pageState.loading === false) {
      props.onClearSelectedApplications()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [props.pageState.loading])

  const getDeadlineData = () => {
    const deadline = inviteModalValues[INVITE_APPLY_DEADLINE_KEY]
    const deadlineStr = `${deadline.year}-${deadline.month}-${deadline.day}`
    const dateObj = moment(deadlineStr, 'YYYY-MM-DD').endOf('day')

    return { deadline, deadlineStr, dateObj }
  }

  const getInviteSavePayloads = (appIds) => {
    if (isUrlPerAppMode()) {
      return Object.entries(inviteModalValues[INVITE_APPLY_PER_APP_UPLOAD_KEY]).map(
        ([inputKey, url]) => ({
          appId: inputKey.replace(UPLOAD_URL_INPUT_PREFIX, ''),
          url
        })
      )
    }

    const sharedUrl = inviteModalValues[INVITE_APPLY_UPLOAD_KEY]
    return appIds.map((appId) => ({ appId, url: sharedUrl }))
  }

  const setSendingState = (exampleEmail) => {
    if (!exampleEmail) {
      handleCloseInviteModal()
      props.setPageState({ loading: true })
    }
  }

  const handleSendSuccess = (exampleEmail) => {
    if (exampleEmail) {
      setExampleSuccessAlertState({
        show: true,
        email: exampleEmail
      })
      return
    }

    props.setPageState({
      loading: false,
      showPageInfo: true
    })
  }

  const sendInvite = async (submittedValues) => {
    const appIds = getSelectedApplicationIds()
    const exampleEmail = submittedValues[INVITE_APPLY_EXAMPLE_EMAIL]
    const { dateObj, deadlineStr } = getDeadlineData()
    const savePayloads = getInviteSavePayloads(appIds)

    setSendingState(exampleEmail)

    try {
      for (let i = 0; i < savePayloads.length; i++) {
        const { appId, url } = savePayloads[i]
        await inviteContext.save({
          appId,
          url,
          dateObj,
          listing: props.listing
        })
      }

      await apiService.sendInvite(props.listing, appIds, deadlineStr, exampleEmail || null)
      handleSendSuccess(exampleEmail)
    } catch (error) {
      console.log(error)
      props.setPageState({ loading: false })
      Alerts.error()
    }
  }

  const formatDeadline = () => {
    const deadline = inviteModalValues[INVITE_APPLY_DEADLINE_KEY]
    const dateObj = moment(
      `${deadline.year}-${deadline.month}-${deadline.day}`,
      'YYYY-MM-DD'
    ).endOf('day')
    return dateObj.format('MMMM D, YYYY') + ', 11:59 PM Pacific Time'
  }

  return (
    <>
      <FormModal
        isOpen={inviteModalState.uploadUrl}
        onSubmit={uploadUrlModalSubmit}
        handleClose={handleCloseInviteModal}
        primary='next'
        secondary='cancel'
        onSecondaryClick={handleCloseInviteModal}
        initialValues={inviteModalValues}
      >
        {() => (
          <div className={'modal--invite_content'}>
            <InviteModalHeader
              title={inviteContext?.url?.title || ''}
              subtitle={inviteContext?.url?.subtitle || ''}
            />
            <div className={'form-group'}>
              <FormGrid.Row>
                <FormGrid.Item width='100%'>
                  <InputField
                    label={inviteContext?.url?.label || ''}
                    labelId='doc-upload-url-label'
                    fieldName={INVITE_APPLY_UPLOAD_KEY}
                    id={INVITE_APPLY_UPLOAD_KEY}
                    cols='30'
                    rows='10'
                    ariaDescribedby='invite-to-apply-upload-url-label'
                    maxLength='255'
                    validation={validate.isValidUrl('Please enter a valid URL')}
                  />
                </FormGrid.Item>
              </FormGrid.Row>
              <FormGrid.Row>
                <FormGrid.Item width='100%'>
                  <HelpText
                    id='invite-to-apply-file-upload-url-help'
                    note={inviteContext?.url?.helpText || ''}
                  />
                </FormGrid.Item>
              </FormGrid.Row>
              {inviteContext?.url?.urlPerApp && (
                <p>
                  <a
                    href='#'
                    onClick={(evt) => {
                      setUrlPerApplcation(true)
                      evt.preventDefault()
                    }}
                  >
                    {inviteContext.url.urlPerApp}
                  </a>
                </p>
              )}
            </div>
          </div>
        )}
      </FormModal>
      <FormModal
        isOpen={inviteModalState.urlPerApp}
        onSubmit={oneUploadPerAppSubmit}
        handleClose={handleCloseInviteModal}
        primary='next'
        secondary='cancel'
        onSecondaryClick={handleCloseInviteModal}
        validateError={validateUniqueUrls}
        initialValues={inviteModalValues[INVITE_APPLY_PER_APP_UPLOAD_KEY]}
        styleType='large'
      >
        {(_values, _changeFieldValue, form) => (
          <div className={'modal--invite_content'}>
            <InviteModalHeader
              title='Add a document upload URL for each applicant'
              subtitle='Enter the unique link each applicant will use to upload their documents.'
            />
            <p>
              <a
                href='#'
                onClick={(evt) => {
                  setUrlPerApplcation(false)
                  evt.preventDefault()
                }}
              >
                Or, use a single URL for all applicants
              </a>
            </p>
            <InviteToApplyUploadUrlTable selectedData={selectedAppData} />
          </div>
        )}
      </FormModal>
      <FormModal
        isOpen={inviteModalState.setDeadline}
        onSubmit={setdeadlineModalSubmit}
        handleClose={handleCloseInviteModal}
        primary='save'
        secondary='cancel'
        onSecondaryClick={handleCloseInviteModal}
        mutators={{
          ...arrayMutators
        }}
        validateError={validateDeadline}
        initialValues={inviteModalValues}
      >
        {(_values, _changeFieldValue, form) => (
          <div className={'modal--invite_content'}>
            <InviteModalHeader
              title='Set document submission deadline'
              subtitle={<>Enter date that will show as the deadline for applicants to answer by.</>}
            />
            <p>
              If this is your first time contacting the applicant, you must give them{' '}
              <span className='semi-bold'>at least 5 business days.</span>
            </p>
            <div className={'form-group'}>
              <FormGrid.Row>
                <FormGrid.Item width='100%'>
                  <MultiDateField
                    form={form}
                    formName={INVITE_APPLY_DEADLINE_KEY}
                    fieldName={INVITE_APPLY_DEADLINE_KEY}
                    id={INVITE_APPLY_DEADLINE_KEY}
                    label='Document submission deadline'
                  />
                </FormGrid.Item>
              </FormGrid.Row>
              <FormGrid.Row>
                <FormGrid.Item width='100%'>
                  <HelpText
                    id='invite-to-apply-deadline-help'
                    note='Example: July 27, 2025 is 07 27 2025'
                  />
                </FormGrid.Item>
              </FormGrid.Row>
            </div>
          </div>
        )}
      </FormModal>
      <FormModal
        isOpen={inviteModalState.review}
        primary={
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.75rem' }}>
            <PaperPlaneTopIcon />
            send now
          </span>
        }
        secondary='cancel'
        onSubmit={sendInvite}
        handleClose={handleCloseInviteModal}
        onSecondaryClick={handleCloseInviteModal}
      >
        {(_values, _changeFieldValue, _form) => (
          <div className={'modal--invite_content'}>
            <InviteModalHeader
              className='modal--invite_header--bordered'
              title='Review and send'
              subtitle={
                <>
                  When you’re ready, send an email to the applicants you selected. If you
                  want,&nbsp;
                  <a className='lined' onClick={() => showInviteModal('example')}>
                    send yourself an example email
                  </a>{' '}
                  to preview what applicants will see.
                </>
              }
            />
            <div className={'form-group'}>
              <p>
                <label className='form-label'>You are sending</label>
                Invitation to Apply
              </p>
              <p>
                <label className='form-label'>
                  {inviteContext?.review?.url_label || ''}&nbsp;
                  <a
                    className='lined t-alt-sans:'
                    onClick={() => {
                      isUrlPerAppMode()
                        ? showInviteModal('urlPerApp')
                        : showInviteModal('uploadUrl')
                    }}
                    style={{
                      fontFamily: '"Lato"',
                      paddingLeft: '8px'
                    }}
                  >
                    Edit
                  </a>
                </label>
                {isUrlPerAppMode() ? 'Multiple URLs' : inviteModalValues[INVITE_APPLY_UPLOAD_KEY]}
              </p>
              <p>
                <label className='form-label'>
                  Deadline&nbsp;
                  <a
                    className='lined'
                    data-testid='edit-deadline-link'
                    onClick={() => {
                      showInviteModal('setDeadline')
                    }}
                    style={{
                      fontFamily: '"Lato"',
                      paddingLeft: '8px'
                    }}
                  >
                    Edit
                  </a>
                </label>
                {formatDeadline()}
              </p>
              <p>
                <label className='form-label'>Send to</label>
                {getSelectedApplicationIds().length} applicants and alternate contacts, if provided
              </p>
              {/* {checkedAppsWithoutEmail() > 0 && ( */}
              <InfoAlert
                message={
                  <span>
                    <strong className='semi-bold'>
                      {checkedAppsWithoutEmail() === 1
                        ? `1 applicant you selected does not have an email address. `
                        : `${checkedAppsWithoutEmail()} applicants you selected do not have an email address. `}
                    </strong>
                    After sending, we will show who you still need to contact on the applicant list.
                  </span>
                }
                icon={<InfoCircleIcon />}
                closeType='none'
                classes={['primary-alert', 'i2a-review']}
              />
              {/* )} */}
            </div>
          </div>
        )}
      </FormModal>
      <FormModal
        isOpen={inviteModalState.example}
        onSubmit={exampleSuccessAlertState.show ? closeExampleModal : sendInvite}
        handleClose={closeExampleModal}
        primary={exampleSuccessAlertState.show ? 'done' : 'send example email'}
      >
        {() => (
          <div className={'form-group'}>
            {exampleSuccessAlertState.show && (
              <InfoAlert
                icon='i-check'
                message={'Example email sent to ' + exampleSuccessAlertState.email}
                show={exampleSuccessAlertState.show}
                onCloseClick={() => setExampleSuccessAlertState({ show: false })}
                classes={['success-alert']}
              />
            )}
            <div className={'modal--invite_content'}>
              <InviteModalHeader
                title='See an example email'
                subtitle='Send yourself an example email to see what recipients will see when they get your
              email.'
              />
              <FormGrid.Row>
                <FormGrid.Item width='100%'>
                  <InputField
                    label={'Email address'}
                    labelId='example-email-label'
                    fieldName={INVITE_APPLY_EXAMPLE_EMAIL}
                    id={INVITE_APPLY_EXAMPLE_EMAIL}
                    cols='30'
                    rows='10'
                    ariaDescribedby='invite-to-apply-example-label'
                    maxLength='255'
                    validation={validate.isValidEmailStrict(
                      'Enter email address like: example@web.com'
                    )}
                  />
                </FormGrid.Item>
              </FormGrid.Row>
              <FormGrid.Row>
                <FormGrid.Item width='100%'>
                  <HelpText
                    id='invite-to-apply-file-example-help'
                    note='Enter your own email address, or send it to a colleague'
                  />
                </FormGrid.Item>
              </FormGrid.Row>
            </div>
          </div>
        )}
      </FormModal>
    </>
  )
})
