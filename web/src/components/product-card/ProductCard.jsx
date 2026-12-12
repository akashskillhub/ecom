import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useAddToCartMutation } from '../../redux/services/public.service'
import { getApiErrorMessage } from '../../utils/api-error'
import {
  formatPrice,
  getDiscountPercentage,
  getProductSlug,
  getStockMeta,
} from '../../utils/product'
import ProductImage from '../product-image/ProductImage'

function ProductCard({ product }) {
  const [addToCart, { isLoading }] = useAddToCartMutation()
  const stockMeta = getStockMeta(product)
  const discount = getDiscountPercentage(product)
  const productPath = `/products/${encodeURIComponent(getProductSlug(product))}`

  const handleAddToCart = async () => {
    if (!product.inStock || isLoading) {
      return
    }

    try {
      await addToCart({ productId: product.id, qty: 1 }).unwrap()
      toast.success(`${product.name} added to cart.`)
    } catch (error) {
      toast.error(
        getApiErrorMessage(
          error,
          'Unable to add this product to your cart.',
        ),
      )
    }
  }

  return (
    <article className="card product-card border-0 shadow-sm h-100">
      <div className="product-card-media">
        <Link to={productPath} aria-label={`View ${product.name}`}>
          <ProductImage
            src={product.image}
            alt={product.name}
            className="h-100 w-100"
          />
        </Link>

        <div className="product-card-badges">
          {discount > 0 && (
            <span className="badge text-bg-danger">{discount}% off</span>
          )}
          {product.featured && (
            <span className="badge text-bg-dark">Featured</span>
          )}
        </div>
      </div>

      <div className="card-body d-flex flex-column p-3 p-lg-4">
        <div className="d-flex align-items-center justify-content-between gap-2 mb-2">
          <span className="text-muted small text-truncate">
            {product.category}
          </span>
          <span className={`badge ${stockMeta.className}`}>
            {stockMeta.label}
          </span>
        </div>

        <h3 className="h6 product-card-title mb-1">
          <Link to={productPath} className="text-decoration-none text-dark">
            {product.name}
          </Link>
        </h3>

        <p className="product-card-description text-muted small mb-3">
          {product.shortDescription}
        </p>

        <div className="mt-auto">
          <div className="d-flex flex-wrap align-items-baseline gap-2 mb-3">
            <span className="fs-5 fw-bold">{formatPrice(product.price)}</span>
            {product.originalPrice && (
              <span className="text-muted text-decoration-line-through small">
                {formatPrice(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="d-grid gap-2 d-sm-flex">
            <button
              type="button"
              className="btn btn-primary flex-grow-1"
              onClick={handleAddToCart}
              disabled={!product.inStock || isLoading}
              aria-busy={isLoading}
            >
              {isLoading && (
                <span
                  className="spinner-border spinner-border-sm me-2"
                  aria-hidden="true"
                ></span>
              )}
              {product.inStock ? 'Add to Cart' : 'Out of stock'}
            </button>
            <Link
              to={productPath}
              className="btn btn-outline-secondary flex-grow-1"
            >
              View Details
            </Link>
          </div>
        </div>
      </div>
    </article>
  )
}

export default ProductCard
