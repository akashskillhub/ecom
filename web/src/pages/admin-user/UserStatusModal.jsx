import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { useUpdateUserStatusMutation } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'

function UserStatusModal({ user, onClose }) {
  const modalRef = useRef(null)
  const modalInstanceRef = useRef(null)
  const submittingRef = useRef(false)

  const [errorMessage, setErrorMessage] = useState('')
  const [updateUserStatus, { isLoading }] = useUpdateUserStatusMutation()

  const isBlocked = user?.status === 'blocked'
  const nextStatus = isBlocked ? 'active' : 'blocked'
  const actionLabel = isBlocked ? 'Unblock' : 'Block'
  const busyLabel = isBlocked ? 'Unblocking...' : 'Blocking...'

  useEffect(() => {
    const modalElement = modalRef.current

    if (!modalElement || !window.bootstrap) {
      return undefined
    }

    const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement)
    modalInstanceRef.current = modal

    const handleHidden = () => {
      setErrorMessage('')
      submittingRef.current = false
      onClose()
    }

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
    if (!user || !modalInstanceRef.current) {
      return
    }

    modalInstanceRef.current.show()
  }, [user])

  const handleConfirm = async () => {
    if (!user || submittingRef.current) {
      return
    }

    submittingRef.current = true

    try {
      await updateUserStatus({ id: user.id, status: nextStatus }).unwrap()
      toast.success(
        isBlocked
          ? 'User unblocked successfully.'
          : 'User blocked successfully.',
      )
      modalInstanceRef.current?.hide()
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        `Unable to ${actionLabel.toLowerCase()} user. Please try again.`,
      )

      setErrorMessage(message)
      toast.error(message)
      submittingRef.current = false
    }
  }

  return (
    <div
      className="modal fade"
      id="userStatusModal"
      tabIndex={-1}
      aria-labelledby="user-status-modal-title"
      aria-hidden="true"
      ref={modalRef}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5" id="user-status-modal-title">
              {actionLabel} User
            </h2>
            <button
              type="button"
              className="btn-close"
              data-bs-dismiss="modal"
              aria-label="Close"
              disabled={isLoading}
            ></button>
          </div>

          <div className="modal-body">
            {errorMessage && (
              <div className="alert alert-danger py-2" role="alert">
                {errorMessage}
              </div>
            )}

            <p className="mb-2">
              You are about to {actionLabel.toLowerCase()}{' '}
              <strong>{user?.name ?? 'this user'}</strong>
              {user?.email ? ` (${user.email})` : ''}.
            </p>
            <p className="text-muted mb-0">
              {isBlocked
                ? 'The account will be able to use the store again. No user data is deleted.'
                : 'The account will be blocked from placing new orders. No user data is deleted.'}
            </p>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              data-bs-dismiss="modal"
              disabled={isLoading}
            >
              Cancel
            </button>
            <button
              type="button"
              className={`btn ${isBlocked ? 'btn-success' : 'btn-danger'}`}
              onClick={handleConfirm}
              disabled={isLoading}
              aria-busy={isLoading}
            >
              {isLoading && (
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                ></span>
              )}
              {isLoading ? busyLabel : `${actionLabel} User`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default UserStatusModal
