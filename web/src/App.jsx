import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import PublicNavbar from './components/public-navbar/PublicNavbar';
import PublicFooter from './components/public-footer/PublicFooter';
import ScrollToTop from './components/scroll-to-top/ScrollToTop';
import CustomerBootstrap from './components/customer-bootstrap';
import CustomerProtected from './components/customer-protected';
import Home from './pages/home/Home';
import ProductDetails from './pages/product-details/ProductDetails';
import Cart from './pages/cart/Cart';
import Order from './pages/order/Order';
import Login from "./pages/login/Login"
import CustomerLogin from './pages/customer-login/CustomerLogin';
import CustomerDashboard from './pages/customer-dashboard/CustomerDashboard';
import CustomerOrders from './pages/customer-orders/CustomerOrders';
import CustomerOrderDetails from './pages/customer-order-details/CustomerOrderDetails';
import CustomerProfile from './pages/customer-profile/CustomerProfile';
import AdminNavbar from './components/admin-navbar/AdminNavbar';
import AdminDashboard from './pages/admin-dashboard/AdminDashboard';
import AdminProduct from './pages/admin-product/AdminProduct';
import AdminOrder from './pages/admin-order/AdminOrder';
import AdminUser from './pages/admin-user/AdminUser';
import AdminProtected from './components/admin-protected';
const App = () => {
  return <>

    <BrowserRouter>
      <ScrollToTop />
      <CustomerBootstrap />
      <Routes>
        <Route path='/' element={<> <PublicNavbar /> <Outlet /> <PublicFooter /> </>}>
          <Route index element={<Home />} />
          <Route path='products/:slug' element={<ProductDetails />} />
          <Route path='cart' element={<Cart />} />
          <Route path='order' element={<Order />} />
          <Route path='login' element={<Login />} />
          <Route path='account/login' element={<CustomerLogin />} />
          <Route path='account' element={<CustomerProtected> <CustomerDashboard /> </CustomerProtected>} />
          <Route path='account/orders' element={<CustomerProtected> <CustomerOrders /> </CustomerProtected>} />
          <Route path='account/orders/:id' element={<CustomerProtected> <CustomerOrderDetails /> </CustomerProtected>} />
          <Route path='account/profile' element={<CustomerProtected> <CustomerProfile /> </CustomerProtected>} />
        </Route>
        <Route path='/admin' element={<AdminProtected> <AdminNavbar /> <Outlet /> </AdminProtected>}>
          <Route index element={<AdminDashboard />} />
          <Route path='product' element={<AdminProduct />} />
          <Route path='orders' element={<AdminOrder />} />
          <Route path='users' element={<AdminUser />} />
        </Route>
        <Route path='*' element={<h1>Page Not Found</h1>} />
      </Routes>
      <ToastContainer
        position='top-right'
        autoClose={3000}
        closeOnClick
        pauseOnHover
        newestOnTop
      />
    </BrowserRouter>
  </>
}

export default App
