import React, { useEffect, useState } from 'react'

function AdminDashboard() {
  const [productsCount, setProductsCount] = useState(0)
  const [ordersCount, setOrdersCount] = useState(0)
  const [customersCount, setCustomersCount] = useState(0)

  useEffect(() => {
    const fetchCounts = async () => {
      try {
        // Fetch product count
        const productRes = await fetch('http://localhost:5000/admin/product', {
          headers: { cookie: `token=${localStorage.getItem('admin_token') || ''}` }
        })
        if (productRes.ok) {
          const productBody = await productRes.json()
          setProductsCount(productBody.result?.length || 0)
        }
      } catch (e) {
        console.error('Failed to fetch product count', e)
      }

      try {
        const ordersRes = await fetch('http://localhost:5000/admin/orders?limit=1', {
          headers: { cookie: `token=${localStorage.getItem('admin_token') || ''}` }
        })
        if (ordersRes.ok) {
          const ordersBody = await ordersRes.json()
          setOrdersCount(ordersBody.result?.orders?.length || 0)
        }
      } catch (e) {
        console.error('Failed to fetch order count', e)
      }

      try {
        const homeRes = await fetch('http://localhost:5000/public/home?limit=100')
        if (homeRes.ok) {
          const homeBody = await homeRes.json()
          setCustomersCount(homeBody.result?.categories?.length || 0)
        }
      } catch (e) {
        console.error('Failed to fetch customer count', e)
      }
    }

    fetchCounts()
  }, [])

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
              <h1 className="display-6 fw-bold mb-0">{productsCount}</h1>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted text-uppercase small fw-semibold mb-2">
                Orders
              </p>
              <h1 className="display-6 fw-bold mb-0">{ordersCount}</h1>
            </div>
          </div>
        </div>
        <div className="col-md-4">
          <div className="card border-0 shadow-sm h-100">
            <div className="card-body">
              <p className="text-muted text-uppercase small fw-semibold mb-2">
                Customers
              </p>
              <h1 className="display-6 fw-bold mb-0">{customersCount}</h1>
            </div>
          </div>
        </div>
      </div>
    </main>
  )
}

export default AdminDashboard
