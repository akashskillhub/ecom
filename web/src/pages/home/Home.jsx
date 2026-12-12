import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import ProductCard from '../../components/product-card/ProductCard'
import ProductImage from '../../components/product-image/ProductImage'
import { useGetHomeQuery } from '../../redux/services/public.service'
import { getApiErrorMessage } from '../../utils/api-error'
import { getDiscountPercentage, getProductSlug } from '../../utils/product'

const PAGE_SIZE = 12
const SORT_OPTIONS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name-asc', label: 'Name: A to Z' },
]

function ProductCardSkeleton() {
  return (
    <div className="col-12 col-sm-6 col-lg-4 col-xl-3">
      <div className="card border-0 shadow-sm h-100">
        <div className="placeholder-glow">
          <div className="placeholder w-100 store-skeleton-media"></div>
        </div>
        <div className="card-body p-3 p-lg-4">
          <div className="placeholder-glow mb-2">
            <span className="placeholder col-5"></span>
          </div>
          <div className="placeholder-glow mb-2">
            <span className="placeholder col-10"></span>
          </div>
          <div className="placeholder-glow mb-4">
            <span className="placeholder col-7"></span>
          </div>
          <div className="placeholder-glow mb-2">
            <span className="placeholder col-4"></span>
          </div>
          <div className="d-grid gap-2 d-sm-flex">
            <span className="placeholder col-6 rounded py-2"></span>
            <span className="placeholder col-6 rounded py-2"></span>
          </div>
        </div>
      </div>
    </div>
  )
}

function Home() {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawPage = Number.parseInt(searchParams.get('page') || '1', 10)
  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1
  const category = searchParams.get('category') || ''
  const search = searchParams.get('search') || ''
  const requestedSort = searchParams.get('sort') || 'newest'
  const sort = SORT_OPTIONS.some((option) => option.value === requestedSort)
    ? requestedSort
    : 'newest'

  const { data, isLoading, isFetching, isError, error, refetch } =
    useGetHomeQuery({
      page,
      limit: PAGE_SIZE,
      category,
      search,
      sort,
    })

  const [searchInput, setSearchInput] = useState(search)

  useEffect(() => {
    setSearchInput(search)
  }, [search])

  const result = data?.result
  const products = result?.products ?? []
  const featured = result?.featured ?? []
  const categories = result?.categories ?? []
  const pagination = result?.pagination
  const total = pagination?.total ?? 0
  const totalPages = pagination?.totalPages ?? 0

  const updateFilter = (key, value) => {
    const next = new URLSearchParams(searchParams)

    if (value) {
      next.set(key, value)
    } else {
      next.delete(key)
    }

    next.delete('page')
    setSearchParams(next)
  }

  const updatePage = (nextPage) => {
    const next = new URLSearchParams(searchParams)

    if (nextPage <= 1) {
      next.delete('page')
    } else {
      next.set('page', String(nextPage))
    }

    setSearchParams(next)
    document.getElementById('products')?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    })
  }

  const clearFilters = () => {
    setSearchParams({})
  }

  const handleSearch = (event) => {
    event.preventDefault()
    updateFilter('search', searchInput.trim())
  }

  const hasFilters = Boolean(
    search || category || (sort && sort !== 'newest'),
  )
  const heading = search
    ? `Search results for “${search}”`
    : category
      ? `${category} products`
      : 'All products'

  return (
    <main className="flex-grow-1">
      <section className="store-hero">
        <div className="container py-5 py-lg-6">
          <div className="row align-items-center g-5">
            <div className="col-lg-7">
              <span className="badge rounded-pill text-bg-light text-dark fw-semibold">
                Shop the collection
              </span>
              <h1 className="display-4 fw-bold mt-3 mb-3">
                Find something you&apos;ll love.
              </h1>
              <p className="lead store-hero-copy mb-4">
                Browse the latest products in the store, check availability,
                and place your order in a few simple steps.
              </p>

              <div className="d-flex flex-wrap gap-2 mb-4">
                <a href="#products" className="btn btn-light btn-lg px-4">
                  Shop products
                </a>
                <Link to="/cart" className="btn btn-outline-light btn-lg px-4">
                  View cart
                </Link>
              </div>

              <p className="small store-hero-meta mb-0">
                {result ? (
                  <>
                    {total} {total === 1 ? 'product' : 'products'} across{' '}
                    {categories.length}{' '}
                    {categories.length === 1 ? 'category' : 'categories'}
                  </>
                ) : (
                  'Loading the latest products…'
                )}
              </p>
            </div>

            <div className="col-lg-5 d-none d-lg-block">
              <div className="store-hero-showcase">
                {featured[0] ? (
                  <Link
                    to={`/products/${encodeURIComponent(
                      getProductSlug(featured[0]),
                    )}`}
                    className="text-decoration-none"
                  >
                    <div className="ratio ratio-1x1 rounded-4 overflow-hidden bg-white">
                      <ProductImage
                        src={featured[0].image}
                        alt={featured[0].name}
                      />
                    </div>
                    <div className="mt-3 text-white">
                      <span className="small text-uppercase text-white-50">
                        Featured product
                      </span>
                      <p className="h5 fw-semibold mb-0 mt-1">
                        {featured[0].name}
                      </p>
                      {getDiscountPercentage(featured[0]) > 0 && (
                        <span className="badge text-bg-warning text-dark mt-2">
                          {getDiscountPercentage(featured[0])}% off
                        </span>
                      )}
                    </div>
                  </Link>
                ) : (
                  <div className="store-hero-art" aria-hidden="true">
                    <svg
                      xmlns="http://www.w3.org/2000/svg"
                      width="120"
                      height="120"
                      fill="currentColor"
                      viewBox="0 0 16 16"
                    >
                      <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V4h-5v-.5A2.5 2.5 0 0 1 8 1m3.5 3v-.5a3.5 3.5 0 1 0-7 0V4H1.5a.5.5 0 0 0-.5.5v9a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-9a.5.5 0 0 0-.5-.5zM2 5h12v8H2z" />
                    </svg>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {categories.length > 0 && (
        <section
          className="container py-4 py-lg-5"
          aria-labelledby="categories-heading"
        >
          <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
            <div>
              <h2 id="categories-heading" className="h4 fw-bold mb-1">
                Shop by category
              </h2>
              <p className="text-muted mb-0">
                Find what you need faster.
              </p>
            </div>
          </div>

          <div className="d-flex flex-wrap gap-2">
            <button
              type="button"
              className={clsx(
                'btn store-category-pill',
                category ? 'btn-outline-secondary' : 'btn-dark',
              )}
              onClick={() => updateFilter('category', '')}
              aria-pressed={!category}
            >
              All products
            </button>
            {categories.map((item) => (
              <button
                key={item.name}
                type="button"
                className={clsx(
                  'btn store-category-pill',
                  category === item.name
                    ? 'btn-dark'
                    : 'btn-outline-secondary',
                )}
                onClick={() =>
                  updateFilter(
                    'category',
                    category === item.name ? '' : item.name,
                  )
                }
                aria-pressed={category === item.name}
              >
                {item.name}
                <span className="badge text-bg-light text-dark ms-2">
                  {item.count}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}

      {featured.length > 0 && !search && !category && (
        <section
          className="container pb-4 pb-lg-5"
          aria-labelledby="featured-heading"
        >
          <div className="d-flex align-items-end justify-content-between gap-3 mb-3">
            <div>
              <h2 id="featured-heading" className="h4 fw-bold mb-1">
                Featured products
              </h2>
              <p className="text-muted mb-0">
                Hand-picked items from the collection.
              </p>
            </div>
            <Link
              to="/#products"
              className="btn btn-outline-secondary btn-sm"
            >
              View all
            </Link>
          </div>

          <div className="row g-4">
            {featured.slice(0, 4).map((item) => (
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

      <section
        className="container pb-5"
        id="products"
        aria-labelledby="products-heading"
      >
        <div className="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
          <div>
            <h2 id="products-heading" className="h4 fw-bold mb-1">
              {heading}
            </h2>
            <p className="text-muted mb-0" aria-live="polite">
              {isLoading
                ? 'Loading products…'
                : `${total} ${total === 1 ? 'product' : 'products'} found`}
              {isFetching && !isLoading && (
                <span
                  className="spinner-border spinner-border-sm text-primary ms-2"
                  role="status"
                >
                  <span className="visually-hidden">
                    Refreshing products…
                  </span>
                </span>
              )}
            </p>
          </div>

          <div className="d-flex flex-column flex-sm-row gap-2">
            <form
              className="d-flex"
              role="search"
              onSubmit={handleSearch}
            >
              <label htmlFor="home-search" className="visually-hidden">
                Search products
              </label>
              <input
                id="home-search"
                type="search"
                className="form-control"
                placeholder="Search products"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
              />
              <button
                type="submit"
                className="btn btn-outline-secondary ms-2"
              >
                Search
              </button>
            </form>

            <div className="d-flex align-items-center gap-2">
              <label htmlFor="product-sort" className="form-label mb-0 small">
                Sort
              </label>
              <select
                id="product-sort"
                className="form-select"
                value={sort}
                onChange={(event) =>
                  updateFilter('sort', event.target.value)
                }
              >
                {SORT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {hasFilters && (
              <button
                type="button"
                className="btn btn-link text-decoration-none"
                onClick={clearFilters}
              >
                Clear filters
              </button>
            )}
          </div>
        </div>

        {isError ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <h3 className="h5 fw-semibold mb-2">
                Unable to load products
              </h3>
              <p className="text-muted mb-3">
                {getApiErrorMessage(
                  error,
                  'Please check your connection and try again.',
                )}
              </p>
              <button
                type="button"
                className="btn btn-primary"
                onClick={() => refetch()}
              >
                Try again
              </button>
            </div>
          </div>
        ) : isLoading ? (
          <div className="row g-4">
            {Array.from({ length: 8 }, (_, index) => (
              <ProductCardSkeleton key={index} />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="card border-0 shadow-sm">
            <div className="card-body py-5 text-center">
              <div className="store-empty-icon mx-auto mb-3" aria-hidden="true">
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="42"
                  height="42"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                >
                  <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V4h-5v-.5A2.5 2.5 0 0 1 8 1m3.5 3v-.5a3.5 3.5 0 1 0-7 0V4H1.5a.5.5 0 0 0-.5.5v9a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-9a.5.5 0 0 0-.5-.5zM2 5h12v8H2z" />
                </svg>
              </div>
              <h3 className="h5 fw-semibold mb-2">No products found</h3>
              <p className="text-muted mb-3">
                {hasFilters
                  ? 'Try a different search or category.'
                  : 'The storefront does not have any products yet.'}
              </p>
              {hasFilters && (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={clearFilters}
                >
                  Clear filters
                </button>
              )}
            </div>
          </div>
        ) : (
          <>
            <div className="row g-4">
              {products.map((item) => (
                <div
                  key={item.id}
                  className="col-12 col-sm-6 col-lg-4 col-xl-3"
                >
                  <ProductCard product={item} />
                </div>
              ))}
            </div>

            {totalPages > 1 && (
              <nav
                className="d-flex flex-column flex-sm-row align-items-center justify-content-between gap-3 mt-4"
                aria-label="Product pagination"
              >
                <p className="text-muted small mb-0">
                  Page {pagination?.page ?? page} of {totalPages}
                </p>
                <ul className="pagination mb-0">
                  <li
                    className={clsx('page-item', {
                      disabled: !pagination?.hasPreviousPage,
                    })}
                  >
                    <button
                      type="button"
                      className="page-link"
                      onClick={() => updatePage(page - 1)}
                      disabled={!pagination?.hasPreviousPage}
                    >
                      Previous
                    </button>
                  </li>
                  <li
                    className={clsx('page-item', {
                      disabled: !pagination?.hasNextPage,
                    })}
                  >
                    <button
                      type="button"
                      className="page-link"
                      onClick={() => updatePage(page + 1)}
                      disabled={!pagination?.hasNextPage}
                    >
                      Next
                    </button>
                  </li>
                </ul>
              </nav>
            )}
          </>
        )}
      </section>
    </main>
  )
}

export default Home
