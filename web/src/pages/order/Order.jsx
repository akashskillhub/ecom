import { zodResolver } from '@hookform/resolvers/zod'
import clsx from 'clsx'
import { useEffect, useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { useSelector } from 'react-redux'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { z } from 'zod'
import CartTotals from '../../components/cart-totals/CartTotals'
import ProductImage from '../../components/product-image/ProductImage'
import {
  useGetCartQuery,
  usePlaceOrderMutation,
} from '../../redux/services/public.service'
import { selectCustomer } from '../../redux/slices/customer.slice'
import { getApiErrorMessage } from '../../utils/api-error'
import { formatPrice } from '../../utils/product'

const GENDERS = ['Male', 'Female', 'Other']

const orderSchema = z.object({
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
    .min(5, 'Enter your shipping address')
    .max(500, 'Address is too long'),
  city: z.string().trim().min(2, 'Enter your city').max(100),
  state: z.string().trim().min(2, 'Enter your state').max(100),
  pincode: z
    .string()
    .trim()
    .regex(/^\d{6}$/, 'Enter a valid 6-digit pincode'),
  gender: z.enum(GENDERS, { message: 'Select a gender' }),
})

const defaultValues = {
  fullName: '',
  email: '',
  mobile: '',
  address: '',
  city: '',
  state: '',
  pincode: '',
  gender: '',
}

const createIdempotencyKey = () => {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID()
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2, 12)}`
}

const formatOrderDate = (value) => {
  const date = new Date(value)

  if (Number.isNaN(date.getTime())) {
    return '—'
  }

  return new Intl.DateTimeFormat('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date)
}

function FieldError({ error }) {
  if (!error) {
    return null
  }

  return <div className="invalid-feedback">{error.message}</div>
}

function OrderConfirmation({ order }) {
  const statusClass =
    order.status === 'placed' ? 'text-bg-success' : 'text-bg-secondary'

  return (
    <main className="flex-grow-1">
      <div className="container py-4 py-lg-5">
        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body p-4 p-md-5 text-center">
            <div className="store-success-icon mx-auto mb-3" aria-hidden="true">
              <svg
                xmlns="http://www.w3.org/2000/svg"
                width="42"
                height="42"
                fill="currentColor"
                viewBox="0 0 16 16"
              >
                <path d="M13.854 3.646a.5.5 0 0 1 0 .708l-7 7a.5.5 0 0 1-.708 0l-3.5-3.5a.5.5 0 1 1 .708-.708L6.5 10.293l6.646-6.647a.5.5 0 0 1 .708 0" />
              </svg>
            </div>
            <h1 className="h3 fw-bold mb-2">Thank you for your order</h1>
            <p className="text-muted mb-3">
              Your order has been placed successfully. Keep your order ID for
              future reference.
            </p>
            <div className="d-flex flex-wrap justify-content-center align-items-center gap-2">
              <span className="badge text-bg-dark fs-6">
                Order ID: {order.orderNumber}
              </span>
              <span className={`badge ${statusClass}`}>{order.status}</span>
              <span className="text-muted small">
                Placed {formatOrderDate(order.createdAt)}
              </span>
            </div>
          </div>
        </div>

        <div className="row g-4">
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="h5 fw-semibold mb-3">Order items</h2>
                <div className="d-flex flex-column gap-3">
                  {order.items.map((item) => (
                    <div
                      key={item.id}
                      className="d-flex align-items-center gap-3"
                    >
                      <div className="store-order-thumb rounded-3 overflow-hidden bg-light flex-shrink-0">
                        <ProductImage src={item.image} alt={item.name} />
                      </div>
                      <div className="flex-grow-1">
                        <p className="fw-semibold mb-1">{item.name}</p>
                        <p className="small text-muted mb-0">
                          {item.qty} × {formatPrice(item.price)}
                        </p>
                      </div>
                      <p className="fw-semibold mb-0 text-end">
                        {formatPrice(item.lineTotal)}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <CartTotals summary={order.totals} title="Order total" />
          </div>

          <div className="col-lg-5">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="h6 fw-semibold mb-3">Shipping address</h2>
                <p className="mb-1 fw-semibold">
                  {order.customer.fullName}
                </p>
                <p className="text-muted mb-1">
                  {order.shippingAddress.address}
                </p>
                <p className="text-muted mb-3">
                  {order.shippingAddress.city},{' '}
                  {order.shippingAddress.state}{' '}
                  {order.shippingAddress.pincode}
                </p>
                <dl className="row small mb-0">
                  <dt className="col-4">Mobile</dt>
                  <dd className="col-8">{order.customer.mobile}</dd>
                  <dt className="col-4">Email</dt>
                  <dd className="col-8 text-break">
                    {order.customer.email}
                  </dd>
                </dl>
              </div>
            </div>

            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h2 className="h6 fw-semibold mb-2">What happens next?</h2>
                <p className="text-muted small mb-3">
                  The store has received your order. Your order status is
                  currently <strong>{order.status}</strong>.
                </p>
                <div className="d-grid gap-2">
                  <Link to="/" className="btn btn-primary">
                    Continue shopping
                  </Link>
                  <Link to="/cart" className="btn btn-outline-secondary">
                    View cart
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

function OrderSkeleton() {
  return (
    <div className="container py-4 py-lg-5">
      <div className="placeholder-glow mb-4">
        <span className="placeholder col-4 d-block fs-2 mb-2"></span>
        <span className="placeholder col-6 d-block"></span>
      </div>
      <div className="row g-4">
        <div className="col-lg-7">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 placeholder-glow">
              <span className="placeholder col-4 d-block fs-4 mb-4"></span>
              <span className="placeholder col-12 d-block mb-3"></span>
              <span className="placeholder col-12 d-block mb-3"></span>
              <span className="placeholder col-12 d-block mb-3"></span>
              <span className="placeholder col-8 d-block mb-3"></span>
              <span className="placeholder col-6 d-block"></span>
            </div>
          </div>
        </div>
        <div className="col-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body p-4 placeholder-glow">
              <span className="placeholder col-5 d-block fs-4 mb-4"></span>
              <span className="placeholder col-12 d-block mb-3"></span>
              <span className="placeholder col-12 d-block mb-3"></span>
              <span className="placeholder col-8 d-block mb-4"></span>
              <span className="placeholder col-12 d-block py-3"></span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function Order() {
  const customer = useSelector(selectCustomer)
  const {
    data,
    isLoading: isCartLoading,
    isError: isCartError,
    error: cartError,
    refetch: refetchCart,
  } = useGetCartQuery()
  const [placeOrder, { isLoading: isPlacing }] = usePlaceOrderMutation()
  const [confirmation, setConfirmation] = useState(null)
  const [submitError, setSubmitError] = useState('')
  const submittingRef = useRef(false)
  const idempotencyKeyRef = useRef(null)

  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(orderSchema),
    defaultValues,
    mode: 'onTouched',
  })

  // Pre-fill only when an authenticated customer is available. Guests keep the
  // existing blank checkout form.
  useEffect(() => {
    if (!customer) {
      return
    }

    reset({
      fullName: customer.name ?? '',
      email: customer.email ?? '',
      mobile: customer.mobile ?? '',
      address: customer.address ?? '',
      city: customer.city ?? '',
      state: customer.state ?? '',
      pincode: customer.pincode ?? '',
      gender: customer.gender ?? '',
    })
  }, [customer, reset])

  const cart = data?.result
  const items = cart?.items ?? []
  const summary = cart?.summary
  const canOrder = Boolean(summary?.canCheckout) && !summary?.hasStockIssue
  const isBusy = isPlacing || isSubmitting

  const handlePlaceOrder = async (values) => {
    if (submittingRef.current) {
      return
    }

    submittingRef.current = true
    setSubmitError('')

    if (!idempotencyKeyRef.current) {
      idempotencyKeyRef.current = createIdempotencyKey()
    }

    try {
      const response = await placeOrder({
        ...values,
        idempotencyKey: idempotencyKeyRef.current,
      }).unwrap()
      const order = response?.result?.order

      if (!order?.id) {
        throw new Error('Order confirmation was not returned.')
      }

      setConfirmation(order)
      reset(defaultValues)
      toast.success(`Order ${order.orderNumber} placed successfully.`)
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (error) {
      const fieldErrors = error?.data?.errors

      if (fieldErrors && typeof fieldErrors === 'object') {
        Object.entries(fieldErrors).forEach(([field, message]) => {
          if (field in defaultValues && typeof message === 'string') {
            setError(field, { type: 'server', message })
          }
        })
      }

      const message = getApiErrorMessage(
        error,
        'Unable to place your order. Please try again.',
      )

      setSubmitError(message)
      toast.error(message)
      refetchCart()
    } finally {
      submittingRef.current = false
    }
  }

  if (confirmation) {
    return <OrderConfirmation order={confirmation} />
  }

  if (isCartLoading) {
    return (
      <main className="flex-grow-1">
        <OrderSkeleton />
      </main>
    )
  }

  if (isCartError) {
    return (
      <main className="flex-grow-1">
        <div className="container py-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h1 className="h4 fw-bold mb-2">Unable to load checkout</h1>
              <p className="text-muted mb-3">
                {getApiErrorMessage(
                  cartError,
                  'Please check your connection and try again.',
                )}
              </p>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => refetchCart()}
                >
                  Try again
                </button>
                <Link to="/cart" className="btn btn-outline-secondary">
                  Back to cart
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (items.length === 0) {
    return (
      <main className="flex-grow-1">
        <div className="container py-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h1 className="h4 fw-bold mb-2">Your cart is empty</h1>
              <p className="text-muted mb-4">
                Add products to your cart before proceeding to checkout.
              </p>
              <Link to="/" className="btn btn-primary">
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </main>
    )
  }

  return (
    <main className="flex-grow-1">
      <div className="container py-4 py-lg-5">
        <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">Checkout</h1>
            <p className="text-muted mb-0">
              Enter your details to place the order.
            </p>
          </div>
          <Link to="/cart" className="btn btn-outline-secondary btn-sm">
            Back to cart
          </Link>
        </div>

        {summary.hasStockIssue && (
          <div className="alert alert-warning" role="alert">
            Some items in your cart are no longer available in the requested
            quantity. Please{' '}
            <Link to="/cart" className="alert-link">
              update your cart
            </Link>{' '}
            before placing the order.
          </div>
        )}

        {submitError && (
          <div className="alert alert-danger" role="alert">
            {submitError}
          </div>
        )}

        <form onSubmit={handleSubmit(handlePlaceOrder)} noValidate>
          <div className="row g-4">
            <div className="col-lg-7">
              <div className="card border-0 shadow-sm mb-4">
                <div className="card-body p-4">
                  <h2 className="h5 fw-semibold mb-1">
                    Customer information
                  </h2>
                  <p className="text-muted small mb-4">
                    We&apos;ll use these details for your order.
                  </p>

                  <div className="row g-3">
                    <div className="col-md-6">
                      <label htmlFor="full-name" className="form-label">
                        Full name
                      </label>
                      <input
                        id="full-name"
                        type="text"
                        autoComplete="name"
                        className={clsx('form-control', {
                          'is-invalid': errors.fullName,
                        })}
                        aria-invalid={Boolean(errors.fullName)}
                        {...register('fullName')}
                      />
                      <FieldError error={errors.fullName} />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="email" className="form-label">
                        Email address
                      </label>
                      <input
                        id="email"
                        type="email"
                        autoComplete="email"
                        className={clsx('form-control', {
                          'is-invalid': errors.email,
                        })}
                        aria-invalid={Boolean(errors.email)}
                        {...register('email')}
                      />
                      <FieldError error={errors.email} />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="mobile" className="form-label">
                        Mobile number
                      </label>
                      <input
                        id="mobile"
                        type="tel"
                        autoComplete="tel"
                        inputMode="tel"
                        placeholder="9876543210"
                        className={clsx('form-control', {
                          'is-invalid': errors.mobile,
                        })}
                        aria-invalid={Boolean(errors.mobile)}
                        {...register('mobile')}
                      />
                      <FieldError error={errors.mobile} />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="gender" className="form-label">
                        Gender
                      </label>
                      <select
                        id="gender"
                        className={clsx('form-select', {
                          'is-invalid': errors.gender,
                        })}
                        aria-invalid={Boolean(errors.gender)}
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
                  </div>
                </div>
              </div>

              <div className="card border-0 shadow-sm">
                <div className="card-body p-4">
                  <h2 className="h5 fw-semibold mb-1">Shipping address</h2>
                  <p className="text-muted small mb-4">
                    Enter the address where the order should be delivered.
                  </p>

                  <div className="row g-3">
                    <div className="col-12">
                      <label htmlFor="address" className="form-label">
                        Address
                      </label>
                      <textarea
                        id="address"
                        rows="3"
                        autoComplete="street-address"
                        className={clsx('form-control', {
                          'is-invalid': errors.address,
                        })}
                        aria-invalid={Boolean(errors.address)}
                        {...register('address')}
                      ></textarea>
                      <FieldError error={errors.address} />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="city" className="form-label">
                        City
                      </label>
                      <input
                        id="city"
                        type="text"
                        autoComplete="address-level2"
                        className={clsx('form-control', {
                          'is-invalid': errors.city,
                        })}
                        aria-invalid={Boolean(errors.city)}
                        {...register('city')}
                      />
                      <FieldError error={errors.city} />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="state" className="form-label">
                        State
                      </label>
                      <input
                        id="state"
                        type="text"
                        autoComplete="address-level1"
                        className={clsx('form-control', {
                          'is-invalid': errors.state,
                        })}
                        aria-invalid={Boolean(errors.state)}
                        {...register('state')}
                      />
                      <FieldError error={errors.state} />
                    </div>

                    <div className="col-md-6">
                      <label htmlFor="pincode" className="form-label">
                        Pincode
                      </label>
                      <input
                        id="pincode"
                        type="text"
                        autoComplete="postal-code"
                        inputMode="numeric"
                        maxLength="6"
                        className={clsx('form-control', {
                          'is-invalid': errors.pincode,
                        })}
                        aria-invalid={Boolean(errors.pincode)}
                        {...register('pincode')}
                      />
                      <FieldError error={errors.pincode} />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="col-lg-5">
              <div className="store-sticky-summary">
                <div className="card border-0 shadow-sm mb-4">
                  <div className="card-body p-4">
                    <h2 className="h5 fw-semibold mb-3">Order summary</h2>
                    <div className="d-flex flex-column gap-3">
                      {items.map((item) => (
                        <div
                          key={item.id}
                          className="d-flex align-items-center gap-3"
                        >
                          <div className="store-order-thumb rounded-3 overflow-hidden bg-light flex-shrink-0">
                            <ProductImage
                              src={item.image}
                              alt={item.name}
                            />
                          </div>
                          <div className="flex-grow-1">
                            <p className="fw-semibold mb-1">{item.name}</p>
                            <p className="small text-muted mb-0">
                              {item.qty} × {formatPrice(item.price)}
                            </p>
                          </div>
                          <p className="fw-semibold mb-0 text-end">
                            {formatPrice(item.lineTotal)}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <CartTotals summary={summary} title="Order total">
                  <div className="d-grid">
                    <button
                      type="submit"
                      className="btn btn-primary btn-lg"
                      disabled={isBusy || !canOrder}
                      aria-busy={isBusy}
                    >
                      {isBusy && (
                        <span
                          className="spinner-border spinner-border-sm me-2"
                          aria-hidden="true"
                        ></span>
                      )}
                      {isBusy ? 'Placing order…' : 'Place Order'}
                    </button>
                  </div>

                  {!canOrder && (
                    <p className="small text-danger mt-3 mb-0">
                      Please resolve the stock issues in your cart before
                      placing the order.
                    </p>
                  )}

                  <p className="small text-muted mt-3 mb-0">
                    Your order total is recalculated on the server when you
                    place the order.
                  </p>
                </CartTotals>
              </div>
            </div>
          </div>
        </form>
      </div>
    </main>
  )
}

export default Order
