const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
})

export const formatPrice = (value) => {
  const price = Number(value)

  return Number.isFinite(price) ? priceFormatter.format(price) : '—'
}

export const getProductSlug = (product) =>
  product?.slug || String(product?.id ?? '')

export const getPrimaryImage = (product) =>
  product?.image || product?.images?.[0] || null

export const getDiscountPercentage = (product) => {
  const discount = Number(product?.discountPercentage)

  if (Number.isFinite(discount) && discount > 0) {
    return Math.round(discount)
  }

  const price = Number(product?.price)
  const originalPrice = Number(product?.originalPrice)

  if (
    Number.isFinite(price) &&
    Number.isFinite(originalPrice) &&
    originalPrice > price
  ) {
    return Math.round(((originalPrice - price) / originalPrice) * 100)
  }

  return 0
}

export const getStockMeta = (product) => {
  const stock = Math.max(0, Number(product?.stock) || 0)

  if (stock <= 0 || product?.inStock === false) {
    return { label: 'Out of stock', className: 'text-bg-danger' }
  }

  if (stock <= 5) {
    return {
      label: `Only ${stock} left`,
      className: 'text-bg-warning',
    }
  }

  return { label: 'In stock', className: 'text-bg-success' }
}
