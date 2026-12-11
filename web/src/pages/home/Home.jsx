import { Link } from 'react-router-dom'

function Home() {
  return (
    <main className="flex-grow-1 d-flex align-items-center py-5">
      <div className="container">
        <div className="row justify-content-center">
          <div className="col-lg-8 col-xl-6">
            <div className="card border-0 shadow-sm text-center">
              <div className="card-body p-4 p-md-5">
                <h1 className="display-6 fw-bold mb-3">E-Commerce Admin</h1>
                <p className="lead text-muted mb-4">
                  Manage your products, orders, and customers from one place.
                </p>
                <Link className="btn btn-primary btn-lg px-4" to="/login">
                  Admin Login
                </Link>
              </div>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default Home
