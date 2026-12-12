import { formatPrice } from '../../utils/product'

function CartTotals({ summary, title = 'Order summary', children }) {
  const safeSummary = summary || {
    subtotal: 0,
    discount: 0,
    itemsTotal: 0,
    shipping: 0,
    tax: 0,
    total: 0,
  }

  return (
    <div className="card border-0 shadow-sm">
      <div className="card-body p-4">
        <h2 className="h5 fw-semibold mb-4">{title}</h2>

        <dl className="store-summary-list mb-0">
          <div className="store-summary-row">
            <dt>Subtotal</dt>
            <dd>{formatPrice(safeSummary.subtotal)}</dd>
          </div>

          {safeSummary.discount > 0 && (
            <div className="store-summary-row text-success">
              <dt>Discount</dt>
              <dd>−{formatPrice(safeSummary.discount)}</dd>
            </div>
          )}

          <div className="store-summary-row">
            <dt>Shipping</dt>
            <dd>
              {safeSummary.shipping > 0
                ? formatPrice(safeSummary.shipping)
                : 'Free'}
            </dd>
          </div>

          {safeSummary.tax > 0 && (
            <div className="store-summary-row">
              <dt>Tax</dt>
              <dd>{formatPrice(safeSummary.tax)}</dd>
            </div>
          )}

          <div className="store-summary-row store-summary-total">
            <dt>Total</dt>
            <dd>{formatPrice(safeSummary.total)}</dd>
          </div>
        </dl>

        {safeSummary.discount > 0 && (
          <p className="small text-success mt-3 mb-0">
            You save {formatPrice(safeSummary.discount)} on this order.
          </p>
        )}

        {children && <div className="mt-4">{children}</div>}
      </div>
    </div>
  )
}

export default CartTotals
