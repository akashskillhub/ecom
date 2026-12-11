import { useCallback, useRef, useState } from 'react'
import { useReadProductQuery } from '../../redux/services/admin.service'
import { getApiErrorMessage } from '../../utils/api-error'
import DeleteProductModal from './DeleteProductModal'
import ProductFormModal from './ProductFormModal'

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

const formatPrice = (value) => {
  const price = Number(value)

  return Number.isFinite(price) ? priceFormatter.format(price) : '—'
}

function ProductThumbnail({ src, alt }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = failedSrc === src

  if (!src || failed) {
    return (
      <div
        className="bg-light border rounded d-flex align-items-center justify-content-center text-secondary"
        style={{ width: '48px', height: '48px' }}
        role="img"
        aria-label="No product image"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="20"
          height="20"
          fill="currentColor"
          viewBox="0 0 16 16"
          aria-hidden="true"
        >
          <path d="M6.002 5.5a1.5 1.5 0 1 1-3 0 1.5 1.5 0 0 1 3 0" />
          <path d="M1.5 2A1.5 1.5 0 0 0 0 3.5v9A1.5 1.5 0 0 0 1.5 14h13a1.5 1.5 0 0 0 1.5-1.5v-9A1.5 1.5 0 0 0 14.5 2zM1 3.5a.5.5 0 0 1 .5-.5h13a.5.5 0 0 1 .5.5v6.258l-2.82-2.82a.75.75 0 0 0-1.06 0L7.5 10.56 5.82 8.88a.75.75 0 0 0-1.06 0L1 12.638V3.5zm13 9.5H2.121l3.94-3.94 1.68 1.68a.75.75 0 0 0 1.06 0l3.2-3.2L15 10.56v2.44a.5.5 0 0 1-.5.5z" />
        </svg>
      </div>
    )
  }

  return (
    <img
      src={src}
      alt={alt}
      width="48"
      height="48"
      loading="lazy"
      className="rounded border object-fit-cover"
      onError={() => setFailedSrc(src)}
    />
  )
}

function AdminProduct() {
  const { data, error, isLoading, isFetching, isError, refetch } =
    useReadProductQuery()
  const formModalRef = useRef(null)
  const [deleteTarget, setDeleteTarget] = useState(null)

  const products = Array.isArray(data?.result) ? data.result : []
  const closeDeleteModal = useCallback(() => setDeleteTarget(null), [])

  const handleAddProduct = () => {
    formModalRef.current?.openCreate()
  }

  const handleEditProduct = (product) => {
    formModalRef.current?.openEdit(product)
  }

  const handleDeleteProduct = (product) => {
    setDeleteTarget(product)
  }

  return (
    <>
      <main className="flex-grow-1 container py-5">
        <div className="d-flex flex-column flex-sm-row align-items-sm-center justify-content-between gap-3 mb-4">
          <div>
            <h1 className="h3 fw-bold mb-1">Products</h1>
            <p className="text-muted mb-0">
              Manage the products available in your store.
            </p>
          </div>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAddProduct}
          >
            Add Product
          </button>
        </div>

        <div className="card border-0 shadow-sm">
          <div className="card-header bg-white d-flex flex-wrap align-items-center justify-content-between gap-2 py-3">
            <div className="d-flex align-items-center gap-2">
              <h2 className="h6 fw-semibold mb-0">All Products</h2>
              {isFetching && !isLoading && (
                <span
                  className="spinner-border spinner-border-sm text-primary"
                  role="status"
                >
                  <span className="visually-hidden">Refreshing products...</span>
                </span>
              )}
            </div>

            {!isLoading && !isError && (
              <span className="text-muted small">
                {products.length} {products.length === 1 ? 'product' : 'products'}
              </span>
            )}
          </div>

          {isLoading ? (
            <div className="card-body py-5 text-center">
              <div className="spinner-border text-primary" role="status">
                <span className="visually-hidden">Loading products...</span>
              </div>
              <p className="text-muted small mt-3 mb-0">Loading products...</p>
            </div>
          ) : isError ? (
            <div className="card-body py-5 text-center">
              <h2 className="h6 fw-semibold mb-2">Unable to load products</h2>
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
                <caption className="visually-hidden">Products</caption>
                <thead className="table-light">
                  <tr>
                    <th scope="col">Image</th>
                    <th scope="col">Name</th>
                    <th scope="col">Brand</th>
                    <th scope="col">Category</th>
                    <th scope="col">Price</th>
                    <th scope="col">Size</th>
                    <th scope="col">Color</th>
                    <th scope="col">Gender</th>
                    <th scope="col">Stock</th>
                    <th scope="col">Material</th>
                    <th scope="col">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {products.length === 0 ? (
                    <tr>
                      <td colSpan="11" className="py-5 text-center">
                        <h2 className="h6 fw-semibold mb-2">
                          No products available
                        </h2>
                        <p className="text-muted small mb-3">
                          Add your first product to start building your catalog.
                        </p>
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={handleAddProduct}
                        >
                          Add Product
                        </button>
                      </td>
                    </tr>
                  ) : (
                    products.map((product) => (
                      <tr key={product.id}>
                        <td>
                          <ProductThumbnail
                            src={product.images}
                            alt={product.name}
                          />
                        </td>
                        <td className="fw-semibold">{product.name}</td>
                        <td className="text-nowrap">{product.brand}</td>
                        <td className="text-nowrap">{product.category}</td>
                        <td className="text-nowrap">
                          {formatPrice(product.price)}
                        </td>
                        <td className="text-nowrap">{product.size}</td>
                        <td className="text-nowrap">{product.color}</td>
                        <td className="text-nowrap">{product.gender}</td>
                        <td className="text-nowrap">{product.stock}</td>
                        <td className="text-nowrap">{product.material}</td>
                        <td className="text-nowrap">
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-primary me-2"
                            onClick={() => handleEditProduct(product)}
                            aria-label={`Edit ${product.name}`}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-outline-danger"
                            onClick={() => handleDeleteProduct(product)}
                            aria-label={`Delete ${product.name}`}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </main>

      <ProductFormModal ref={formModalRef} />
      <DeleteProductModal
        product={deleteTarget}
        onClose={closeDeleteModal}
      />
    </>
  )
}

export default AdminProduct
