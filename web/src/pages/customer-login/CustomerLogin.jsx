import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import { z } from 'zod'
import {
  useResendOtpMutation,
  useSendOtpMutation,
  useVerifyOtpMutation,
} from '../../redux/services/customer.service'
import { getApiErrorMessage } from '../../utils/api-error'
import { useSelector } from 'react-redux'
import {
  selectCustomer,
  selectCustomerInitialized,
} from '../../redux/slices/customer.slice'

const emailSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, 'Email is required')
    .email('Enter a valid email address')
    .max(254, 'Email is too long'),
})

const getRedirectTarget = (searchParams) => {
  const redirect = searchParams.get('redirect')

  if (
    typeof redirect === 'string' &&
    redirect.startsWith('/account') &&
    !redirect.startsWith('//')
  ) {
    return redirect
  }

  return '/account'
}

const getFieldErrors = (error) => {
  const errors = error?.data?.errors

  return errors && typeof errors === 'object' ? errors : null
}

function CustomerLogin() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const customer = useSelector(selectCustomer)
  const initialized = useSelector(selectCustomerInitialized)
  const redirectTarget = getRedirectTarget(searchParams)

  const [sendOtp, { isLoading: isSending }] = useSendOtpMutation()
  const [resendOtp, { isLoading: isResending }] = useResendOtpMutation()
  const [verifyOtp, { isLoading: isVerifying }] = useVerifyOtpMutation()

  const [step, setStep] = useState('email')
  const [email, setEmail] = useState('')
  const [otp, setOtp] = useState('')
  const [otpError, setOtpError] = useState('')
  const [cooldown, setCooldown] = useState(0)
  const [formError, setFormError] = useState('')

  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: '' },
    mode: 'onTouched',
  })

  useEffect(() => {
    if (cooldown <= 0) {
      return undefined
    }

    const timer = window.setInterval(() => {
      setCooldown((current) => Math.max(current - 1, 0))
    }, 1000)

    return () => window.clearInterval(timer)
  }, [cooldown])

  if (initialized && customer) {
    return <Navigate to={redirectTarget} replace />
  }

  const applyCooldown = (value) => {
    const seconds = Number(value)

    if (Number.isFinite(seconds) && seconds > 0) {
      setCooldown(Math.ceil(seconds))
    }
  }

  const requestCode = async (payload, isResend = false) => {
    setFormError('')

    try {
      const response = isResend
        ? await resendOtp(payload).unwrap()
        : await sendOtp(payload).unwrap()

      applyCooldown(response?.result?.cooldownSeconds ?? 60)
      setStep('otp')
      setOtp('')
      setOtpError('')
      toast.success(
        isResend
          ? 'A new verification code has been sent.'
          : 'If this email is registered, a verification code has been sent.',
      )
    } catch (error) {
      const fieldErrors = getFieldErrors(error)

      if (fieldErrors?.email) {
        setError('email', { type: 'server', message: fieldErrors.email })
        return
      }

      applyCooldown(error?.data?.retryAfter)
      setFormError(
        getApiErrorMessage(
          error,
          'Unable to send a verification code. Please try again.',
        ),
      )
    }
  }

  const onEmailSubmit = async ({ email: value }) => {
    const normalized = value.trim()

    setEmail(normalized)
    await requestCode({ email: normalized })
  }

  const onResend = async () => {
    if (!email || cooldown > 0) {
      return
    }

    await requestCode({ email }, true)
  }

  const onVerify = async (event) => {
    event.preventDefault()

    const code = otp.replace(/\D/g, '')

    if (!/^\d{4,6}$/.test(code)) {
      setOtpError('Enter the 4–6 digit code from your email')
      return
    }

    setOtpError('')
    setFormError('')

    try {
      await verifyOtp({ email, otp: code }).unwrap()
      toast.success('Signed in successfully')
      navigate(redirectTarget, { replace: true })
    } catch (error) {
      const fieldErrors = getFieldErrors(error)
      const attemptsRemaining = error?.data?.attemptsRemaining

      if (fieldErrors?.otp) {
        setOtpError(fieldErrors.otp)
        return
      }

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

  return (
    <main className="flex-grow-1 d-flex align-items-center py-5">
      <div className="container">
        <div className="row justify-content-center g-4 align-items-center">
          <div className="col-lg-5 d-none d-lg-block">
            <span className="badge rounded-pill text-bg-light text-dark fw-semibold">
              Your account
            </span>
            <h1 className="display-6 fw-bold mt-3 mb-3">
              Sign in with your email.
            </h1>
            <p className="text-muted lead mb-4">
              No password to remember. We send a one-time code to your email,
              and you are in.
            </p>
            <ul className="list-unstyled d-grid gap-3 mb-0">
              <li className="d-flex gap-3">
                <span className="store-account-feature-icon">1</span>
                <span>
                  <strong className="d-block">Enter your email</strong>
                  <span className="text-muted small">
                    Use the email address from a previous order.
                  </span>
                </span>
              </li>
              <li className="d-flex gap-3">
                <span className="store-account-feature-icon">2</span>
                <span>
                  <strong className="d-block">Check your inbox</strong>
                  <span className="text-muted small">
                    The code expires in 5 minutes and works once.
                  </span>
                </span>
              </li>
              <li className="d-flex gap-3">
                <span className="store-account-feature-icon">3</span>
                <span>
                  <strong className="d-block">Manage your orders</strong>
                  <span className="text-muted small">
                    View order history, status and your profile details.
                  </span>
                </span>
              </li>
            </ul>
          </div>

          <div className="col-sm-10 col-md-7 col-lg-5 col-xl-4">
            <div className="card border-0 shadow-sm">
              <div className="card-body p-4 p-md-5">
                <div className="text-center mb-4">
                  <h2 className="h3 fw-bold mb-2">
                    {step === 'email' ? 'Customer sign in' : 'Enter your code'}
                  </h2>
                  <p className="text-muted mb-0">
                    {step === 'email'
                      ? 'We will email you a one-time verification code.'
                      : `We sent a code to ${email}.`}
                  </p>
                </div>

                {formError && (
                  <div className="alert alert-danger py-2" role="alert">
                    {formError}
                  </div>
                )}

                {step === 'email' ? (
                  <form onSubmit={handleSubmit(onEmailSubmit)} noValidate>
                    <div className="mb-4">
                      <label htmlFor="customer-email" className="form-label">
                        Email address
                      </label>
                      <input
                        id="customer-email"
                        type="email"
                        autoComplete="email"
                        autoFocus
                        placeholder="you@example.com"
                        className={clsx('form-control', {
                          'is-invalid': errors.email,
                        })}
                        {...register('email')}
                      />
                      {errors.email && (
                        <div className="invalid-feedback">
                          {errors.email.message}
                        </div>
                      )}
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary w-100"
                      disabled={isSending}
                    >
                      {isSending && (
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          aria-hidden="true"
                        ></span>
                      )}
                      {isSending ? 'Sending code…' : 'Send verification code'}
                    </button>
                  </form>
                ) : (
                  <form onSubmit={onVerify} noValidate>
                    <div className="mb-3">
                      <label htmlFor="customer-otp" className="form-label">
                        Verification code
                      </label>
                      <input
                        id="customer-otp"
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
                        aria-describedby="customer-otp-help"
                      />
                      {otpError && (
                        <div className="invalid-feedback">{otpError}</div>
                      )}
                      <div
                        id="customer-otp-help"
                        className="form-text text-center"
                      >
                        Enter the 4–6 digit code from your email.
                      </div>
                    </div>

                    <button
                      type="submit"
                      className="btn btn-primary w-100"
                      disabled={isVerifying}
                    >
                      {isVerifying && (
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          aria-hidden="true"
                        ></span>
                      )}
                      {isVerifying ? 'Verifying…' : 'Verify and sign in'}
                    </button>

                    <div className="d-flex flex-column flex-sm-row justify-content-between align-items-center gap-2 mt-3">
                      <button
                        type="button"
                        className="btn btn-link btn-sm px-0"
                        onClick={() => {
                          setStep('email')
                          setOtp('')
                          setOtpError('')
                          setFormError('')
                        }}
                      >
                        Use a different email
                      </button>
                      <button
                        type="button"
                        className="btn btn-outline-secondary btn-sm"
                        onClick={onResend}
                        disabled={isResending || cooldown > 0}
                      >
                        {isResending
                          ? 'Sending…'
                          : cooldown > 0
                            ? `Resend in ${cooldown}s`
                            : 'Resend code'}
                      </button>
                    </div>
                  </form>
                )}

                <div className="alert alert-light border small mt-4 mb-0" role="note">
                  For your security, the response is the same whether or not
                  the email is registered. Never share your verification code.
                </div>

                <p className="text-center small mt-4 mb-0">
                  <Link to="/">Back to store</Link>
                  <span className="text-muted mx-2">·</span>
                  <Link to="/login">Admin login</Link>
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default CustomerLogin
