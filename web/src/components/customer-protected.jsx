import { useSelector } from 'react-redux'
import { Navigate, useLocation } from 'react-router-dom'
import {
  selectCustomer,
  selectCustomerInitialized,
} from '../redux/slices/customer.slice'

function CustomerProtected({ children }) {
  const customer = useSelector(selectCustomer)
  const initialized = useSelector(selectCustomerInitialized)
  const location = useLocation()

  if (!initialized) {
    return (
      <main className="flex-grow-1 d-flex align-items-center justify-content-center py-5">
        <div className="text-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Checking your session...</span>
          </div>
          <p className="text-muted small mt-3 mb-0">
            Checking your session…
          </p>
        </div>
      </main>
    )
  }

  if (!customer) {
    const redirect = encodeURIComponent(
      `${location.pathname}${location.search}`,
    )

    return <Navigate to={`/account/login?redirect=${redirect}`} replace />
  }

  return children
}

export default CustomerProtected
