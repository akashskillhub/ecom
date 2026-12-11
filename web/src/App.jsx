import { BrowserRouter, Routes, Route, Outlet } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import PublicNavbar from './components/public-navbar/PublicNavbar';
import Home from './pages/home/Home';
import Login from "./pages/login/Login"
import AdminNavbar from './components/admin-navbar/AdminNavbar';
import AdminDashboard from './pages/admin-dashboard/AdminDashboard';
import AdminProduct from './pages/admin-product/AdminProduct';
import AdminProtected from './components/admin-protected';
const App = () => {
  return <>

    <BrowserRouter>
      <Routes>
        <Route path='/' element={<> <PublicNavbar /> <Outlet /> </>}>
          <Route index element={<Home />} />
          <Route path='login' element={<Login />} />
        </Route>
        <Route path='/admin' element={<AdminProtected> <AdminNavbar /> <Outlet /> </AdminProtected>}>
          <Route index element={<AdminDashboard />} />
          <Route path='product' element={<AdminProduct />} />
          {/* <Route path='login' element={<Login />} /> */}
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