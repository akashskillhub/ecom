import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { z } from 'zod'
import {
  useGetProfileQuery,
  useResendEmailChangeMutation,
  useUpdateProfileMutation,
  useVerifyEmailChangeMutation,
} from '../../redux/services/customer.service'
import { getApiErrorMessage } from '../../utils/api-error'
import { formatDate } from '../../utils/admin'

const GENDERS = ['Male', 'Female', 'Other']

const profileSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, 'Enter your full name')
    .max(120, 'Name is too long'),
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address')
    .max(254, 'Email is too long'),
  mobile: z
    .string()
    .trim()
    .min(1, 'Mobile number is required')
    .refine(
      (value) => /^\+?\d{7,15}$/.test(value.replace(/[\s()-]/g, '')),
      'Enter a valid mobile number',
    ),
  address: z
    .string()
    .trim()
    .min(5, 'Enter your address')
    .max(500, 'Address is too long'),
  city: z.string().trim().min(2, 'Enter your city').max(100),
  state: z.string().trim().min(2, 'Enter your state').max(100),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  gender: z.enum(GENDERS, { message: 'Select a gender' }),
})

const toFormValues = (profile) => ({
  fullName: profile?.name ?? '',
  email: profile?.email ?? '',
  mobile: profile?.mobile ?? '',
  address: profile?.address ?? '',
  city: profile?.city ?? '',
  state: profile?.state ?? '',
  pincode: profile?.pincode ?? '',
  gender: profile?.gender ?? '',
})

const toPayload = (values) => ({
  name: values.fullName.trim(),
  email: values.email.trim().toLowerCase(),
  mobile: values.mobile.trim().replace(/[\s()-]/g, ''),
  address: values.address.trim(),
  city: values.city.trim(),
  state: values.state.trim(),
  pincode: values.pincode.trim(),
  gender: values.gender,
})

const SERVER_FIELD_MAP = {
  name: 'fullName',
  fullName: 'fullName',
  email: 'email',
  mobile: 'mobile',
  address: 'address',
  city: 'city',
  state: 'state',
  pincode: 'pincode',
  gender: 'gender',
}

function FieldError({ error }) {
  if (!error) {
    return null
  }

  return <div className="invalid-feedback">{error.message}</div>
}

function CustomerProfile() {
  const {
    data,
    isLoading,
    isError,
    error: profileError,
    refetch,
  } = useGetProfileQuery()
  const [updateProfile, { isLoading: isSaving }] = useUpdateProfileMutation()
  const [resendEmailChange, { isLoading: isResending }] =
    useResendEmailChangeMutation()
  const [verifyEmailChange, { isLoading: isVerifying }] =
    useVerifyEmailChangeMutation()

  const profile = data?.result
  const [emailChange, setEmailChange] = useState(null)
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(profileSchema),
    defaultValues: toFormValues(null),
    mode: 'onTouched',
  })

  useEffect(() => {
    if (profile) {
      reset(toFormValues(profile))
    }
  }, [profile, reset])

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setCooldown((current) => Math.max(current - 1, 0))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [cooldown])

  const applyCooldown = (value) => {
    const seconds = Number(value)

    if (Number.isFinite(seconds) && seconds > 0) {
      setCooldown(Math.ceil(seconds))
    }
  }

  const applyServerFieldErrors = (error) => {
    const fieldErrors = error?.data?.errors

    if (!fieldErrors || typeof fieldErrors !== 'object') {
      return false
    }

    let applied = false

    Object.entries(fieldErrors).forEach(([field, message]) => {
      const formField = SERVER_FIELD_MAP[field]

      if (formField && typeof message === 'string') {
        setError(formField, { type: 'server', message })
        applied = true
      }
    })

    return applied
  }

  const onSubmit = async (values) => {
    setFormError('')

    try {
      const response = await updateProfile(toPayload(values)).unwrap()
      const result = response?.result

      if (result?.requiresEmailVerification && result.emailChange) {
        setEmailChange({
          email: result.emailChange.email,
          expiresInSeconds: result.emailChange.expiresInSeconds,
        })
        setOtp('')
        setOtpError('')
        applyCooldown(result.emailChange.cooldownSeconds ?? 60)
        toast.info(response.message)
        return
      }

      setEmailChange(null)
      setOtp('')
      setOtpError('')
      reset(toFormValues(result?.customer))
      toast.success(response?.message ?? 'Profile updated successfully.')
    } catch (error) {
      applyServerFieldErrors(error)
      const message = getApiErrorMessage(
        error,
        'Unable to update your profile. Please try again.',
      )

      applyCooldown(error?.data?.retryAfter)
      setFormError(message)
    }
  }

  const onVerifyEmail = async (event) => {
    event.preventDefault()

    if (!emailChange?.email) {
      return
    }

    const code = otp.replace(/\D/g, '')

    if (!/^\d{4,6}$/.test(code)) {
      setOtpError('Enter the 4–6 digit code from your email')
      return
    }

    setOtpError('')
    setFormError('')

    try {
      const response = await verifyEmailChange({
        email: emailChange.email,
        otp: code,
      }).unwrap()

      setEmailChange(null)
      setOtp('')
      reset(toFormValues(response?.result?.customer))
      toast.success(response?.message ?? 'Email address updated.')
    } catch (error) {
      const attemptsRemaining = error?.data?.attemptsRemaining

      setOtpError(
        attemptsRemaining > 0
          ? `${getApiErrorMessage(
              error,
              'Unable to verify the code.',
            )} ${attemptsRemaining} attempt${
              attemptsRemaining === 1 ? '' : 's'
            } remaining.`
          : getApiErrorMessage(error, 'Unable to verify the code.'),
      )
    }
  }

  const onResendEmailChange = async () => {
    if (cooldown > 0) {
      return
    }

    setOtpError('')

    try {
      const response = await resendEmailChange().unwrap()

      applyCooldown(response?.result?.cooldownSeconds ?? 60)
      toast.success(response?.message ?? 'A new verification code was sent.')
    } catch (error) {
      applyCooldown(error?.data?.retryAfter)
      setOtpError(
        getApiErrorMessage(
          error,
          'Unable to resend the verification code.',
        ),
      )
    }
  }

  const pendingEmail = profile?.pendingEmail
  const isBusy = isSaving || isSubmitting

  if (isLoading) {
    return (
      <main className="flex-grow-1">
        <div className="container py-4 py-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body placeholder-glow py-5">
              <span className="placeholder col-4 d-block fs-3 mb-4"></span>
              <span className="placeholder col-8 d-block mb-3"></span>
              <span className="placeholder col-7 d-block mb-3"></span>
              <span className="placeholder col-5 d-block"></span>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (isError) {
    return (
      <main className="flex-grow-1">
        <div className="container py-4 py-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h1 className="h4 fw-bold mb-2">Unable to load your profile</h1>
              <p className="text-muted mb-3">
                {getApiErrorMessage(
                  profileError,
                  'Please check your connection and try again.',
                )}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => refetch()}
              >
                Try again
              </button>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow-1">
      <div className="container py-4 py-lg-5">
        <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-3 mb-4">
          <div>
            <p className="text-uppercase text-muted small fw-semibold mb-2">
              My account
            </p>
            <h1 className="h3 fw-bold mb-1">Profile</h1>
            <p className="text-muted mb-0">
              Keep your contact and shipping details up to date.
            </p>
          </div>
          <Link to="/account" className="btn btn-outline-secondary btn-sm">
            Back to dashboard
          </Link>
        </div>

        <div className="row g-4">
          <div className="col-lg-8">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4 p-md-5">
                {formError && (
                  <div className="alert alert-danger" role="alert">
                    {formError}
                  </div>
                )}

                {emailChange ? (
                  <form onSubmit={onVerifyEmail} noValidate>
                    <h2 className="h5 fw-semibold mb-1">
                      Verify your new email
                    </h2>
                    <p className="text-muted mb-4">
                      Enter the code sent to{' '}
                      <strong className="text-break">{emailChange.email}</strong>.
                      Your current email stays active until verification.
                    </p>

                    <div className="mb-3">
                      <label htmlFor="email-change-otp" className="form-label">
                        Verification code
                      </label>
                      <input
                        id="email-change-otp"
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        autoFocus
                        maxLength="6"
                        placeholder="000000"
                        value={otp}
                        onChange={(event) => {
                          setOtp(event.target.value)
                          setOtpError('')
                        }}
                        className={clsx(
                          'form-control form-control-lg text-center store-otp-input',
                          { 'is-invalid': otpError },
                        )}
                      />
                      {otpError && (
                        <div className="invalid-feedback">{otpError}</div>
                      )}
                      <div className="form-text text-center">
                        The code expires in 5 minutes and can be used once.
                      </div>
                    </div>

                    <div className="d-flex flex-column flex-sm-row gap-2">
                      <button
                        type="submit"
                        className="btn btn-primary flex-grow-1"
                        disabled={isVerifying}
                      >
                        {isVerifying && (
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            aria-hidden="true"
                          ></span>
                        )}
                        {isVerifying ? 'Verifying…' : 'Verify email address'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary"
                        onClick={onResendEmailChange}
                        disabled={isResending || cooldown > 0}
                      >
                        {isResending
                          ? 'Sending…'
                          : cooldown > 0
                            ? `Resend in ${cooldown}s`
                            : 'Resend code'}
                      </button>
                    </div>

                    <button
                      type="button"
                      className="btn btn-link btn-sm px-0 mt-3"
                      onClick={() => {
                        setEmailChange(null)
                        setOtp('')
                        setOtpError('')
                        reset(toFormValues(profile))
                      }}
                    >
                      Cancel and keep my current email
                    </button>
                  </form>
                ) : (
                  <form onSubmit={handleSubmit(onSubmit)} noValidate>
                    <h2 className="h5 fw-semibold mb-1">
                      Contact information
                    </h2>
                    <p className="text-muted small mb-4">
                      Orders use these details for delivery. Changing your
                      email requires verification.
                    </p>

                    {pendingEmail && (
                      <div
                        className="alert alert-warning d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2"
                        role="status"
                      >
                        <span>
                          Verification is pending for{' '}
                          <strong className="text-break">{pendingEmail}</strong>.
                          Your current email is still active.
                        </span>
                        <button
                          type="button"
                          className="btn btn-sm btn-outline-dark"
                          onClick={() => {
                            setEmailChange({ email: pendingEmail })
                            setOtp('')
                            setOtpError('')
                            setCooldown(0)
                          }}
                        >
                          Enter code
                        </button>
                      </div>
                    )}

                    <div className="row g-3">
                      <div className="col-md-6">
                        <label htmlFor="profile-name" className="form-label">
                          Full name
                        </label>
                        <input
                          id="profile-name"
                          type="text"
                          autoComplete="name"
                          className={clsx('form-control', {
                            'is-invalid': errors.fullName,
                          })}
                          {...register('fullName')}
                        />
                        <FieldError error={errors.fullName} />
                      </div>

                      <div className="col-md-6">
                        <label htmlFor="profile-email" className="form-label">
                          Email address
                        </label>
                        <input
                          id="profile-email"
                          type="email"
                          autoComplete="email"
                          className={clsx('form-control', {
                            'is-invalid': errors.email,
                          })}
                          {...register('email')}
                        />
                        <FieldError error={errors.email} />
                      </div>

                      <div className="col-md-6">
                        <label htmlFor="profile-mobile" className="form-label">
                          Mobile number
                        </label>
                        <input
                          id="profile-mobile"
                          type="tel"
                          autoComplete="tel"
                          inputMode="tel"
                          placeholder="9876543210"
                          className={clsx('form-control', {
                            'is-invalid': errors.mobile,
                          })}
                          {...register('mobile')}
                        />
                        <FieldError error={errors.mobile} />
                      </div>

                      <div className="col-md-6">
                        <label htmlFor="profile-gender" className="form-label">
                          Gender
                        </label>
                        <select
                          id="profile-gender"
                          className={clsx('form-select', {
                            'is-invalid': errors.gender,
                          })}
                          {...register('gender')}
                        >
                          <option value="">Select gender</option>
                          {GENDERS.map((gender) => (
                            <option key={gender} value={gender}>
                              {gender}
                            </option>
                          ))}
                        </select>
                        <FieldError error={errors.gender} />
                      </div>

                      <div className="col-12">
                        <label htmlFor="profile-address" className="form-label">
                          Address
                        </label>
                        <textarea
                          id="profile-address"
                          rows="3"
                          autoComplete="street-address"
                          className={clsx('form-control', {
                            'is-invalid': errors.address,
                          })}
                          {...register('address')}
                        ></textarea>
                        <FieldError error={errors.address} />
                      </div>

                      <div className="col-md-5">
                        <label htmlFor="profile-city" className="form-label">
                          City
                        </label>
                        <input
                          id="profile-city"
                          type="text"
                          autoComplete="address-level2"
                          className={clsx('form-control', {
                            'is-invalid': errors.city,
                          })}
                          {...register('city')}
                        />
                        <FieldError error={errors.city} />
                      </div>

                      <div className="col-md-5">
                        <label htmlFor="profile-state" className="form-label">
                          State
                        </label>
                        <input
                          id="profile-state"
                          type="text"
                          autoComplete="address-level1"
                          className={clsx('form-control', {
                            'is-invalid': errors.state,
                          })}
                          {...register('state')}
                        />
                        <FieldError error={errors.state} />
                      </div>

                      <div className="col-md-2">
                        <label htmlFor="profile-pincode" className="form-label">
                          Pincode
                        </label>
                        <input
                          id="profile-pincode"
                          type="text"
                          autoComplete="postal-code"
                          inputMode="numeric"
                          maxLength="6"
                          className={clsx('form-control', {
                            'is-invalid': errors.pincode,
                          })}
                          {...register('pincode')}
                        />
                        <FieldError error={errors.pincode} />
                      </div>
                    </div>

                    <div className="d-flex flex-column flex-sm-row gap-2 mt-4">
                      <button
                        type="submit"
                        className="btn btn-primary"
                        disabled={isBusy}
                      >
                        {isBusy && (
                          <span
                            className="spinner-border spinner-border-sm me-2"
                            aria-hidden="true"
                          ></span>
                        )}
                        {isBusy ? 'Saving…' : 'Save changes'}
                      </button>
                      <Link
                        to="/account"
                        className="btn btn-outline-secondary"
                      >
                        Cancel
                      </Link>
                    </div>
                  </form>
                )}
              </div>
            </div>
          </div>

          <div className="col-lg-4">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="h6 fw-semibold mb-3">Account summary</h2>
                <dl className="row small mb-0">
                  <dt className="col-5 text-muted">Current email</dt>
                  <dd className="col-7 text-break">{profile?.email ?? '—'}</dd>
                  <dt className="col-5 text-muted">Current mobile</dt>
                  <dd className="col-7">{profile?.mobile ?? '—'}</dd>
                  <dt className="col-5 text-muted">Member since</dt>
                  <dd className="col-7">{formatDate(profile?.createdAt)}</dd>
                  <dt className="col-5 text-muted">Status</dt>
                  <dd className="col-7 text-capitalize">
                    {profile?.status ?? 'active'}
                  </dd>
                </dl>
              </div>
            </div>

            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h2 className="h6 fw-semibold mb-2">Email changes</h2>
                <p className="small text-muted mb-3">
                  A verification code is sent to the new address. Your sign-in
                  email only changes after that code is verified, and other
                  active sessions are signed out.
                </p>
                <p className="small text-muted mb-0">
                  Never share verification codes with anyone.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default CustomerProfile
