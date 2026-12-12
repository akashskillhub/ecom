import { useEffect, useRef } from 'react'
import { useReadOrderQuery } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'
import {
  formatDateTime,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  getUserStatusMeta,
} from '../../utils/admin'
import { formatPrice } from '../../utils/product'

function DetailItem({ label, value }) {
  return (
    <div className="col-sm-6">
      <dt className="text-muted small fw-semibold mb-1">{label}</dt>
      <dd className="mb-3">{value || '—'}</dd>
    </div>
  )
}

function OrderDetailsModal({ orderId, onClose }) {
  const modalRef = useRef(null)
  const modalInstanceRef = useRef(null)
  const { data, error, isLoading, isFetching, isError, refetch } =
    useReadOrderQuery(orderId, { skip: !orderId })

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
    if (!orderId || !modalInstanceRef.current) {
      return
    }

    modalInstanceRef.current.show()
  }, [orderId])

  const order = data?.result
  const statusMeta = getOrderStatusMeta(order?.status)
  const paymentMeta = getPaymentStatusMeta(order?.payment?.status)

  return (
    <div
      className="modal fade"
      id="orderDetailsModal"
      tabIndex={-1}
      aria-labelledby="order-details-modal-title"
      aria-hidden="true"
      ref={modalRef}
    >
      <div className="modal-dialog modal-xl modal-dialog-scrollable">
        <div className="modal-content">
          <div className="modal-header">
            <div className="d-flex flex-wrap align-items-center gap-2">
              <h2 className="modal-title fs-5" id="order-details-modal-title">
                Order Details
              </h2>
              {order && (
                <span className="badge text-bg-dark">
                  {order.orderNumber}
                </span>
              )}
            </div>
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
                  <span className="visually-hidden">
                    Loading order details...
                  </span>
                </div>
                <p className="text-muted small mt-3 mb-0">
                  Loading order details...
                </p>
              </div>
            ) : isError ? (
              <div className="py-4 text-center">
                <div className="alert alert-danger" role="alert">
                  {getApiErrorMessage(
                    error,
                    'Unable to load order details. Please try again.',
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
            ) : order ? (
              <>
                <div className="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-3">
                  <p className="text-muted small mb-0">
                    Placed {formatDateTime(order.createdAt)}
                  </p>
                  <div className="d-flex align-items-center gap-2">
                    {isFetching && (
                      <span
                        className="spinner-border spinner-border-sm text-primary"
                        role="status"
                      >
                        <span className="visually-hidden">
                          Refreshing order details...
                        </span>
                      </span>
                    )}
                    <span className={`badge ${statusMeta.className}`}>
                      {statusMeta.label}
                    </span>
                    <span className={`badge ${paymentMeta.className}`}>
                      Payment: {paymentMeta.label}
                    </span>
                  </div>
                </div>

                <div className="row g-4">
                  <div className="col-lg-6">
                    <h3 className="h6 fw-semibold mb-3">Customer</h3>
                    <dl className="row mb-2">
                      <DetailItem label="Name" value={order.customer.name} />
                      <DetailItem label="Email" value={order.customer.email} />
                      <DetailItem label="Mobile" value={order.customer.mobile} />
                      <DetailItem
                        label="Account status"
                        value={
                          order.customer.accountStatus
                            ? getUserStatusMeta(order.customer.accountStatus)
                                .label
                            : null
                        }
                      />
                    </dl>
                  </div>

                  <div className="col-lg-6">
                    <h3 className="h6 fw-semibold mb-3">Shipping address</h3>
                    <dl className="row mb-2">
                      <DetailItem
                        label="Address"
                        value={order.shippingAddress.address}
                      />
                      <DetailItem
                        label="City"
                        value={order.shippingAddress.city}
                      />
                      <DetailItem
                        label="State"
                        value={order.shippingAddress.state}
                      />
                      <DetailItem
                        label="Pincode"
                        value={order.shippingAddress.pincode}
                      />
                    </dl>
                  </div>
                </div>

                <h3 className="h6 fw-semibold mb-3">Ordered items</h3>
                <div className="table-responsive mb-4">
                  <table className="table table-sm align-middle mb-0">
                    <thead className="table-light">
                      <tr>
                        <th scope="col">Product</th>
                        <th scope="col" className="text-end">
                          Unit Price
                        </th>
                        <th scope="col" className="text-end">
                          Qty
                        </th>
                        <th scope="col" className="text-end">
                          Discount
                        </th>
                        <th scope="col" className="text-end">
                          Line Total
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.length === 0 ? (
                        <tr>
                          <td colSpan="5" className="text-center text-muted py-3">
                            No item records found for this order.
                          </td>
                        </tr>
                      ) : (
                        order.items.map((item) => (
                          <tr key={item.id}>
                            <td>
                              <span className="d-block fw-semibold">
                                {item.name}
                              </span>
                              {item.originalPrice &&
                                item.originalPrice > item.unitPrice && (
                                  <span className="small text-muted">
                                    MRP {formatPrice(item.originalPrice)}
                                  </span>
                                )}
                            </td>
                            <td className="text-end text-nowrap">
                              {formatPrice(item.unitPrice)}
                            </td>
                            <td className="text-end">{item.qty}</td>
                            <td className="text-end text-nowrap">
                              {item.lineDiscount > 0
                                ? `− ${formatPrice(item.lineDiscount)}`
                                : '—'}
                            </td>
                            <td className="text-end text-nowrap fw-semibold">
                              {formatPrice(item.lineTotal)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="row g-4">
                  <div className="col-lg-6">
                    <h3 className="h6 fw-semibold mb-3">Payment information</h3>
                    <div className="alert alert-secondary mb-0" role="status">
                      No payment method or transaction reference is recorded
                      for this order.
                    </div>
                  </div>

                  <div className="col-lg-6">
                    <h3 className="h6 fw-semibold mb-3">Order total</h3>
                    <dl className="mb-0">
                      <div className="d-flex justify-content-between py-1">
                        <dt className="fw-normal text-muted">Subtotal</dt>
                        <dd className="mb-0">
                          {formatPrice(order.totals.subtotal)}
                        </dd>
                      </div>
                      <div className="d-flex justify-content-between py-1">
                        <dt className="fw-normal text-muted">Discount</dt>
                        <dd className="mb-0">
                          {order.totals.discount > 0
                            ? `− ${formatPrice(order.totals.discount)}`
                            : formatPrice(0)}
                        </dd>
                      </div>
                      <div className="d-flex justify-content-between py-1">
                        <dt className="fw-normal text-muted">Shipping</dt>
                        <dd className="mb-0">
                          {formatPrice(order.totals.shipping)}
                        </dd>
                      </div>
                      <div className="d-flex justify-content-between py-1">
                        <dt className="fw-normal text-muted">Tax</dt>
                        <dd className="mb-0">{formatPrice(order.totals.tax)}</dd>
                      </div>
                      <div className="d-flex justify-content-between border-top pt-2 mt-1">
                        <dt className="fw-semibold">Total</dt>
                        <dd className="mb-0 fw-semibold">
                          {formatPrice(order.totals.total)}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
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

export default OrderDetailsModal
