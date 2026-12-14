import { Link } from 'react-router-dom'
import { useSelector } from 'react-redux'
import ProductImage from '../../components/product-image/ProductImage'
import { useGetDashboardQuery } from '../../redux/services/customer.service'
import { selectCustomer } from '../../redux/slices/customer.slice'
import { getApiErrorMessage } from '../../utils/api-error'
import { formatDate, getOrderStatusMeta } from '../../utils/admin'
import { formatPrice } from '../../utils/product'

function DashboardSkeleton() {
  return (
    <>
      <div className="placeholder-glow mb-4">
        <span className="placeholder col-4 d-block fs-2 mb-2"></span>
        <span className="placeholder col-7 d-block"></span>
      </div>
      <div className="row g-3 mb-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="col-6 col-lg-3">
            <div className="card border-0 shadow-sm h-100">
              <div className="card-body placeholder-glow">
                <span className="placeholder col-6 d-block mb-3"></span>
                <span className="placeholder col-8 d-block fs-4"></span>
              </div>
            </div>
          </div>
        ))}
      </div>
      <div className="card border-0 shadow-sm">
        <div className="card-body placeholder-glow">
          <span className="placeholder col-3 d-block fs-5 mb-4"></span>
          <span className="placeholder col-12 d-block mb-3"></span>
          <span className="placeholder col-12 d-block mb-3"></span>
          <span className="placeholder col-8 d-block"></span>
        </div>
      </div>
    </>
  )
}

function StatCard({ label, value, hint }) {
  return (
    <div className="col-6 col-lg-3">
      <div className="card border-0 shadow-sm h-100">
        <div className="card-body">
          <p className="text-muted small text-uppercase fw-semibold mb-2">
            {label}
          </p>
          <p className="h4 fw-bold mb-1">{value}</p>
          {hint && <p className="small text-muted mb-0">{hint}</p>}
        </div>
      </div>
    </div>
  )
}

function CustomerDashboard() {
  const customer = useSelector(selectCustomer)
  const { data, isLoading, isError, error, refetch } = useGetDashboardQuery()
  const dashboard = data?.result
  const stats = dashboard?.stats
  const recentOrders = dashboard?.recentOrders ?? []
  const profile = dashboard?.customer ?? customer
  const firstName = (profile?.name || customer?.name || 'there').split(' ')[0]

  return (
    <main className="flex-grow-1">
      <div className="store-account-hero">
        <div className="container py-4 py-lg-5">
          <div className="d-flex flex-column flex-lg-row align-items-lg-end justify-content-between gap-3">
            <div>
              <p className="text-white-50 text-uppercase small fw-semibold mb-2">
                My account
              </p>
              <h1 className="h2 fw-bold text-white mb-2">
                Welcome back, {firstName}.
              </h1>
              <p className="text-white-50 mb-0">
                Your orders, profile and account activity in one place.
              </p>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Link to="/account/orders" className="btn btn-light">
                View orders
              </Link>
              <Link to="/account/profile" className="btn btn-outline-light">
                Edit profile
              </Link>
            </div>
          </div>
        </div>
      </div>

      <div className="container py-4 py-lg-5">
        {isLoading ? (
          <DashboardSkeleton />
        ) : isError ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h2 className="h4 fw-bold mb-2">Unable to load your account</h2>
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
        ) : (
          <>
            <div className="row g-3 mb-4">
              <StatCard
                label="Total orders"
                value={stats?.totalOrders ?? 0}
                hint="All orders on this account"
              />
              <StatCard
                label="Total spent"
                value={formatPrice(stats?.totalSpent ?? 0)}
                hint="Excludes cancelled orders"
              />
              <StatCard
                label="Latest order"
                value={
                  stats?.latestOrderStatus
                    ? getOrderStatusMeta(stats.latestOrderStatus).label
                    : '—'
                }
                hint={
                  stats?.latestOrderAt
                    ? formatDate(stats.latestOrderAt)
                    : 'No orders yet'
                }
              />
              <StatCard
                label="Member since"
                value={formatDate(dashboard?.account?.memberSince)}
                hint={`Account status: ${dashboard?.account?.status ?? profile?.status ?? 'active'}`}
              />
            </div>

            <div className="row g-4">
              <div className="col-lg-8">
                <div className="card border-0 shadow-sm h-100">
                  <div className="card-body p-4">
                    <div className="d-flex align-items-center justify-content-between gap-2 mb-3">
                      <h2 className="h5 fw-semibold mb-0">Recent orders</h2>
                      <Link
                        to="/account/orders"
                        className="btn btn-outline-secondary btn-sm"
                      >
                        All orders
                      </Link>
                    </div>

                    {recentOrders.length === 0 ? (
                      <div className="text-center py-5">
                        <div
                          className="store-empty-icon mx-auto mb-3"
                          aria-hidden="true"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            width="28"
                            height="28"
                            fill="currentColor"
                            viewBox="0 0 16 16"
                          >
                            <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .49.598l-1 5a.5.5 0 0 1-.465.401l-9.397.472L4.415 11H13a.5.5 0 0 1 0 1H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5M3.102 4l.84 4.479 9.144-.459L13.89 4zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4m7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4M5 13a1 1 0 1 1 0 2 1 1 0 0 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
                          </svg>
                        </div>
                        <h3 className="h6 fw-semibold">No orders yet</h3>
                        <p className="text-muted small mb-3">
                          Orders placed with this email address will appear
                          here.
                        </p>
                        <Link to="/" className="btn btn-primary btn-sm">
                          Start shopping
                        </Link>
                      </div>
                    ) : (
                      <div className="d-flex flex-column gap-3">
                        {recentOrders.map((order) => {
                          const status = getOrderStatusMeta(order.status)

                          return (
                            <Link
                              key={order.id}
                              to={`/account/orders/${order.id}`}
                              className="text-decoration-none"
                            >
                              <div className="border rounded-3 p-3 store-order-card">
                                <div className="d-flex flex-column flex-sm-row justify-content-between gap-3">
                                  <div className="d-flex gap-3 align-items-center">
                                    <div className="d-flex gap-1">
                                      {(order.items ?? [])
                                        .slice(0, 2)
                                        .map((item, index) => (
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
                                      <p className="fw-semibold text-dark mb-1">
                                        {order.orderNumber}
                                      </p>
                                      <p className="small text-muted mb-0">
                                        {formatDate(order.createdAt)} ·{' '}
                                        {order.itemCount}{' '}
                                        {order.itemCount === 1
                                          ? 'item'
                                          : 'items'}
                                      </p>
                                    </div>
                                  </div>
                                  <div className="text-sm-end">
                                    <p className="fw-semibold text-dark mb-1">
                                      {formatPrice(order.total)}
                                    </p>
                                    <span
                                      className={`badge ${status.className}`}
                                    >
                                      {status.label}
                                    </span>
                                  </div>
                                </div>
                              </div>
                            </Link>
                          )
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="col-lg-4">
                <div className="card border-0 shadow-sm mb-4">
                  <div className="card-body p-4">
                    <h2 className="h6 fw-semibold mb-3">Account details</h2>
                    <dl className="row small mb-0">
                      <dt className="col-4 text-muted">Name</dt>
                      <dd className="col-8">{profile?.name ?? '—'}</dd>
                      <dt className="col-4 text-muted">Email</dt>
                      <dd className="col-8 text-break">
                        {profile?.email ?? '—'}
                      </dd>
                      <dt className="col-4 text-muted">Mobile</dt>
                      <dd className="col-8">{profile?.mobile ?? '—'}</dd>
                    </dl>
                    <Link
                      to="/account/profile"
                      className="btn btn-outline-primary btn-sm w-100 mt-3"
                    >
                      Update details
                    </Link>
                  </div>
                </div>

                <div className="card border-0 shadow-sm">
                  <div className="card-body p-4">
                    <h2 className="h6 fw-semibold mb-2">Need help?</h2>
                    <p className="small text-muted mb-3">
                      Have a question about an order? Include the order number
                      when you contact the store.
                    </p>
                    <Link to="/account/orders" className="btn btn-dark btn-sm">
                      Find an order
                    </Link>
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </main>
  )
}

export default CustomerDashboard
