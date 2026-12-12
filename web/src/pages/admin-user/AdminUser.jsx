import { useCallback, useMemo, useState } from 'react'
import { useReadUsersQuery } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'
import { formatDate, getUserStatusMeta } from '../../utils/admin'
import UserDetailsModal from './UserDetailsModal'
import UserStatusModal from './UserStatusModal'

const PAGE_SIZE = 10

function AdminUser() {
  const [page, setPage] = useState(1)
  const [searchInput, setSearchInput] = useState('')
  const [search, setSearch] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [detailsUserId, setDetailsUserId] = useState(null)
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
    useReadUsersQuery(queryArgs)

  const users = data?.result?.users ?? []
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

  const closeDetails = useCallback(() => setDetailsUserId(null), [])
  const closeStatusModal = useCallback(() => setStatusTarget(null), [])

  return (
    <>
      <main className="flex-grow-1 container py-5">
        <div className="mb-4">
          <h1 className="h3 fw-bold mb-1">Users</h1>
          <p className="text-muted mb-0">
            Manage registered customer accounts and their access.
          </p>
        </div>

        <div className="card border-0 shadow-sm mb-4">
          <div className="card-body">
            <form className="row g-3 align-items-end" onSubmit={handleSearch}>
              <div className="col-12 col-lg-5">
                <label htmlFor="user-search" className="form-label">
                  Search
                </label>
                <input
                  id="user-search"
                  type="search"
                  className="form-control"
                  placeholder="Name, email or mobile number"
                  value={searchInput}
                  onChange={(event) => setSearchInput(event.target.value)}
                />
              </div>

              <div className="col-6 col-lg-3">
                <label htmlFor="user-status-filter" className="form-label">
                  Account status
                </label>
                <select
                  id="user-status-filter"
                  className="form-select"
                  value={statusFilter}
                  onChange={handleStatusFilter}
                >
                  <option value="">All statuses</option>
                  <option value="active">Active</option>
                  <option value="blocked">Blocked</option>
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
              <h2 className="h6 fw-semibold mb-0">All Users</h2>
              {isFetching && !isLoading && (
                <span
                  className="spinner-border spinner-border-sm text-primary"
                  role="status"
                >
                  <span className="visually-hidden">Refreshing users...</span>
                </span>
              )}
            </div>

            {!isLoading && !isError && (
              <span className="text-muted small">
                {total} {total === 1 ? 'user' : 'users'}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="card-body py-5 text-center">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading users...</span>
              </div>
              <p className="text-muted small mt-3 mb-0">Loading users...</p>
            </div>
          ) : isError ? (
            <div className="card-body py-5 text-center">
              <h2 className="h6 fw-semibold mb-2">Unable to load users</h2>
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
                <caption className="visually-hidden">Registered users</caption>
                <thead className="table-light">
                  <tr>
                    <th scope="col">User ID</th>
                    <th scope="col">Full Name</th>
                    <th scope="col">Email Address</th>
                    <th scope="col">Mobile Number</th>
                    <th scope="col">Account Status</th>
                    <th scope="col">Registration Date</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {users.length === 0 ? (
                    <tr>
                      <td colSpan="7" className="py-5 text-center">
                        <h2 className="h6 fw-semibold mb-2">
                          No users found
                        </h2>
                        <p className="text-muted small mb-3">
                          {hasFilters
                            ? 'Try changing your search or status filter.'
                            : 'Registered customers will appear here.'}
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
                    users.map((user) => {
                      const statusMeta = getUserStatusMeta(user.status)
                      const isBlocked = user.status === 'blocked'

                      return (
                        <tr key={user.id}>
                          <td className="text-nowrap">#{user.id}</td>
                          <td className="fw-semibold">{user.name}</td>
                          <td>{user.email}</td>
                          <td className="text-nowrap">{user.mobile}</td>
                          <td>
                            <span className={`badge ${statusMeta.className}`}>
                              {statusMeta.label}
                            </span>
                          </td>
                          <td className="text-nowrap">
                            {formatDate(user.createdAt)}
                          </td>
                          <td className="text-nowrap">
                            <button
                              type="button"
                              className="btn btn-sm btn-outline-primary me-2"
                              onClick={() => setDetailsUserId(user.id)}
                              aria-label={`View ${user.name}`}
                            >
                              View
                            </button>
                            <button
                              type="button"
                              className={`btn btn-sm ${
                                isBlocked
                                  ? 'btn-outline-success'
                                  : 'btn-outline-danger'
                              }`}
                              onClick={() => setStatusTarget(user)}
                              aria-label={`${
                                isBlocked ? 'Unblock' : 'Block'
                              } ${user.name}`}
                            >
                              {isBlocked ? 'Unblock' : 'Block'}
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
                Showing {users.length} of {total}{' '}
                {total === 1 ? 'user' : 'users'}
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

      <UserDetailsModal userId={detailsUserId} onClose={closeDetails} />
      <UserStatusModal user={statusTarget} onClose={closeStatusModal} />
    </>
  )
}

export default AdminUser
