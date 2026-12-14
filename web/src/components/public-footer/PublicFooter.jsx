import { Link } from 'react-router-dom'

const currentYear = new Date().getFullYear()

function PublicFooter() {
  return (
    <footer className="store-footer mt-auto py-4">
      <div className="container">
        <div className="d-flex flex-column flex-md-row align-items-center justify-content-between gap-3">
          <div>
            <Link
              to="/"
              className="store-footer-brand text-white text-decoration-none fw-semibold"
            >
              Shop Admin
            </Link>
            <p className="small text-white-50 mb-0 mt-1">
              Quality products, straightforward shopping.
            </p>
          </div>

          <nav
            className="d-flex flex-wrap justify-content-center gap-3 small"
            aria-label="Footer navigation"
          >
            <Link to="/" className="link-light text-decoration-none">
              Home
            </Link>
            <Link to="/cart" className="link-light text-decoration-none">
              Cart
            </Link>
            <Link to="/account" className="link-light text-decoration-none">
              My account
            </Link>
            <Link to="/login" className="link-light text-decoration-none">
              Admin login
            </Link>
          </nav>

          <p className="small text-white-50 mb-0">
            &copy; {currentYear} Shop Admin
          </p>
        </div>
      </div>
    </footer>
  )
}

export default PublicFooter
