import React, { useEffect, useMemo, useState } from "react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Area,
  AreaChart
} from "recharts";
import {
  Leaf,
  MapPin,
  PackageSearch,
  ShoppingBasket,
  Sprout,
  Store,
  Users
} from "lucide-react";
import toast from "react-hot-toast";
import api from "../utils/api";

const COLORS = {
  green: "#2f8f46",
  lightGreen: "#7fc96f",
  mint: "#a7e8bd",
  yellow: "#f2c94c",
  orange: "#f2994a",
  blue: "#4f8cff",
  purple: "#9b7cf6",
  red: "#eb5757",
  teal: "#27ae9e"
};

const STATUS_COLORS = {
  Pending: COLORS.orange,
  Approved: COLORS.green,
  Completed: COLORS.purple,
  Rejected: COLORS.red,
  Cancelled: "#8b8b8b"
};

function StatCard({ icon: Icon, label, value, helper, color }) {
  return (
    <div className="dashboard-stat-card">
      <div className="dashboard-stat-icon" style={{ background: `${color}22`, color }}>
        <Icon size={22} />
      </div>

      <div>
        <span>{label}</span>
        <strong>{value}</strong>
        <p>{helper}</p>
      </div>
    </div>
  );
}

export default function Dashboard() {
  const [farmers, setFarmers] = useState([]);
  const [farms, setFarms] = useState([]);
  const [crops, setCrops] = useState([]);
  const [markets, setMarkets] = useState([]);
  const [requests, setRequests] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [chartKey, setChartKey] = useState(Date.now());

  async function loadDashboard() {
    try {
      setLoading(true);

      const [
        farmersRes,
        farmsRes,
        cropsRes,
        marketsRes,
        requestsRes,
        transactionsRes
      ] = await Promise.all([
        api.get("/entities/Farmer"),
        api.get("/farms"),
        api.get("/entities/Crop"),
        api.get("/entities/Market"),
        api.get("/requests"),
        api.get("/transactions")
      ]);

      setFarmers(farmersRes.data || []);
      setFarms(farmsRes.data || []);
      setCrops(cropsRes.data || []);
      setMarkets(marketsRes.data || []);
      setRequests(requestsRes.data || []);
      setTransactions(transactionsRes.data || []);

      // forces graph animation every reload/refresh
      setChartKey(Date.now());
    } catch (error) {
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to load dashboard."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const cropProductionData = useMemo(() => {
    return crops.map((crop) => {
      let producerCount = 0;

      if (Array.isArray(crop.producers)) {
        producerCount = crop.producers.length;
      } else if (typeof crop.producers === "string" && crop.producers.trim()) {
        producerCount =
          crop.producers === "No farm linked yet"
            ? 0
            : crop.producers.split(",").filter(Boolean).length;
      }

      return {
        name: crop.name,
        farms: producerCount
      };
    });
  }, [crops]);

  const requestStatusData = useMemo(() => {
    const grouped = {};

    requests.forEach((request) => {
      const status = request.status || "Pending";
      grouped[status] = (grouped[status] || 0) + 1;
    });

    return Object.entries(grouped).map(([name, value]) => ({
      name,
      value,
      color: STATUS_COLORS[name] || COLORS.blue
    }));
  }, [requests]);

  const marketDemandData = useMemo(() => {
    const grouped = {};

    requests.forEach((request) => {
      const marketName = request.marketName || "Unknown Market";
      grouped[marketName] = (grouped[marketName] || 0) + 1;
    });

    return Object.entries(grouped).map(([name, requests]) => ({
      name,
      requests
    }));
  }, [requests]);

  const transactionTrendData = useMemo(() => {
    const grouped = {};

    transactions.forEach((transaction) => {
      const date = transaction.date || "No date";
      grouped[date] = (grouped[date] || 0) + 1;
    });

    return Object.entries(grouped)
      .map(([date, count]) => ({
        date,
        count
      }))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
  }, [transactions]);

  const completedTransactions = transactions.filter(
    (transaction) => transaction.status === "Completed" || transaction.source
  ).length;

  return (
    <section className="page-section dashboard-page">
      <div className="section-head">
        <div>
          <h2>Dashboard</h2>
          <p>Overview of your connected agriculture and food supply data.</p>
        </div>

        <button className="soft-btn" onClick={loadDashboard}>
          Refresh Dashboard
        </button>
      </div>

      {loading ? (
        <div className="empty-card">Loading dashboard...</div>
      ) : (
        <>
          <div className="dashboard-stat-grid">
            <StatCard
              icon={Users}
              label="Farmers"
              value={farmers.length}
              helper="Registered producers"
              color={COLORS.green}
            />

            <StatCard
              icon={MapPin}
              label="Farms"
              value={farms.length}
              helper="Production areas"
              color={COLORS.teal}
            />

            <StatCard
              icon={Leaf}
              label="Crops"
              value={crops.length}
              helper="Available products"
              color={COLORS.lightGreen}
            />

            <StatCard
              icon={Store}
              label="Markets"
              value={markets.length}
              helper="Buyers and outlets"
              color={COLORS.blue}
            />

            <StatCard
              icon={PackageSearch}
              label="Requests"
              value={requests.length}
              helper="Supply demand"
              color={COLORS.orange}
            />

            <StatCard
              icon={ShoppingBasket}
              label="Transactions"
              value={completedTransactions}
              helper="Supply records"
              color={COLORS.purple}
            />
          </div>

          <div className="dashboard-chart-grid">
            <div className="dashboard-chart-card wide">
              <div className="chart-title-row">
                <div>
                  <h3>Crop Production Links</h3>
                  <p>Number of farms connected to each crop.</p>
                </div>
                <Sprout size={22} />
              </div>

              <ResponsiveContainer width="100%" height={280} key={`crop-${chartKey}`}>
                <BarChart data={cropProductionData}>
                  <defs>
                    <linearGradient id="cropGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor={COLORS.green} stopOpacity={0.95} />
                      <stop offset="100%" stopColor={COLORS.lightGreen} stopOpacity={0.65} />
                    </linearGradient>
                  </defs>

                  <CartesianGrid strokeDasharray="3 3" stroke="#dbe8d8" />
                  <XAxis dataKey="name" tick={{ fill: "#5e6d62", fontSize: 12 }} />
                  <YAxis tick={{ fill: "#5e6d62", fontSize: 12 }} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 14, border: "1px solid #dcebd9" }} />
                  <Bar
                    dataKey="farms"
                    name="Producing farms"
                    fill="url(#cropGradient)"
                    radius={[12, 12, 0, 0]}
                    isAnimationActive
                    animationDuration={1200}
                    animationEasing="ease-out"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>

            <div className="dashboard-chart-card">
              <div className="chart-title-row">
                <div>
                  <h3>Request Status</h3>
                  <p>Current state of buyer supply requests.</p>
                </div>
                <PackageSearch size={22} />
              </div>

              <ResponsiveContainer width="100%" height={280} key={`status-${chartKey}`}>
                <PieChart>
                  <Pie
                    data={requestStatusData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={58}
                    outerRadius={95}
                    paddingAngle={4}
                    isAnimationActive
                    animationDuration={1200}
                    animationEasing="ease-out"
                    label
                  >
                    {requestStatusData.map((entry, index) => (
                      <Cell key={index} fill={entry.color} />
                    ))}
                  </Pie>

                  <Tooltip contentStyle={{ borderRadius: 14, border: "1px solid #dcebd9" }} />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="dashboard-chart-card full">
            <div className="chart-title-row">
              <div>
                <h3>Market Demand by Request Count</h3>
                <p>Which markets are requesting the most supply.</p>
              </div>
              <Store size={22} />
            </div>

            <ResponsiveContainer width="100%" height={300} key={`market-${chartKey}`}>
              <BarChart data={marketDemandData}>
                <defs>
                  <linearGradient id="marketGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor={COLORS.blue} stopOpacity={0.9} />
                    <stop offset="100%" stopColor={COLORS.teal} stopOpacity={0.75} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke="#dbe8d8" />
                <XAxis dataKey="name" tick={{ fill: "#5e6d62", fontSize: 12 }} />
                <YAxis tick={{ fill: "#5e6d62", fontSize: 12 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 14, border: "1px solid #dcebd9" }} />
                <Bar
                  dataKey="requests"
                  name="Requests"
                  fill="url(#marketGradient)"
                  radius={[12, 12, 0, 0]}
                  isAnimationActive
                  animationDuration={1300}
                  animationEasing="ease-out"
                />
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="dashboard-chart-card full">
            <div className="chart-title-row">
              <div>
                <h3>Transaction Activity</h3>
                <p>Transactions created over time.</p>
              </div>
              <ShoppingBasket size={22} />
            </div>

            <ResponsiveContainer width="100%" height={290} key={`trend-${chartKey}`}>
              <AreaChart data={transactionTrendData}>
                <defs>
                  <linearGradient id="transactionGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor={COLORS.purple} stopOpacity={0.55} />
                    <stop offset="100%" stopColor={COLORS.purple} stopOpacity={0.06} />
                  </linearGradient>
                </defs>

                <CartesianGrid strokeDasharray="3 3" stroke="#dbe8d8" />
                <XAxis dataKey="date" tick={{ fill: "#5e6d62", fontSize: 12 }} />
                <YAxis tick={{ fill: "#5e6d62", fontSize: 12 }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 14, border: "1px solid #dcebd9" }} />
                <Area
                  type="monotone"
                  dataKey="count"
                  name="Transactions"
                  stroke={COLORS.purple}
                  strokeWidth={3}
                  fill="url(#transactionGradient)"
                  isAnimationActive
                  animationDuration={1400}
                  animationEasing="ease-out"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </>
      )}
    </section>
  );
}
