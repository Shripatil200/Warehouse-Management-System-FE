import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import CreateWarehouse from "./pages/CreateWarehouse";
import Welcome from "./pages/Welcome";
import ResetPassword from "./pages/ResetPassword";
import SupplierRegister from "./pages/SupplierRegister";

import PrivateRoute from "./routes/PrivateRoute";
import DashboardLayout from "./layouts/DashboardLayout";

// Dashboard Pages
import Analysis from "./pages/dashboard/Analysis";
import Warehouse from "./pages/dashboard/Warehouse";
import Users from "./pages/dashboard/Users";
import Inventory from "./pages/dashboard/Inventory";
import Orders from "./pages/dashboard/Orders";
import Purchase from "./pages/dashboard/Purchase";
import Consignments from "./pages/dashboard/Consignments";
import Tasks from "./pages/dashboard/Tasks";
import Reports from "./pages/dashboard/Reports";
import ProductMaster from "./pages/dashboard/ProductMaster";
import Catalog from "./pages/dashboard/Catalog";
import OperatorConsole from "./pages/dashboard/OperatorConsole";

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* ✅ PUBLIC ROUTES */}
        <Route path="/" element={<Welcome />} />
        <Route path="/create-warehouse" element={<CreateWarehouse />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPassword />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/supplier-register" element={<SupplierRegister />} />

        {/* 🔐 PROTECTED DASHBOARD */}
        <Route
          path="/dashboard"
          element={
            <PrivateRoute>
              <DashboardLayout />
            </PrivateRoute>
          }
        >
          {/* Default page */}
          <Route index element={<Analysis />} />

          {/* Sidebar Pages */}
          <Route path="analysis" element={<Analysis />} />
          <Route path="warehouse" element={<Warehouse />} />
          <Route path="users" element={<Users />} />
          <Route path="inventory" element={<Inventory />} />
          <Route path="orders" element={<Orders />} />
          <Route path="purchase" element={<Purchase />} />
          <Route path="consignments" element={<Consignments />} />
          <Route path="tasks" element={<Tasks />} />
          <Route path="reports" element={<Reports />} />
          <Route path="product-master" element={<ProductMaster />} />
          <Route path="catalog" element={<Catalog />} />
          <Route path="operator-console" element={<OperatorConsole />} />
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;