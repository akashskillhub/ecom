import { useCallback, useMemo, useState } from 'react'
import { useReadOrdersQuery } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'
import {
  formatDate,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from '../../utils/admin'
import { formatPrice } from '../../utils/product'
import OrderDetailsModal from './OrderDetailsModal'
import OrderStatusModal from './OrderStatusModal'

const PAGE_SIZE = 10

const ORDER_STATUS_FILTERS = [
  { value: 'placed', label: 'Placed' },
  { value: 'processing', label: 'Processing' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
]

function AdminOrder() {
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [detailsOrderId, setDetailsOrderId] = useState(null)
  const [statusTarget, setStatusTarget] = useState(null)

  const queryArgs = useMemo(() => {
    const args = { page, limit: PAGE_SIZE }

    if (search) {
      args.search = search
    }

    if (statusFilter) {
      args.status = statusFilter
    }

    return args
  }, [page, search, statusFilter])

  const { data, error, isLoading, isFetching, isError, refetch } =
    useReadOrdersQuery(queryArgs)

  const orders = data?.result?.orders ?? []
  const pagination = data?.result?.pagination
  const total = pagination?.total ?? 0
  const totalPages = pagination?.totalPages ?? 0
  const hasFilters = Boolean(search || statusFilter)

  const handleSearch = (event) => {
    event.preventDefault()
    setSearch(searchInput.trim())
    setPage(1)
  }

  const handleReset = () => {
    setSearchInput('')
    setSearch('')
    setStatusFilter('')
    setPage(1)
  }

  const handleStatusFilter = (event) => {
    setStatusFilter(event.target.value)
    setSearch(searchInput.trim())
    setPage(1)
  }

  const closeDetails = useCallback(() => setDetailsOrderId(null), [])
  const closeStatusModal = useCallback(() => setStatusTarget(null), [])

  return (
    <>
      <main className="flex-grow-1 container py-5">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-1">Orders</h1>
          <p className="text-muted mb-0">
            Review customer orders and keep their status up to date.
          </p>
        </div>

        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <form className="row g-3 align-items-end" onSubmit={handleSearch}>
              <div className="col-12 col-lg-5">
                <label htmlFor="order-search" className="form-label">
                  Search
                </label>
                <input
                  id="order-search"
                  type="search"
                  className="form-control"
                  placeholder="Order ID, customer name or email"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>

              <div className="col-6 col-lg-3">
                <label htmlFor="order-status-filter" className="form-label">
                  Order status
                </label>
                <select
                  id="order-status-filter"
                  className="form-select"
                  value={statusFilter}
                  onChange={handleStatusFilter}
                >
                  <option value="">All statuses</option>
                  {ORDER_STATUS_FILTERS.map((filter) => (
                    <option key={filter.value} value={filter.value}>
                      {filter.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="col-6 col-lg-4 d-flex gap-2">
                <button type="submit" className="btn btn-primary">
                  Search
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={handleReset}
                  disabled={!hasFilters && !searchInput}
                >
                  Reset
                </button>
              </div>
            </form>
          </div>
        </div>

        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2 py-3">
            <div className="d-flex align-items-center gap-2">
              <h2 className="h6 fw-semibold mb-0">All Orders</h2>
              {isFetching && !isLoading && (
                <span
                  className="spinner-border spinner-border-sm text-primary"
                  role="status"
                >
                  <span className="visually-hidden">Refreshing orders...</span>
                </span>
              )}
            </div>

            {!isLoading && !isError && (
              <span className="text-muted small">
                {total} {total === 1 ? 'order' : 'orders'}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="card-body py-5 text-center">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading orders...</span>
              </div>
              <p className="text-muted small mt-3 mb-0">Loading orders...</p>
            </div>
          ) : isError ? (
            <div className="card-body py-5 text-center">
              <h2 className="h6 fw-semibold mb-2">Unable to load orders</h2>
              <p className="text-muted small mb-3">
                {getApiErrorMessage(
                  error,
                  'Please check your connection and try again.',
                )}
              </p>
              <button
                type="button"
                className="btn btn-outline-primary btn-sm"
                onClick={() => refetch()}
              >
                Try again
              </button>
            </div>
          ) : (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <caption className="visually-hidden">Customer orders</caption>
                <thead className="table-light">
                  <tr>
                    <th scope="col">Order ID</th>
                    <th scope="col">Customer</th>
                    <th scope="col">Order Date</th>
                    <th scope="col">Total Amount</th>
                    <th scope="col">Payment Status</th>
                    <th scope="col">Order Status</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {orders.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-5 text-center">
                        <h2 className="h6 fw-semibold mb-2">
                          No orders found
                        </h2>
                        <p className="text-muted small mb-3">
                          {hasFilters
                            ? 'Try changing your search or status filter.'
                            : 'Orders placed in the storefront will appear here.'}
                        </p>
                        {hasFilters && (
                          <button
                            type="button"
                            className="btn btn-outline-primary btn-sm"
                            onClick={handleReset}
                          >
                            Clear filters
                          </button>
                        )}
                      </td>
                    </tr>
                  ) : (
                    orders.map((order) => {
                      const statusMeta = getOrderStatusMeta(order.status)
                      const paymentMeta = getPaymentStatusMeta(
                        order.paymentStatus,
                      )
                      const canUpdateStatus =
                        order.availableTransitions?.length > 0

                      return (
                        <tr key={order.id}>
                          <td className="text-nowrap fw-semibold">
                            {order.orderNumber}
                          </td>
                          <td>
                            <span className="d-block fw-semibold">
                              {order.customer.name}
                            </span>
                            {order.customer.email && (
                              <span className="d-block small text-muted">
                                {order.customer.email}
                              </span>
                            )}
                          </td>
                          <td className="text-nowrap">
                            {formatDate(order.createdAt)}
                          </td>
                          <td className="text-nowrap">
                            {formatPrice(order.total)}
                          </td>
                          <td>
                            <span className={`badge ${paymentMeta.className}`}>
                              {paymentMeta.label}
                            </span>
                          </td>
                          <td>
                            <span className={`badge ${statusMeta.className}`}>
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary me-2"
                              onClick={() => setDetailsOrderId(order.id)}
                              aria-label={`View ${order.orderNumber}`}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-secondary"
                              onClick={() => setStatusTarget(order)}
                              disabled={!canUpdateStatus}
                              aria-label={`Update status for ${order.orderNumber}`}
                            >
                              Update Status
                            </button>
                          </td>
                        </tr>
                      )
                    })
                  )}
                </tbody>
              </table>
            </div>
          )}

          {!isLoading && !isError && total > 0 && (
            <div className="card-footer bg-white d-flex flex-wrap align-items-center justify-content-between gap-2">
              <span className="text-muted small">
                Showing {orders.length} of {total}{' '}
                {total === 1 ? 'order' : 'orders'}
              </span>
              <div className="btn-group btn-group-sm" role="group">
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setPage((value) => Math.max(1, value - 1))}
                  disabled={page <= 1 || isFetching}
                >
                  Previous
                </button>
                <button type="button" className="btn btn-outline-secondary" disabled>
                  Page {page} of {Math.max(totalPages, 1)}
                </button>
                <button
                  type="button"
                  className="btn btn-outline-secondary"
                  onClick={() => setPage((value) => value + 1)}
                  disabled={page >= totalPages || isFetching}
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </main>

      <OrderDetailsModal orderId={detailsOrderId} onClose={closeDetails} />
      <OrderStatusModal
        key={statusTarget?.id ?? 'none'}
        order={statusTarget}
        onClose={closeStatusModal}
      />
    </>
  )
}

export default AdminOrder
