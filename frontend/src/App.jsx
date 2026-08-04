import { Route, Routes } from 'react-router-dom'
import ProtectedRoute from './components/ProtectedRoute'
import MarketLayout from './components/MarketLayout'
import Login from './pages/Login'
import Signup from './pages/Signup'
import VendorSignup from './pages/VendorSignup'
import Home from './pages/Home'
import Products from './pages/Products'
import ProductDetail from './pages/ProductDetail'
import Storefront from './pages/Storefront'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Orders from './pages/Orders'
import OrderDetail from './pages/OrderDetail'
import Placeholder from './pages/Placeholder'
import VendorProducts from './pages/vendor/VendorProducts'
import VendorOrders from './pages/vendor/VendorOrders'
import VendorEarnings from './pages/vendor/VendorEarnings'
import VendorSettings from './pages/vendor/VendorSettings'
import AdminDashboard from './pages/admin/AdminDashboard'
import AdminVendors from './pages/admin/AdminVendors'
import AdminUsers from './pages/admin/AdminUsers'
import AdminPayouts from './pages/admin/AdminPayouts'
import AdminDisputes from './pages/admin/AdminDisputes'

export default function App() {
  return (
    <Routes>
      {/* Auth (no chrome) */}
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route path="/sell" element={<VendorSignup />} />

      {/* Public marketplace */}
      <Route element={<MarketLayout />}>
        <Route path="/" element={<Home />} />
        <Route path="/products" element={<Products />} />
        <Route path="/products/:slug" element={<ProductDetail />} />
        <Route path="/store/:id" element={<Storefront />} />

        {/* Customer shopping (login required) */}
        <Route element={<ProtectedRoute roles={['customer']} />}>
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
        </Route>
      </Route>

      {/* Vendor */}
      <Route element={<ProtectedRoute roles={['vendor']} />}>
        <Route path="/vendor" element={<VendorProducts />} />
        <Route path="/vendor/orders" element={<VendorOrders />} />
        <Route path="/vendor/earnings" element={<VendorEarnings />} />
        <Route path="/vendor/settings" element={<VendorSettings />} />
      </Route>

      {/* Admin */}
      <Route element={<ProtectedRoute roles={['admin']} />}>
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="/admin/vendors" element={<AdminVendors />} />
        <Route path="/admin/users" element={<AdminUsers />} />
        <Route path="/admin/payouts" element={<AdminPayouts />} />
        <Route path="/admin/disputes" element={<AdminDisputes />} />
      </Route>

      <Route path="*" element={<Placeholder title="Page not found" note="This route doesn't exist." />} />
    </Routes>
  )
}
