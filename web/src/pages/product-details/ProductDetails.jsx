import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import ProductCard from '../../components/product-card/ProductCard'
import ProductImage from '../../components/product-image/ProductImage'
import QuantityStepper from '../../components/quantity-stepper/QuantityStepper'
import {
  useAddToCartMutation,
  useGetProductQuery,
} from '../../redux/services/public.service'
import { getApiErrorMessage } from '../../utils/api-error'
import {
  formatPrice,
  getDiscountPercentage,
  getStockMeta,
} from '../../utils/product'

function ProductDetailsSkeleton() {
  return (
    <div className="container py-5">
      <div className="row g-5">
        <div className="col-lg-6">
          <div className="placeholder-glow">
            <div className="placeholder w-100 store-skeleton-media rounded-4"></div>
          </div>
          <div className="d-flex gap-2 mt-3">
            {Array.from({ length: 3 }, (_, index) => (
              <span
                key={index}
                className="placeholder rounded store-skeleton-thumb"
              ></span>
            ))}
          </div>
        </div>
        <div className="col-lg-6">
          <div className="placeholder-glow">
            <span className="placeholder col-4 mb-3"></span>
            <span className="placeholder col-10 d-block fs-1 mb-3"></span>
            <span className="placeholder col-8 d-block mb-2"></span>
            <span className="placeholder col-6 d-block mb-4"></span>
            <span className="placeholder col-3 d-block fs-4 mb-4"></span>
            <span className="placeholder col-12 d-block mb-2"></span>
            <span className="placeholder col-12 d-block mb-2"></span>
            <span className="placeholder col-9 d-block mb-4"></span>
            <span className="placeholder col-5 d-block py-3"></span>
          </div>
        </div>
      </div>
    </div>
  )
}

function ProductDetails() {
  const { slug } = useParams()
  const {
    data,
    isLoading,
    isError,
    error,
    refetch,
  } = useGetProductQuery(slug, { skip: !slug })
  const [addToCart, { isLoading: isAdding }] = useAddToCartMutation()

  const product = data?.result?.product
  const related = data?.result?.related ?? []
  const images =
    product?.images?.length > 0
      ? product.images
      : product?.image
        ? [product.image]
        : []

  const [selectedImage, setSelectedImage] = useState(0)
  const [quantity, setQuantity] = useState(1)

  useEffect(() => {
    setSelectedImage(0)
    setQuantity(1)
  }, [product?.id])

  if (isLoading) {
    return (
      <main className="flex-grow-1">
        <ProductDetailsSkeleton />
      </main>
    )
  }

  if (isError || !product) {
    const notFound = error?.status === 404

    return (
      <main className="flex-grow-1">
        <div className="container py-5">
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h1 className="h3 fw-bold mb-2">
                {notFound ? 'Product not found' : 'Unable to load product'}
              </h1>
              <p className="text-muted mb-4">
                {notFound
                  ? 'This product may have been removed or is no longer available.'
                  : getApiErrorMessage(
                      error,
                      'Please check your connection and try again.',
                    )}
              </p>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                {!notFound && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={() => refetch()}
                  >
                    Try again
                  </button>
                )}
                <Link to="/" className="btn btn-outline-secondary">
                  Back to products
                </Link>
              </div>
            </div>
          </div>
        </div>
      </main>
    )
  }

  const discount = getDiscountPercentage(product)
  const stockMeta = getStockMeta(product)
  const maxQuantity = Math.max(1, Math.min(product.stock, 99))
  const selectedImageSrc = images[selectedImage] || images[0] || null

  const handleAddToCart = async () => {
    if (!product.inStock || isAdding) {
      return
    }

    if (quantity > product.stock) {
      toast.error(`Only ${product.stock} item(s) available.`)
      return
    }

    try {
      await addToCart({ productId: product.id, qty: quantity }).unwrap()
      toast.success(
        `${quantity} × ${product.name} added to your cart.`,
      )
    } catch (addError) {
      toast.error(
        getApiErrorMessage(
          addError,
          'Unable to add this product to your cart.',
        ),
      )
    }
  }

  return (
    <main className="flex-grow-1">
      <div className="container py-4 py-lg-5">
        <nav aria-label="Breadcrumb" className="mb-4">
          <ol className="breadcrumb mb-0">
            <li className="breadcrumb-item">
              <Link to="/">Home</Link>
            </li>
            <li className="breadcrumb-item">
              <Link
                to={`/?category=${encodeURIComponent(product.category)}`}
              >
                {product.category}
              </Link>
            </li>
            <li className="breadcrumb-item active" aria-current="page">
              {product.name}
            </li>
          </ol>
        </nav>

        <div className="row g-4 g-lg-5">
          <div className="col-lg-6">
            <div className="store-gallery-main rounded-4 overflow-hidden bg-light border">
              <ProductImage
                src={selectedImageSrc}
                alt={product.name}
                className="h-100 w-100"
              />
            </div>

            {images.length > 1 && (
              <div
                className="d-flex flex-wrap gap-2 mt-3"
                aria-label="Product image gallery"
              >
                {images.map((image, index) => (
                  <button
                    key={`${image}-${index}`}
                    type="button"
                    className={`store-gallery-thumb rounded-3 overflow-hidden border bg-light p-0 ${
                      selectedImage === index ? 'border-primary' : ''
                    }`}
                    onClick={() => setSelectedImage(index)}
                    aria-label={`View image ${index + 1} of ${images.length}`}
                    aria-pressed={selectedImage === index}
                  >
                    <ProductImage
                      src={image}
                      alt={`${product.name} view ${index + 1}`}
                      className="h-100 w-100"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="col-lg-6">
            <div className="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span className="badge text-bg-light text-dark border">
                {product.category}
              </span>
              <span className={`badge ${stockMeta.className}`}>
                {stockMeta.label}
              </span>
              {product.featured && (
                <span className="badge text-bg-dark">Featured</span>
              )}
            </div>

            <h1 className="display-6 fw-bold mb-2">{product.name}</h1>
            <p className="text-muted mb-4">{product.shortDescription}</p>

            <div className="d-flex flex-wrap align-items-baseline gap-3 mb-4">
              <span className="display-6 fw-bold">
                {formatPrice(product.price)}
              </span>
              {product.originalPrice && (
                <span className="fs-5 text-muted text-decoration-line-through">
                  {formatPrice(product.originalPrice)}
                </span>
              )}
              {discount > 0 && (
                <span className="badge text-bg-danger fs-6">
                  {discount}% off
                </span>
              )}
            </div>

            <div className="card border-0 bg-light mb-4">
              <div className="card-body">
                <h2 className="h6 fw-semibold mb-2">Product description</h2>
                <p className="mb-0 store-description">
                  {product.description}
                </p>
              </div>
            </div>

            {product.attributes && (
              <dl className="row store-attributes small mb-4">
                <dt className="col-4 col-sm-3">Brand</dt>
                <dd className="col-8 col-sm-9">{product.attributes.brand}</dd>
                <dt className="col-4 col-sm-3">Material</dt>
                <dd className="col-8 col-sm-9">
                  {product.attributes.material}
                </dd>
                <dt className="col-4 col-sm-3">Colour</dt>
                <dd className="col-8 col-sm-9">{product.attributes.color}</dd>
                <dt className="col-4 col-sm-3">Size</dt>
                <dd className="col-8 col-sm-9">{product.attributes.size}</dd>
                <dt className="col-4 col-sm-3">Gender</dt>
                <dd className="col-8 col-sm-9">{product.attributes.gender}</dd>
              </dl>
            )}

            {!product.inStock ? (
              <div className="alert alert-warning" role="status">
                This product is currently out of stock. Check back soon or
                browse related products below.
              </div>
            ) : (
              <div className="d-flex flex-column flex-sm-row align-items-sm-end gap-3 mb-4">
                <div>
                  <label
                    htmlFor="product-quantity"
                    className="form-label fw-semibold"
                  >
                    Quantity
                  </label>
                  <QuantityStepper
                    id="product-quantity"
                    value={quantity}
                    onChange={setQuantity}
                    min={1}
                    max={maxQuantity}
                    disabled={isAdding}
                    label="Product quantity"
                  />
                  <div className="form-text">
                    {product.stock} available
                  </div>
                </div>

                <button
                  type="button"
                  className="btn btn-primary btn-lg flex-grow-1"
                  onClick={handleAddToCart}
                  disabled={isAdding || quantity > product.stock}
                  aria-busy={isAdding}
                >
                  {isAdding && (
                    <span
                      className="spinner-border spinner-border-sm me-2"
                      aria-hidden="true"
                    ></span>
                  )}
                  {isAdding ? 'Adding to cart…' : 'Add to Cart'}
                </button>
              </div>
            )}

            <div className="d-flex flex-wrap gap-2">
              <Link to="/cart" className="btn btn-outline-secondary">
                View cart
              </Link>
              <Link to="/" className="btn btn-link text-decoration-none">
                Continue shopping
              </Link>
            </div>
          </div>
        </div>

        {related.length > 0 && (
          <section className="mt-5 pt-4 border-top" aria-labelledby="related-heading">
            <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
              <div>
                <h2 id="related-heading" className="h4 fw-bold mb-1">
                  You may also like
                </h2>
                <p className="text-muted mb-0">
                  More products in {product.category}.
                </p>
              </div>
            </div>

            <div className="row g-4">
              {related.map((item) => (
                <div
                  key={item.id}
                  className="col-12 col-sm-6 col-lg-4 col-xl-3"
                >
                  <ProductCard product={item} />
                </div>
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  )
}

export default ProductDetails
