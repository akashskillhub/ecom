import clsx from 'clsx'
import { useEffect, useState } from 'react'
import { useSelector } from 'react-redux'
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { useGetCartQuery } from '../../redux/services/public.service'
import { useLogoutMutation } from '../../redux/services/customer.service'
import {
  selectCustomer,
  selectCustomerInitialized,
} from '../../redux/slices/customer.slice'

const CartIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="18"
    height="18"
    fill="currentColor"
    viewBox="0 0 16 16"
    aria-hidden="true"
  >
    <path d="M0 1.5A.5.5 0 0 1 .5 1H2a.5.5 0 0 1 .485.379L2.89 3H14.5a.5.5 0 0 1 .49.598l-1 5a.5.5 0 0 1-.465.401l-9.397.472L4.415 11H13a.5.5 0 0 1 0 1H4a.5.5 0 0 1-.491-.408L2.01 3.607 1.61 2H.5a.5.5 0 0 1-.5-.5M3.102 4l.84 4.479 9.144-.459L13.89 4zM5 12a2 2 0 1 0 0 4 2 2 0 0 0 0-4m7 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4M5 13a1 1 0 1 1 0 2 1 1 0 0 1 0-2m7 0a1 1 0 1 1 0 2 1 1 0 0 1 0-2" />
  </svg>
)

function CartLink({ count, labelVisible = false, onNavigate }) {
  const safeCount = Math.max(0, Number(count) || 0)

  return (
    <Link
      to="/cart"
      className="btn btn-outline-light btn-sm position-relative d-inline-flex align-items-center gap-2"
      aria-label={`Cart, ${safeCount} item${safeCount === 1 ? '' : 's'}`}
      onClick={onNavigate}
    >
      <CartIcon />
      {labelVisible && <span>Cart</span>}
      {safeCount > 0 && (
        <span className="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-warning text-dark">
          {safeCount > 99 ? '99+' : safeCount}
        </span>
      )}
    </Link>
  )
}

function PublicNavbar() {
  const { data: cartData } = useGetCartQuery()
  const location = useLocation()
  const navigate = useNavigate()
  const cartCount = cartData?.result?.summary?.itemCount ?? 0
  const customer = useSelector(selectCustomer)
  const customerInitialized = useSelector(selectCustomerInitialized)
  const [logout, { isLoading: isLoggingOut }] = useLogoutMutation()

  const searchFromUrl = new URLSearchParams(location.search).get('search') || ''
  const [searchTerm, setSearchTerm] = useState(searchFromUrl)

  useEffect(() => {
    setSearchTerm(searchFromUrl)
  }, [searchFromUrl])

  const closeNavbar = () => {
    const navbar = document.getElementById('publicNavbar')

    if (navbar?.classList.contains('show') && window.bootstrap) {
      window.bootstrap.Collapse.getOrCreateInstance(navbar).hide()
    }
  }

  const handleSearch = (event) => {
    event.preventDefault()
    const query = searchTerm.trim()

    closeNavbar()
    navigate(query ? `/?search=${encodeURIComponent(query)}` : '/')
  }

  const handleLogout = async () => {
    try {
      await logout().unwrap()
    } catch {
      // The API clear is idempotent; local state is cleared either way.
    } finally {
      closeNavbar()
      toast.success('Signed out successfully')
      navigate('/')
    }
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-dark shadow-sm sticky-top store-navbar">
      <div className="container">
        <Link className="navbar-brand store-brand" to="/">
          <span className="store-brand-mark" aria-hidden="true">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              fill="currentColor"
              viewBox="0 0 16 16"
            >
              <path d="M8 1a2.5 2.5 0 0 1 2.5 2.5V4h-5v-.5A2.5 2.5 0 0 1 8 1m3.5 3v-.5a3.5 3.5 0 1 0-7 0V4H1.5a.5.5 0 0 0-.5.5v9a.5.5 0 0 0 .5.5h13a.5.5 0 0 0 .5-.5v-9a.5.5 0 0 0-.5-.5zM2 5h12v8H2z" />
            </svg>
          </span>
          Shop Admin
        </Link>

        <div className="d-flex align-items-center gap-2 ms-auto d-lg-none">
          <CartLink count={cartCount} onNavigate={closeNavbar} />
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#publicNavbar"
            aria-controls="publicNavbar"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
        </div>

        <div className="collapse navbar-collapse" id="publicNavbar">
          <ul className="navbar-nav ms-lg-auto align-items-lg-center gap-lg-1">
            <li className="nav-item">
              <NavLink
                to="/"
                end
                onClick={closeNavbar}
                className={({ isActive }) =>
                  clsx('nav-link', { active: isActive })
                }
              >
                Home
              </NavLink>
            </li>
            <li className="nav-item">
              <Link
                to="/#products"
                className="nav-link"
                onClick={closeNavbar}
              >
                Shop
              </Link>
            </li>
            <li className="nav-item">
              <NavLink
                to="/login"
                onClick={closeNavbar}
                className={({ isActive }) =>
                  clsx('nav-link', { active: isActive })
                }
              >
                Admin
              </NavLink>
            </li>
            {customerInitialized && (
              <li className="nav-item dropdown">
                {customer ? (
                  <>
                    <button
                      type="button"
                      className="nav-link dropdown-toggle border-0 bg-transparent text-start"
                      data-bs-toggle="dropdown"
                      aria-expanded="false"
                    >
                      {customer.name ? customer.name.split(' ')[0] : 'Account'}
                    </button>
                    <ul className="dropdown-menu dropdown-menu-end shadow-sm">
                      <li>
                        <span className="dropdown-item-text small text-muted">
                          Signed in as
                          <strong className="d-block text-dark text-break">
                            {customer.email}
                          </strong>
                        </span>
                      </li>
                      <li>
                        <hr className="dropdown-divider" />
                      </li>
                      <li>
                        <Link
                          to="/account"
                          className="dropdown-item"
                          onClick={closeNavbar}
                        >
                          Dashboard
                        </Link>
                      </li>
                      <li>
                        <Link
                          to="/account/orders"
                          className="dropdown-item"
                          onClick={closeNavbar}
                        >
                          My orders
                        </Link>
                      </li>
                      <li>
                        <Link
                          to="/account/profile"
                          className="dropdown-item"
                          onClick={closeNavbar}
                        >
                          Profile
                        </Link>
                      </li>
                      <li>
                        <hr className="dropdown-divider" />
                      </li>
                      <li>
                        <button
                          type="button"
                          className="dropdown-item"
                          onClick={handleLogout}
                          disabled={isLoggingOut}
                        >
                          {isLoggingOut ? 'Signing out…' : 'Sign out'}
                        </button>
                      </li>
                    </ul>
                  </>
                ) : (
                  <NavLink
                    to="/account/login"
                    onClick={closeNavbar}
                    className={({ isActive }) =>
                      clsx('nav-link', { active: isActive })
                    }
                  >
                    Sign in
                  </NavLink>
                )}
              </li>
            )}
          </ul>

          <form
            className="store-nav-search ms-lg-3 my-3 my-lg-0"
            role="search"
            onSubmit={handleSearch}
          >
            <label htmlFor="store-nav-search" className="visually-hidden">
              Search products
            </label>
            <div className="input-group input-group-sm">
              <input
                id="store-nav-search"
                type="search"
                className="form-control"
                placeholder="Search products"
                value={searchTerm}
                onChange={(event) => setSearchTerm(event.target.value)}
              />
              <button
                type="submit"
                className="btn btn-outline-light"
                aria-label="Search"
              >
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="15"
                  height="15"
                  fill="currentColor"
                  viewBox="0 0 16 16"
                  aria-hidden="true"
                >
                  <path d="M11.742 10.344a6.5 6.5 0 1 0-1.397 1.398h-.001q.044.06.098.115l3.85 3.85a1 1 0 0 0 1.415-1.414l-3.85-3.85a1 1 0 0 0-.115-.1zM12 6.5a5.5 5.5 0 1 1-11 0 5.5 5.5 0 0 1 11 0" />
                </svg>
              </button>
            </div>
          </form>

          <div className="d-none d-lg-flex align-items-center ms-3">
            <CartLink count={cartCount} labelVisible />
          </div>
        </div>
      </div>
    </nav>
  )
}

export default PublicNavbar
