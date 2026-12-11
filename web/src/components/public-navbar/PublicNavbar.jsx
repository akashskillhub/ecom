import clsx from 'clsx'
import { Link, NavLink } from 'react-router-dom'

function PublicNavbar() {
  return (
    <nav className="navbar navbar-expand navbar-dark bg-dark shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-semibold" to="/">
          Shop Admin
        </Link>

        <ul className="navbar-nav ms-auto">
          <li className="nav-item">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                clsx('nav-link', { active: isActive })
              }
            >
              Home
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                clsx('nav-link', { active: isActive })
              }
            >
              Login
            </NavLink>
          </li>
        </ul>
      </div>
    </nav>
  )
}

export default PublicNavbar
