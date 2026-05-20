import React from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  BarChart3,
  DatabaseBackup,
  Home,
  Leaf,
  LogOut,
  MapPin,
  PackageSearch,
  ShoppingBasket,
  Sprout,
  Store,
  Users
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Layout() {
  const { user, logout, isAdmin } = useAuth();
  const navigate = useNavigate();

  const adminLinks = [
    ["Dashboard", "/admin", Home],
    ["Farmers", "/admin/farmers", Users],
    ["Farms", "/admin/farms", MapPin],
    ["Crops", "/admin/crops", Leaf],
    ["Markets", "/admin/markets", Store],
    ["Requests", "/admin/requests", PackageSearch],
    ["Transactions", "/admin/transactions", ShoppingBasket],
    ["Backup", "/admin/backup", DatabaseBackup]
  ];

  const buyerLinks = [
    ["Dashboard", "/buyer", Home],
    ["Browse Crops", "/buyer/browse", Sprout],
    ["My Requests", "/buyer/requests", PackageSearch]
  ];

  const links = isAdmin ? adminLinks : buyerLinks;

  function handleLogout() {
    logout();
    navigate("/login");
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand-block">
          <div className="brand-logo">
            <Leaf size={22} />
          </div>

          <div>
            <h2>AgriLink</h2>
            <p>Farm-to-market supply system</p>
          </div>
        </div>

        <nav className="nav-list">
          {links.map(([label, path, Icon]) => (
            <NavLink
              key={path}
              to={path}
              end={path === "/admin" || path === "/buyer"}
              className={({ isActive }) =>
                `nav-item ${isActive ? "active" : ""}`
              }
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-chip">
            <div className="avatar">{user?.name?.charAt(0) || "A"}</div>

            <div>
              <strong>{user?.name}</strong>
              <span>
                {user?.role === "ADMIN"
                  ? "Agriculture Officer"
                  : user?.marketName}
              </span>
            </div>
          </div>

          <button className="ghost-btn full" onClick={handleLogout}>
            <LogOut size={17} />
            Logout
          </button>
        </div>
      </aside>

      <main className="main-content">
        <div className="topbar">
          <div>
            <p className="eyebrow">Neo4j Agriculture and Food Systems</p>
            <h1>
              {isAdmin
                ? "Agriculture Officer Workspace"
                : "Market / Buyer Workspace"}
            </h1>
          </div>

          <div className="status-pill">
            <BarChart3 size={16} />
            Live prototype
          </div>
        </div>

        <Outlet />
      </main>
    </div>
  );
}