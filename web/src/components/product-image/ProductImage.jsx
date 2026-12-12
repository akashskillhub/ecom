import clsx from 'clsx'
import { useState } from 'react'

function ProductImage({ src, alt, className, imgClassName }) {
  const [failedSrc, setFailedSrc] = useState(null)
  const failed = Boolean(src) && failedSrc === src

  if (!src || failed) {
    return (
      <div
        className={clsx('product-image-fallback', className)}
        role="img"
        aria-label={
          alt ? `No product image available for ${alt}` : 'No product image'
        }
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="48"
          height="48"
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
      alt={alt || 'Product image'}
      loading="lazy"
      className={clsx('product-image', imgClassName, className)}
      onError={() => setFailedSrc(src)}
    />
  )
}

export default ProductImage
