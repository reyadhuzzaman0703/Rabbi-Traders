import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import DashboardLayout from "./layouts/DashboardLayout";
import MainLayout from "./layouts/MainLayout";
import AdminBestSellersPage from "./pages/admin/AdminBestSellersPage";
import AdminBrandDetailPage from "./pages/admin/AdminBrandDetailPage";
import AdminCategoriesPage from "./pages/admin/AdminCategoriesPage";
import AdminDashboardPage from "./pages/admin/AdminDashboardPage";
import AdminEnquiriesPage from "./pages/admin/AdminEnquiriesPage";
import AdminFinancialsPage from "./pages/admin/AdminFinancialsPage";
import AdminInventoryPage from "./pages/admin/AdminInventoryPage";
import AdminOrdersPage from "./pages/admin/AdminOrdersPage";
import AdminPaymentsPage from "./pages/admin/AdminPaymentsPage";
import AdminProductsPage from "./pages/admin/AdminProductsPage";
import AdminServicesPage from "./pages/admin/AdminServicesPage";
import AdminUsersPage from "./pages/admin/AdminUsersPage";
import CartPage from "./pages/CartPage";
import CheckoutPage from "./pages/CheckoutPage";
import HomePage from "./pages/HomePage";
import LabourDashboardPage from "./pages/labour/LabourDashboardPage";
import LoginPage from "./pages/LoginPage";
import OrderDetailPage from "./pages/OrderDetailPage";
import OrdersPage from "./pages/OrdersPage";
import ProductDetailPage from "./pages/ProductDetailPage";
import ProductsPage from "./pages/ProductsPage";
import ProfilePage from "./pages/ProfilePage";
import RegisterPage from "./pages/RegisterPage";
import ServicesPage from "./pages/ServicesPage";
import ProtectedRoute from "./routes/ProtectedRoute";

const ADMIN_LINKS = [
  { to: "/admin", label: "Overview", end: true },
  { to: "/admin/financials", label: "Profit & Revenue" },
  { to: "/admin/best-sellers", label: "Show Best Sell" },
  { to: "/admin/products", label: "Products" },
  { to: "/admin/categories", label: "Categories" },
  { to: "/admin/inventory", label: "Inventory" },
  { to: "/admin/orders", label: "Orders" },
  { to: "/admin/payments", label: "Payments" },
  { to: "/admin/users", label: "Users & Labour" },
  { to: "/admin/services", label: "Service Requests" },
  { to: "/admin/enquiries", label: "Enquiries" },
];

const LABOUR_LINKS = [
  { to: "/labour", label: "My Jobs & Profile", end: true },
];

function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Customer & Public Storefront */}
        <Route element={<MainLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/products" element={<ProductsPage />} />
          <Route path="/products/:idOrSlug" element={<ProductDetailPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />

          <Route
            path="/cart"
            element={
              <ProtectedRoute>
                <CartPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/checkout"
            element={
              <ProtectedRoute>
                <CheckoutPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders"
            element={
              <ProtectedRoute>
                <OrdersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/orders/:orderId"
            element={
              <ProtectedRoute>
                <OrderDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
        </Route>

        {/* Admin Dashboard */}
        <Route
          path="/admin"
          element={
            <ProtectedRoute allowedRoles={["admin"]}>
              <DashboardLayout title="Admin Dashboard" links={ADMIN_LINKS} />
            </ProtectedRoute>
          }
        >
          <Route index element={<AdminDashboardPage />} />
          <Route path="financials" element={<AdminFinancialsPage />} />
          <Route path="best-sellers" element={<AdminBestSellersPage />} />
          <Route path="brands/:brandName" element={<AdminBrandDetailPage />} />
          <Route path="products" element={<AdminProductsPage />} />
          <Route path="categories" element={<AdminCategoriesPage />} />
          <Route path="inventory" element={<AdminInventoryPage />} />
          <Route path="orders" element={<AdminOrdersPage />} />
          <Route path="payments" element={<AdminPaymentsPage />} />
          <Route path="users" element={<AdminUsersPage />} />
          <Route path="services" element={<AdminServicesPage />} />
          <Route path="enquiries" element={<AdminEnquiriesPage />} />
        </Route>

        {/* Labour / Installer Portal */}
        <Route
          path="/labour"
          element={
            <ProtectedRoute allowedRoles={["labour"]}>
              <DashboardLayout title="Installer Portal" links={LABOUR_LINKS} />
            </ProtectedRoute>
          }
        >
          <Route index element={<LabourDashboardPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
