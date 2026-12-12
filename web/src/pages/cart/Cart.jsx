import { useState } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import CartTotals from '../../components/cart-totals/CartTotals'
import ProductImage from '../../components/product-image/ProductImage'
import QuantityStepper from '../../components/quantity-stepper/QuantityStepper'
import {
  useGetCartQuery,
  useRemoveCartItemMutation,
  useUpdateCartItemMutation,
} from '../../redux/services/public.service'
import { getApiErrorMessage } from '../../utils/api-error'
import { formatPrice } from '../../utils/product'

const getCartItemStock = (item) => {
  if (item.availability === 'unavailable') {
    return { label: 'Unavailable', className: 'text-bg-danger' }
  }

  if (item.availability === 'out-of-stock') {
    return { label: 'Out of stock', className: 'text-bg-danger' }
  }

  if (item.availability === 'insufficient-stock') {
    return {
      label: `Only ${item.stock} left`,
      className: 'text-bg-warning',
    }
  }

  return { label: 'In stock', className: 'text-bg-success' }
}

function CartSkeleton() {
  return (
    <div className="row g-4">
      <div className="col-lg-8">
        <div className="d-flex flex-column gap-3">
          {Array.from({ length: 2 }, (_, index) => (
            <div
              key={index}
              className="card border-0 shadow-sm"
            >
              <div className="card-body p-3 p-md-4 placeholder-glow">
                <div className="row g-3 align-items-center">
                  <div className="col-4 col-md-2">
                    <span className="placeholder w-100 store-skeleton-thumb d-block"></span>
                  </div>
                  <div className="col-8 col-md-4">
                    <span className="placeholder col-10 d-block mb-2"></span>
                    <span className="placeholder col-6 d-block"></span>
                  </div>
                  <div className="col-6 col-md-3">
                    <span className="placeholder col-8 d-block"></span>
                  </div>
                  <div className="col-6 col-md-3">
                    <span className="placeholder col-6 d-block ms-auto"></span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="col-lg-4">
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
  )
}

function Cart() {
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetCartQuery()
  const [updateCartItem] = useUpdateCartItemMutation()
  const [removeCartItem] = useRemoveCartItemMutation()
  const [busyItemId, setBusyItemId] = useState(null)

  const cart = data?.result
  const items = cart?.items ?? []
  const summary = cart?.summary
  const canCheckout = Boolean(summary?.canCheckout) && !summary?.hasStockIssue
  const stockIssueItems = items.filter((item) => !item.available)

  const handleQuantityChange = async (item, nextQty) => {
    if (busyItemId || nextQty === item.qty || nextQty < 1) {
      return
    }

    if (nextQty > item.stock) {
      toast.error(`Only ${item.stock} item(s) available.`)
      return
    }

    setBusyItemId(item.id)

    try {
      await updateCartItem({ itemId: item.id, qty: nextQty }).unwrap()
    } catch (updateError) {
      toast.error(
        getApiErrorMessage(updateError, 'Unable to update cart quantity.'),
      )
      refetch()
    } finally {
      setBusyItemId(null)
    }
  }

  const handleRemove = async (item) => {
    if (busyItemId) {
      return
    }

    setBusyItemId(item.id)

    try {
      await removeCartItem(item.id).unwrap()
      toast.success(`${item.name} removed from your cart.`)
    } catch (removeError) {
      toast.error(
        getApiErrorMessage(removeError, 'Unable to remove this item.'),
      )
      refetch()
    } finally {
      setBusyItemId(null)
    }
  }

  return (
    <main className="flex-grow-1">
      <div className="container py-4 py-lg-5">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-1">Shopping cart</h1>
          <p className="text-muted mb-0">
            Review your items and update quantities before checkout.
          </p>
        </div>

        {isLoading ? (
          <CartSkeleton />
        ) : isError ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h2 className="h5 fw-semibold mb-2">Unable to load your cart</h2>
              <p className="text-muted mb-3">
                {getApiErrorMessage(
                  error,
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
        ) : items.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <div className="store-empty-icon mx-auto mb-3" aria-hidden="true">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="44"
                  height="44"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .49.598l-1 5a.5.5 0 0 1-.465.401l-9.397.472L4.415 11H13a.5.5 0 0 1 0 1H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5M3.102 4l.84 4.479 9.144-.459L13.89 4zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4m7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4M5 13a1 1 0 1 1 0 2 1 1 0 0 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
                </svg>
              </div>
              <h2 className="h5 fw-semibold mb-2">Your cart is empty</h2>
              <p className="text-muted mb-4">
                Add a few products to your cart and they will appear here.
              </p>
              <Link to="/" className="btn btn-primary">
                Continue Shopping
              </Link>
            </div>
          </div>
        ) : (
          <div className="row g-4">
            <div className="col-lg-8">
              <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-2 mb-3">
                <p className="text-muted mb-0">
                  {summary.itemCount}{' '}
                  {summary.itemCount === 1 ? 'item' : 'items'} in your cart
                </p>
                <Link
                  to="/"
                  className="btn btn-outline-secondary btn-sm"
                >
                  Continue Shopping
                </Link>
              </div>

              {summary.hasStockIssue && (
                <div className="alert alert-warning" role="alert">
                  <strong>Some items need attention.</strong>{' '}
                  {stockIssueItems.map((item) => item.name).join(', ')}{' '}
                  {stockIssueItems.length === 1 ? 'is' : 'are'} no longer
                  available in the requested quantity. Remove or adjust those
                  items before checkout.
                </div>
              )}

              <div className="d-flex flex-column gap-3">
                {items.map((item) => {
                  const stockMeta = getCartItemStock(item)
                  const isBusy = busyItemId === item.id
                  const itemPath = `/products/${encodeURIComponent(
                    item.slug,
                  )}`

                  return (
                    <article
                      key={item.id}
                      className="card border-0 shadow-sm"
                    >
                      <div className="card-body p-3 p-md-4">
                        <div className="row g-3 align-items-center">
                          <div className="col-4 col-sm-3 col-md-2">
                            <Link
                              to={itemPath}
                              className="d-block ratio ratio-1x1 rounded-3 overflow-hidden bg-light"
                              aria-label={`View ${item.name}`}
                            >
                              <ProductImage
                                src={item.image}
                                alt={item.name}
                              />
                            </Link>
                          </div>

                          <div className="col-8 col-sm-9 col-md-4">
                            <Link
                              to={itemPath}
                              className="text-decoration-none text-dark"
                            >
                              <h2 className="h6 fw-semibold mb-1">
                                {item.name}
                              </h2>
                            </Link>
                            <p className="text-muted small mb-2">
                              {item.category}
                            </p>
                            <div className="d-flex flex-wrap align-items-center gap-2">
                              <span className={`badge ${stockMeta.className}`}>
                                {stockMeta.label}
                              </span>
                              {item.lineDiscount > 0 && (
                                <span className="badge text-bg-light text-dark border">
                                  {item.discountPercentage}% off
                                </span>
                              )}
                            </div>
                            <p className="small text-muted mb-0 mt-2">
                              Unit price: {formatPrice(item.price)}
                              {item.originalPrice && (
                                <span className="text-decoration-line-through ms-2">
                                  {formatPrice(item.originalPrice)}
                                </span>
                              )}
                            </p>
                          </div>

                          <div className="col-6 col-md-3">
                            <label
                              htmlFor={`cart-qty-${item.id}`}
                              className="form-label small fw-semibold"
                            >
                              Quantity
                            </label>
                            {item.available ? (
                              <QuantityStepper
                                id={`cart-qty-${item.id}`}
                                value={item.qty}
                                onChange={(nextQty) =>
                                  handleQuantityChange(item, nextQty)
                                }
                                min={1}
                                max={item.stock}
                                disabled={isBusy}
                                readOnly
                                label={`Quantity for ${item.name}`}
                              />
                            ) : (
                              <p className="small text-muted mb-0">
                                Quantity in cart: {item.qty}
                              </p>
                            )}
                            {isBusy && (
                              <span
                                className="spinner-border spinner-border-sm text-primary mt-2"
                                role="status"
                              >
                                <span className="visually-hidden">
                                  Updating {item.name}…
                                </span>
                              </span>
                            )}
                          </div>

                          <div className="col-6 col-md-3 text-end">
                            <p className="fw-semibold mb-1">
                              {formatPrice(item.lineTotal)}
                            </p>
                            {item.lineDiscount > 0 && (
                              <p className="small text-success mb-1">
                                You save {formatPrice(item.lineDiscount)}
                              </p>
                            )}
                            <button
                              type="button"
                              className="btn btn-link btn-sm text-danger text-decoration-none p-0"
                              onClick={() => handleRemove(item)}
                              disabled={Boolean(busyItemId)}
                              aria-label={`Remove ${item.name} from cart`}
                            >
                              Remove
                            </button>
                          </div>
                        </div>
                      </div>
                    </article>
                  )
                })}
              </div>
            </div>

            <div className="col-lg-4">
              <div className="store-sticky-summary">
                <CartTotals summary={summary} title="Cart summary">
                  <div className="d-grid gap-2">
                    <Link
                      to="/order"
                      className={`btn btn-primary btn-lg ${
                        canCheckout ? '' : 'disabled'
                      }`}
                      aria-disabled={!canCheckout}
                      onClick={(event) => {
                        if (!canCheckout) {
                          event.preventDefault()
                        }
                      }}
                    >
                      Proceed to Checkout
                    </Link>
                    <Link
                      to="/"
                      className="btn btn-outline-secondary"
                    >
                      Continue Shopping
                    </Link>
                  </div>

                  {!canCheckout && (
                    <p className="small text-danger mt-3 mb-0">
                      Please resolve the stock issues above before checkout.
                    </p>
                  )}
                  <p className="small text-muted mt-3 mb-0">
                    Totals are recalculated by the store before your order is
                    placed.
                  </p>
                </CartTotals>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  )
}

export default Cart
