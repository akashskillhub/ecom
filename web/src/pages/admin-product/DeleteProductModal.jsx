import { useEffect, useRef, useState } from 'react'
import { toast } from 'react-toastify'
import { useRemoveProductMutation } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'

function DeleteProductModal({ product, onClose }) {
  const modalRef = useRef(null)
  const modalInstanceRef = useRef(null)
  const deletingRef = useRef(false)

  const [errorMessage, setErrorMessage] = useState('')
  const [removeProduct, { isLoading }] = useRemoveProductMutation()

  useEffect(() => {
    const modalElement = modalRef.current

    if (!modalElement || !window.bootstrap) {
      return undefined
    }

    const modal = window.bootstrap.Modal.getOrCreateInstance(modalElement)
    modalInstanceRef.current = modal

    const handleHidden = () => {
      setErrorMessage('')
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
    if (!product || !modalInstanceRef.current) {
      return
    }

    setErrorMessage('')
    modalInstanceRef.current.show()
  }, [product])

  const handleDelete = async () => {
    if (!product || deletingRef.current) {
      return
    }

    deletingRef.current = true

    try {
      await removeProduct(product.id).unwrap()
      toast.success('Product deleted successfully.')
      modalInstanceRef.current?.hide()
    } catch (error) {
      const message = getApiErrorMessage(
        error,
        'Unable to delete product. Please try again.',
      )

      setErrorMessage(message)
      toast.error(message)
    } finally {
      deletingRef.current = false
    }
  }

  return (
    <div
      className="modal fade"
      id="deleteProductModal"
      tabIndex={-1}
      aria-labelledby="delete-product-modal-title"
      aria-hidden="true"
      ref={modalRef}
    >
      <div className="modal-dialog modal-dialog-centered">
        <div className="modal-content">
          <div className="modal-header">
            <h2 className="modal-title fs-5" id="delete-product-modal-title">
              Delete Product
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
              You are about to delete{' '}
              <strong>{product?.name ?? 'this product'}</strong>.
            </p>
            <p className="text-muted mb-0">
              Are you sure you want to delete this product? This action cannot
              be undone.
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
              className="btn btn-danger"
              onClick={handleDelete}
              disabled={isLoading}
              aria-busy={isLoading}
            >
              {isLoading && (
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                ></span>
              )}
              {isLoading ? 'Deleting...' : 'Delete Product'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

export default DeleteProductModal
