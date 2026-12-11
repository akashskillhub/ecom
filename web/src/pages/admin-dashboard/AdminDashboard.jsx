function AdminDashboard() {
  return (
    <main className="flex-grow-1 container py-5">
      <div className="mb-4">
        <h1 className="h3 fw-bold mb-1">Admin Dashboard</h1>
        <p className="text-muted mb-0">
          Welcome back! Here is an overview of your store.
        </p>
      </div>

      <div className="row g-4">
        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted text-uppercase small fw-semibold mb-2">
                Products
              </p>
              <p className="display-6 fw-bold mb-0">0</p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted text-uppercase small fw-semibold mb-2">
                Orders
              </p>
              <p className="display-6 fw-bold mb-0">0</p>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted text-uppercase small fw-semibold mb-2">
                Customers
              </p>
              <p className="display-6 fw-bold mb-0">0</p>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default AdminDashboard
