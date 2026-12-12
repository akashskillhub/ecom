import clsx from 'clsx'
import { Link, NavLink } from 'react-router-dom'
import { useAdminLogoutMutation } from '../../redux/services/auth.service'
import { useSelector } from 'react-redux'

function AdminNavbar() {
  const [adminLogout] = useAdminLogoutMutation()
  const { user } = useSelector(state => state.auth) // useContext

  const closeNavbar = () => {
    const navbar = document.getElementById('adminNavbar')

    if (navbar?.classList.contains('show') && window.bootstrap) {
      window.bootstrap.Collapse.getOrCreateInstance(navbar).hide()
    }
  }

  return (
    <nav className="navbar navbar-expand-lg navbar-dark bg-primary shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-semibold" to="/admin">
          Admin Panel
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#adminNavbar"
          aria-controls="adminNavbar"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="adminNavbar">
          <ul className="navbar-nav ms-auto align-items-lg-center">
            <li className="nav-item">
              <NavLink
                to="/admin"
                end
                onClick={closeNavbar}
                className={({ isActive }) =>
                  clsx('nav-link', { active: isActive })
                }
              >
                Dashboard
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/admin/product"
                onClick={closeNavbar}
                className={({ isActive }) =>
                  clsx('nav-link', { active: isActive })
                }
              >
                Products
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/admin/orders"
                onClick={closeNavbar}
                className={({ isActive }) =>
                  clsx('nav-link', { active: isActive })
                }
              >
                Orders
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/admin/users"
                onClick={closeNavbar}
                className={({ isActive }) =>
                  clsx('nav-link', { active: isActive })
                }
              >
                Users
              </NavLink>
            </li>
            <li className="nav-item">
              <NavLink
                to="/"
                end
                onClick={closeNavbar}
                className={({ isActive }) =>
                  clsx('nav-link', { active: isActive })
                }
              >
                Storefront
              </NavLink>
            </li>
            <li className="nav-item ms-lg-2 mt-2 mt-lg-0">
              <div className="dropdown">
                <button
                  className="btn btn-light btn-sm dropdown-toggle"
                  type="button"
                  id="adminMenuButton"
                  data-bs-toggle="dropdown"
                  aria-expanded="false"
                >
                  {user && user.name}
                </button>
                <ul
                  className="dropdown-menu dropdown-menu-end"
                  aria-labelledby="adminMenuButton"
                >
                  <li>
                    <a className="dropdown-item" href="#">
                      Profile
                    </a>
                  </li>
                  <li>
                    <a className="dropdown-item" href="#">
                      Settings
                    </a>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => adminLogout()}
                      className="dropdown-item text-danger"
                    >
                      Logout
                    </button>
                  </li>
                </ul>
              </div>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  )
}

export default AdminNavbar
