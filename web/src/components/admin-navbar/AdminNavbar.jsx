import clsx from 'clsx'
import { Link, NavLink } from 'react-router-dom'
import { useAdminLogoutMutation } from '../../redux/services/auth.service'
import { useSelector } from 'react-redux'

function AdminNavbar() {
  const [adminLogout] = useAdminLogoutMutation()
  const { user } = useSelector(state => state.auth) // useContext
  return (
    <nav className="navbar navbar-expand navbar-dark bg-primary shadow-sm">
      <div className="container">
        <Link className="navbar-brand fw-semibold" to="/admin">
          Admin Panel
        </Link>

        <ul className="navbar-nav ms-auto">
          <li className="nav-item">
            <NavLink
              to="/admin"
              end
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
              className={({ isActive }) =>
                clsx('nav-link', { active: isActive })
              }
            >
              Products
            </NavLink>
          </li>
          <li className="nav-item">
            <NavLink
              to="/"
              className={({ isActive }) =>
                clsx('nav-link', { active: isActive })
              }
            >
              Storefront
            </NavLink>
          </li>
          <li>
            <div className="dropdown">
              <button className="btn btn-light dropdown-toggle" type="button" id="dropdownMenuButton1" data-bs-toggle="dropdown" >
                {user && user.name}
              </button>
              <ul className="dropdown-menu">
                <li><a className="dropdown-item" href="#">Profile</a></li>
                <li><a className="dropdown-item" href="#">Settings</a></li>
                <li><button onClick={adminLogout} className="dropdown-item text-danger">Logout</button></li>
              </ul>
            </div>
          </li>
        </ul>
      </div>
    </nav>
  )
}

export default AdminNavbar
