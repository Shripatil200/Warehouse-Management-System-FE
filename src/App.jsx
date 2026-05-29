import { BrowserRouter, Routes, Route } from "react-router-dom";

import Login from "./pages/Login";
import ForgotPassword from "./pages/ForgotPassword";
import CreateWarehouse from "./pages/CreateWarehouse";
import Welcome from "./pages/Welcome";
import ResetPassword from "./pages/ResetPassword";

import PrivateRoute from "./routes/PrivateRoute";
import DashboardLayout from "./layouts/DashboardLayout";
import DashboardIndex from "./routes/DashboardIndex";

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
          <Route index element={<DashboardIndex />} />

          {/* Sidebar Pages */}
          <Route path="analysis" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Analysis /></PrivateRoute>} />
          <Route path="warehouse" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Warehouse /></PrivateRoute>} />
          <Route path="users" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Users /></PrivateRoute>} />
          <Route path="inventory" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Inventory /></PrivateRoute>} />
          <Route path="orders" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Orders /></PrivateRoute>} />
          <Route path="purchase" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Purchase /></PrivateRoute>} />
          <Route path="consignments" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Consignments /></PrivateRoute>} />
          <Route path="tasks" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Tasks /></PrivateRoute>} />
          <Route path="reports" element={<PrivateRoute allowedRoles={["ADMIN", "MANAGER", "EMPLOYEE"]}><Reports /></PrivateRoute>} />
          <Route path="operator-console" element={<PrivateRoute allowedRoles={["OPERATOR"]}><OperatorConsole /></PrivateRoute>} />
        </Route>

      </Routes>
    </BrowserRouter>
  );
}

export default App;