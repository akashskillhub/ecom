import { useEffect, useRef } from 'react'
import { useReadUserQuery } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'
import {
  formatDate,
  formatDateTime,
  getUserStatusMeta,
} from '../../utils/admin'

function DetailRow({ label, value }) {
  return (
    <div className="col-sm-6">
      <dt className="text-muted small fw-semibold mb-1">{label}</dt>
      <dd className="mb-3">{value || '—'}</dd>
    </div>
  )
}

function UserDetailsModal({ userId, onClose }) {
  const modalRef = useRef(null)
  const modalInstanceRef = useRef(null)
  const { data, error, isLoading, isFetching, isError, refetch } =
    useReadUserQuery(userId, { skip: !userId })

  useEffect(() => {
    const modalElement = modalRef.current

    if (!modalElement || !window.bootstrap) {
      return undefined
    }

    const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement)
    modalInstanceRef.current = modal

    const handleHidden = () => onClose()

    modalElement.addEventListener('hidden.bs.modal', handleHidden)

    return () => {
      modalElement.removeEventListener('hidden.bs.modal', handleHidden)
      modal.dispose()

      if (modalInstanceRef.current === modal) {
        modalInstanceRef.current = null
      }
    }
  }, [onClose])

  useEffect(() => {
    if (!userId || !modalInstanceRef.current) {
      return
    }

    modalInstanceRef.current.show()
  }, [userId])

  const user = data?.result
  const statusMeta = getUserStatusMeta(user?.status)

  return (
    <div
      className="modal fade"
      id="userDetailsModal"
      tabIndex={-1}
      aria-labelledby="user-details-modal-title"
      aria-hidden="true"
      ref={modalRef}
    >
      <div className="modal-dialog modal-lg modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5" id="user-details-modal-title">
              User Details
            </h2>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
            ></button>
          </div>

          <div className="modal-body">
            {isLoading ? (
              <div className="py-5 text-center">
                <div className="spinner-border text-primary" role="status">
                  <span className="visually-hidden">Loading user details...</span>
                </div>
                <p className="text-muted small mt-3 mb-0">
                  Loading user details...
                </p>
              </div>
            ) : isError ? (
              <div className="py-4 text-center">
                <div className="alert alert-danger" role="alert">
                  {getApiErrorMessage(
                    error,
                    'Unable to load user details. Please try again.',
                  )}
                </div>
                <button
                  type="button"
                  className="btn btn-outline-primary btn-sm"
                  onClick={() => refetch()}
                >
                  Try again
                </button>
              </div>
            ) : user ? (
              <>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-4">
                  <div>
                    <h3 className="h5 fw-semibold mb-1">{user.name}</h3>
                    <p className="text-muted small mb-0">
                      User ID #{user.id} · Registered{' '}
                      {formatDate(user.createdAt)}
                    </p>
                  </div>
                  <div className="d-flex align-items-center gap-2">
                    {isFetching && (
                      <span
                        className="spinner-border spinner-border-sm text-primary"
                        role="status"
                      >
                        <span className="visually-hidden">
                          Refreshing user details...
                        </span>
                      </span>
                    )}
                    <span className={`badge ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                  </div>
                </div>

                <h3 className="h6 fw-semibold mb-3">Contact information</h3>
                <dl className="row mb-2">
                  <DetailRow label="Email address" value={user.email} />
                  <DetailRow label="Mobile number" value={user.mobile} />
                  <DetailRow label="Gender" value={user.gender} />
                  <DetailRow
                    label="Registration date"
                    value={formatDateTime(user.createdAt)}
                  />
                </dl>

                <h3 className="h6 fw-semibold mb-3">Address</h3>
                <dl className="row mb-2">
                  <DetailRow label="Address" value={user.address} />
                  <DetailRow label="City" value={user.city} />
                  <DetailRow label="State" value={user.state} />
                  <DetailRow label="Pincode" value={user.pincode} />
                </dl>

                <h3 className="h6 fw-semibold mb-3">Order activity</h3>
                <dl className="row mb-0">
                  <DetailRow
                    label="Orders placed"
                    value={String(user.orderCount ?? 0)}
                  />
                  <DetailRow
                    label="Last order"
                    value={
                      user.lastOrderAt
                        ? formatDateTime(user.lastOrderAt)
                        : 'No orders yet'
                    }
                  />
                </dl>
              </>
            ) : null}
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              data-bs-dismiss="modal"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UserDetailsModal
