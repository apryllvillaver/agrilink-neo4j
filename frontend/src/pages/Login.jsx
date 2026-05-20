import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { Leaf, Lock, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Login() {
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);

  const { login } = useAuth();
  const navigate = useNavigate();

  async function submit(event) {
    event.preventDefault();
    setLoading(true);

    try {
      const user = await login(username, password);

      toast.success(`Welcome, ${user.name}!`);

      navigate(user.role === "ADMIN" ? "/admin" : "/buyer");
    } catch (error) {
      toast.error(error.message || "Login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login-page">
      <Link to="/" className="brand-inline floating">
        <Leaf />
        <span>AgriLink</span>
      </Link>

      <form className="login-card" onSubmit={submit}>
        <div className="login-icon">
          <Leaf size={28} />
        </div>

        <h1>Welcome back</h1>
        <p>Login to access your AgriLink workspace.</p>

        <label>
          <span>Username</span>

          <div className="input-icon">
            <User size={18} />
            <input
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              placeholder="Enter your username"
              autoComplete="username"
              required
            />
          </div>
        </label>

        <label>
          <span>Password</span>

          <div className="input-icon">
            <Lock size={18} />
            <input
              type="password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
          </div>
        </label>

        <button className="primary-btn full big" disabled={loading}>
          {loading ? "Logging in..." : "Login"}
        </button>
      </form>
    </div>
  );
}