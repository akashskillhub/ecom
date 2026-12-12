import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { useUpdateOrderStatusMutation } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'
import { getOrderStatusMeta } from '../../utils/admin'

function OrderStatusModal({ order, onClose }) {
  const modalRef = useRef(null)
  const modalInstanceRef = useRef(null)
  const submittingRef = useRef(false)
  const transitions = order?.availableTransitions ?? []

  const [selectedStatus, setSelectedStatus] = useState(transitions[0] ?? '')
  const [errorMessage, setErrorMessage] = useState('')
  const [updateOrderStatus, { isLoading }] = useUpdateOrderStatusMutation()

  const currentMeta = getOrderStatusMeta(order?.status)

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
    if (!order || !modalInstanceRef.current) {
      return
    }

    modalInstanceRef.current.show()
  }, [order])

  const handleConfirm = async () => {
    if (!order || !selectedStatus || submittingRef.current) {
      return
    }

    submittingRef.current = true

    try {
      await updateOrderStatus({
        id: order.id,
        status: selectedStatus,
      }).unwrap()
      toast.success('Order status updated successfully.')
      modalInstanceRef.current?.hide()
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'Unable to update order status. Please try again.',
      )

      setErrorMessage(message)
      toast.error(message)
      submittingRef.current = false
    }
  }

  return (
    <div
      className="modal fade"
      id="orderStatusModal"
      tabIndex={-1}
      aria-labelledby="order-status-modal-title"
      aria-hidden="true"
      ref={modalRef}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5" id="order-status-modal-title">
              Update Order Status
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

            <p className="mb-3">
              Order <strong>{order?.orderNumber ?? '—'}</strong>
            </p>

            <div className="d-flex align-items-center gap-2 mb-3">
              <span className="text-muted small">Current status</span>
              <span className={`badge ${currentMeta.className}`}>
                {currentMeta.label}
              </span>
            </div>

            {transitions.length === 0 ? (
              <div className="alert alert-secondary mb-0" role="status">
                No further status transitions are available for this order.
              </div>
            ) : (
              <>
                <label htmlFor="order-status" className="form-label">
                  New status
                </label>
                <select
                  id="order-status"
                  className="form-select mb-3"
                  value={selectedStatus}
                  onChange={(event) => setSelectedStatus(event.target.value)}
                  disabled={isLoading}
                >
                  {transitions.map((status) => (
                    <option key={status} value={status}>
                      {getOrderStatusMeta(status).label}
                    </option>
                  ))}
                </select>

                <p className="text-muted small mb-0">
                  Change the status from{' '}
                  <strong>{currentMeta.label}</strong> to{' '}
                  <strong>{getOrderStatusMeta(selectedStatus).label}</strong>?
                  Payment status will not be changed.
                </p>
              </>
            )}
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
              className="btn btn-primary"
              onClick={handleConfirm}
              disabled={
                isLoading || transitions.length === 0 || !selectedStatus
              }
              aria-busy={isLoading}
            >
              {isLoading && (
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                ></span>
              )}
              {isLoading ? 'Updating...' : 'Confirm Update'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default OrderStatusModal
