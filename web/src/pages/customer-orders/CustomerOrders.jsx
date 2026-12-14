import { useState } from 'react'
import { Link } from 'react-router-dom'
import ProductImage from '../../components/product-image/ProductImage'
import { useGetOrdersQuery } from '../../redux/services/customer.service'
import { getApiErrorMessage } from '../../utils/api-error'
import {
  formatDate,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from '../../utils/admin'
import { formatPrice } from '../../utils/product'

const PAGE_SIZE = 6

function OrdersSkeleton() {
  return (
    <div className="d-flex flex-column gap-3">
      {[0, 1, 2].map((item) => (
        <div key={item} className="card border-0 shadow-sm">
          <div className="card-body placeholder-glow">
            <div className="d-flex justify-content-between mb-3">
              <span className="placeholder col-3"></span>
              <span className="placeholder col-2"></span>
            </div>
            <span className="placeholder col-7 d-block mb-2"></span>
            <span className="placeholder col-4 d-block"></span>
          </div>
        </div>
      ))}
    </div>
  )
}

function CustomerOrders() {
  const [page, setPage] = useState(1)
  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetOrdersQuery({ page, limit: PAGE_SIZE })

  const result = data?.result
  const orders = result?.orders ?? []
  const pagination = result?.pagination
  const totalPages = pagination?.totalPages ?? 0

  return (
    <main className="flex-grow-1">
      <div className="container py-4 py-lg-5">
        <div className="d-flex flex-column flex-sm-row align-items-sm-end justify-content-between gap-3 mb-4">
          <div>
            <p className="text-uppercase text-muted small fw-semibold mb-2">
              My account
            </p>
            <h1 className="h3 fw-bold mb-1">Order history</h1>
            <p className="text-muted mb-0">
              Every order linked to your account, newest first.
            </p>
          </div>
          <div className="d-flex gap-2">
            <Link to="/account" className="btn btn-outline-secondary btn-sm">
              Dashboard
            </Link>
            <Link to="/" className="btn btn-primary btn-sm">
              Continue shopping
            </Link>
          </div>
        </div>

        {isLoading ? (
          <OrdersSkeleton />
        ) : isError ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h2 className="h5 fw-bold mb-2">Unable to load orders</h2>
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
        ) : orders.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <div className="store-empty-icon mx-auto mb-3" aria-hidden="true">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="30"
                  height="30"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V4h-5v-.5A2.5 2.5 0 0 1 8 1m3.5 3v-.5a3.5 3.5 0 1 0-7 0V4H1.5a.5.5 0 0 0-.5.5v9a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-9a.5.5 0 0 0-.5-.5zM2 5h12v8H2z" />
                </svg>
              </div>
              <h2 className="h5 fw-bold mb-2">No orders yet</h2>
              <p className="text-muted mb-4">
                Orders placed while signed in with this email address will
                appear here.
              </p>
              <Link to="/" className="btn btn-primary">
                Browse products
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="d-flex flex-column gap-3">
              {orders.map((order) => {
                const status = getOrderStatusMeta(order.status)
                const payment = getPaymentStatusMeta(order.paymentStatus)

                return (
                  <div key={order.id} className="card border-0 shadow-sm">
                    <div className="card-body p-4">
                      <div className="d-flex flex-column flex-lg-row justify-content-between gap-3">
                        <div className="d-flex gap-3">
                          <div className="d-flex gap-2">
                            {(order.items ?? []).slice(0, 3).map((item, index) => (
                              <div
                                key={`${order.id}-${index}`}
                                className="store-order-thumb rounded-3 overflow-hidden bg-light"
                              >
                                <ProductImage
                                  src={item.image}
                                  alt={item.name}
                                />
                              </div>
                            ))}
                          </div>
                          <div>
                            <div className="d-flex flex-wrap align-items-center gap-2 mb-1">
                              <Link
                                to={`/account/orders/${order.id}`}
                                className="fw-semibold text-decoration-none text-dark"
                              >
                                {order.orderNumber}
                              </Link>
                              <span className={`badge ${status.className}`}>
                                {status.label}
                              </span>
                              <span className={`badge ${payment.className}`}>
                                Payment: {payment.label}
                              </span>
                            </div>
                            <p className="small text-muted mb-1">
                              Placed {formatDate(order.createdAt)} ·{' '}
                              {order.itemCount}{' '}
                              {order.itemCount === 1 ? 'item' : 'items'}
                            </p>
                            <p className="small text-muted mb-0">
                              {(order.items ?? [])
                                .map((item) => item.name)
                                .join(', ')}
                            </p>
                          </div>
                        </div>

                        <div className="d-flex flex-lg-column align-items-lg-end justify-content-between gap-2">
                          <p className="h5 fw-bold mb-0">
                            {formatPrice(order.total)}
                          </p>
                          <Link
                            to={`/account/orders/${order.id}`}
                            className="btn btn-outline-primary btn-sm"
                          >
                            View details
                          </Link>
                        </div>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {totalPages > 1 && (
              <div className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-2 mt-4">
                <p className="small text-muted mb-0">
                  Page {pagination?.page ?? page} of {totalPages} ·{' '}
                  {pagination?.total ?? orders.length} orders
                  {isFetching ? ' · Refreshing…' : ''}
                </p>
                <div className="btn-group" role="group" aria-label="Order pages">
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setPage((current) => Math.max(current - 1, 1))}
                    disabled={!pagination?.hasPreviousPage || isFetching}
                  >
                    Previous
                  </button>
                  <button
                    type="button"
                    className="btn btn-outline-secondary btn-sm"
                    onClick={() => setPage((current) => current + 1)}
                    disabled={!pagination?.hasNextPage || isFetching}
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}

export default CustomerOrders
