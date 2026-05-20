import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import Layout from "./components/Layout";

import Landing from "./pages/Landing";
import Login from "./pages/Login";

import Dashboard from "./pages/Dashboard";
import Farmers from "./pages/Farmers";
import Farms from "./pages/Farms";
import Crops from "./pages/Crops";
import Markets from "./pages/Markets";
import Requests from "./pages/Requests";
import Transactions from "./pages/Transactions";
import Backup from "./pages/Backup";

import BuyerDashboard from "./pages/BuyerDashboard";
import BrowseCrops from "./pages/BrowseCrops";
import MyRequests from "./pages/MyRequests";

function Protected({ children, role }) {
  const { user } = useAuth();

  if (!user) return <Navigate to="/login" replace />;

  if (role && user.role !== role) {
    return <Navigate to={user.role === "ADMIN" ? "/admin" : "/buyer"} replace />;
  }

  return children;
}

function HomeRedirect() {
  const { user } = useAuth();

  if (!user) return <Landing />;

  return <Navigate to={user.role === "ADMIN" ? "/admin" : "/buyer"} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomeRedirect />} />
        <Route path="/login" element={<Login />} />

        <Route
          path="/admin"
          element={
            <Protected role="ADMIN">
              <Layout />
            </Protected>
          }
        >
          <Route index element={<Dashboard />} />
          <Route path="farmers" element={<Farmers />} />
          <Route path="farms" element={<Farms />} />
          <Route path="crops" element={<Crops />} />
          <Route path="markets" element={<Markets />} />
          <Route path="requests" element={<Requests />} />
          <Route path="transactions" element={<Transactions />} />
          <Route path="backup" element={<Backup />} />
        </Route>

        <Route
          path="/buyer"
          element={
            <Protected role="BUYER">
              <Layout />
            </Protected>
          }
        >
          <Route index element={<BuyerDashboard />} />
          <Route path="browse" element={<BrowseCrops />} />
          <Route path="requests" element={<MyRequests />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}