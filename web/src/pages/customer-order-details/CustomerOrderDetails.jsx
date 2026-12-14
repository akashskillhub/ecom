import { Link, useParams } from 'react-router-dom'
import CartTotals from '../../components/cart-totals/CartTotals'
import ProductImage from '../../components/product-image/ProductImage'
import { useGetOrderQuery } from '../../redux/services/customer.service'
import { getApiErrorMessage } from '../../utils/api-error'
import {
  formatDateTime,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from '../../utils/admin'
import { formatPrice } from '../../utils/product'

function CustomerOrderDetails() {
  const { id } = useParams()
  const { data, isLoading, isError, error, refetch } = useGetOrderQuery(id, {
    skip: !id,
  })
  const order = data?.result
  const status = getOrderStatusMeta(order?.status)
  const payment = getPaymentStatusMeta(order?.paymentStatus)
  const isNotFound = error?.status === 404

  if (isLoading) {
    return (
      <main className="flex-grow-1">
        <div className="container py-4 py-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body placeholder-glow py-5">
              <span className="placeholder col-4 d-block fs-3 mb-4"></span>
              <span className="placeholder col-8 d-block mb-3"></span>
              <span className="placeholder col-6 d-block mb-3"></span>
              <span className="placeholder col-5 d-block"></span>
            </div>
          </div>
        </div>
      </main>
    )
  }

  if (isError || !order) {
    return (
      <main className="flex-grow-1">
        <div className="container py-4 py-lg-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h1 className="h4 fw-bold mb-2">
                {isNotFound ? 'Order not found' : 'Unable to load this order'}
              </h1>
              <p className="text-muted mb-4">
                {isNotFound
                  ? 'This order does not exist on your account. Check the order link or open your order history.'
                  : getApiErrorMessage(
                      error,
                      'Please check your connection and try again.',
                    )}
              </p>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                {!isNotFound && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => refetch()}
                  >
                    Try again
                  </button>
                )}
                <Link to="/account/orders" className="btn btn-outline-secondary">
                  Back to orders
                </Link>
              </div>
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
            <p className="text-uppercase text-muted small fw-semibold mb-2">
              My account
            </p>
            <h1 className="h3 fw-bold mb-1">{order.orderNumber}</h1>
            <p className="text-muted mb-0">
              Placed {formatDateTime(order.createdAt)}
            </p>
          </div>
          <Link
            to="/account/orders"
            className="btn btn-outline-secondary btn-sm"
          >
            Back to orders
          </Link>
        </div>

        <div className="d-flex flex-wrap align-items-center gap-2 mb-4">
          <span className={`badge fs-6 ${status.className}`}>
            {status.label}
          </span>
          <span className={`badge fs-6 ${payment.className}`}>
            Payment: {payment.label}
          </span>
          <span className="badge fs-6 text-bg-light text-dark">
            {order.items.length} {order.items.length === 1 ? 'item' : 'items'}
          </span>
        </div>

        <div className="row g-4">
          <div className="col-lg-7">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="h5 fw-semibold mb-3">Items</h2>
                <div className="d-flex flex-column gap-3">
                  {order.items.length === 0 ? (
                    <p className="text-muted mb-0">
                      No item records were found for this order.
                    </p>
                  ) : (
                    order.items.map((item) => (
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
                    ))
                  )}
                </div>
              </div>
            </div>

            <CartTotals summary={order.totals} title="Order total" />

            <div className="alert alert-secondary mt-4 mb-0" role="status">
              <strong className="d-block mb-1">Payment information</strong>
              This store has not recorded a payment method or transaction
              reference for this order.
            </div>
          </div>

          <div className="col-lg-5">
            <div className="card border-0 shadow-sm mb-4">
              <div className="card-body p-4">
                <h2 className="h6 fw-semibold mb-3">Shipping address</h2>
                <p className="mb-1 fw-semibold">{order.customer.fullName}</p>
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
                  <dd className="col-8 text-break">{order.customer.email}</dd>
                </dl>
              </div>
            </div>

            <div className="card border-0 shadow-sm">
              <div className="card-body p-4">
                <h2 className="h6 fw-semibold mb-2">Need to make a change?</h2>
                <p className="small text-muted mb-3">
                  Contact the store with your order number and they will help
                  with the next step.
                </p>
                <Link to="/account" className="btn btn-outline-secondary btn-sm">
                  Back to dashboard
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default CustomerOrderDetails
