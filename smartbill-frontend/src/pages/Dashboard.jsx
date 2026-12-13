import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  TrendingUp,
  Receipt,
  Package,
  Users,
  AlertTriangle,
  CircleDollarSign,
  ShoppingCart,
  Plus,
  ArrowRight,
  RefreshCw,
  UserPlus,
  History,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { reportService, settingsService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { LoadingSpinner, EmptyState } from '../components/common/LoadingSpinner';
import { StockBadge, Badge } from '../components/common/Badge';

export default function Dashboard() {
  const [summary, setSummary] = useState(null);
  const [dailySales, setDailySales] = useState([]);
  const [categorySales, setCategorySales] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState({});
  const { isAdmin } = useAuth();
  const { isDark } = useTheme();
  const navigate = useNavigate();

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const [sumRes, dailyRes, catRes, topRes, setRes] = await Promise.all([
        reportService.getDashboard(),
        reportService.getDailySales(7),
        reportService.getCategorySales(),
        reportService.getTopProducts(5),
        settingsService.getPublic(),
      ]);

      if (sumRes.data) setSummary(sumRes.data);
      if (dailyRes.data) setDailySales(dailyRes.data);
      if (catRes.data) setCategorySales(catRes.data);
      if (topRes.data) setTopProducts(topRes.data);
      if (setRes.data) setSettings(setRes.data);
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading && !summary) {
    return <LoadingSpinner text="Loading retail dashboard..." size="lg" />;
  }

  const statCards = [
    {
      title: "Today's Sales",
      value: `₹${Number(summary?.todaySales || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
      subtitle: `Month: ₹${Number(summary?.monthlySales || 0).toLocaleString('en-IN')}`,
      icon: TrendingUp,
      color: 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400',
    },
    {
      title: 'Total Bills',
      value: summary?.totalBills || 0,
      subtitle: `Week: ₹${Number(summary?.weeklySales || 0).toLocaleString('en-IN')}`,
      icon: Receipt,
      color: 'bg-blue-500/10 text-blue-600 dark:text-blue-400',
    },
    {
      title: 'Total Products',
      value: summary?.totalProducts || 0,
      subtitle: 'Active catalog SKUs',
      icon: Package,
      color: 'bg-neutral-500/10 text-neutral-800 dark:text-neutral-200',
    },
    {
      title: 'Total Customers',
      value: summary?.totalCustomers || 0,
      subtitle: 'Registered profiles',
      icon: Users,
      color: 'bg-indigo-500/10 text-indigo-600 dark:text-indigo-400',
    },
    {
      title: 'Low Stock Items',
      value: summary?.lowStockCount || 0,
      subtitle: 'Needs replenishment',
      icon: AlertTriangle,
      color:
        summary?.lowStockCount > 0
          ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400'
          : 'bg-neutral-500/10 text-neutral-500',
    },
    ...(isAdmin
      ? [
          {
            title: 'Estimated Gross Profit',
            value: `₹${Number(summary?.estimatedGrossProfit || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}`,
            subtitle: 'Net Revenue - COGS (Excl. GST)',
            icon: CircleDollarSign,
            color: 'bg-purple-500/10 text-purple-600 dark:text-purple-400',
          },
        ]
      : []),
  ];

  const PIE_COLORS = isDark
    ? ['#f5f5f5', '#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#94a3b8']
    : ['#111111', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#64748b'];

  const barFill = isDark ? '#f5f5f5' : '#111111';
  const gridStroke = isDark ? '#262626' : '#f0f0f0';

  return (
    <div className="space-y-6">
      {/* Top Banner & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#111111] dark:text-white">
            {settings.shopName || 'SmartBill Retail Store'}
          </h2>
          <p className="text-xs text-[#737373] dark:text-neutral-400 mt-0.5">
            Real-time retail billing terminal, inventory movements &amp; sales analytics
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={() => navigate('/billing')}
            className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 shadow-sm transition-all"
          >
            <ShoppingCart className="h-4 w-4" />
            <span>Create New Bill</span>
          </button>

          <button
            onClick={() => navigate('/products')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Product</span>
          </button>

          <button
            onClick={() => navigate('/customers')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            <UserPlus className="h-3.5 w-3.5" />
            <span>Add Customer</span>
          </button>

          <button
            onClick={() => navigate('/history')}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 text-xs font-semibold hover:bg-neutral-100 dark:hover:bg-neutral-700 transition-colors"
          >
            <History className="h-3.5 w-3.5" />
            <span>Bill History</span>
          </button>

          <button
            onClick={fetchDashboardData}
            title="Refresh statistics"
            className="p-2 rounded-xl border border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Metric Cards Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {statCards.map((stat, i) => {
          const Icon = stat.icon;
          return (
            <div
              key={i}
              className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between hover:border-neutral-300 dark:hover:border-neutral-700 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-semibold text-neutral-500 dark:text-neutral-400">
                  {stat.title}
                </span>
                <div className={`p-1.5 rounded-lg ${stat.color}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
              </div>
              <div>
                <p className="text-lg font-black text-neutral-900 dark:text-white font-mono tracking-tight">
                  {stat.value}
                </p>
                <p className="text-[10px] text-neutral-400 dark:text-neutral-500 mt-0.5 truncate">
                  {stat.subtitle}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Last 7 Days Sales Trend</h3>
              <p className="text-[11px] text-neutral-500">Revenue per calendar day in INR (₹)</p>
            </div>
            <span className="text-xs font-semibold px-2 py-1 bg-neutral-100 dark:bg-neutral-800 rounded text-neutral-700 dark:text-neutral-300">
              Daily
            </span>
          </div>

          <div className="h-64 w-full">
            {dailySales.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={dailySales} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 10, fill: '#737373' }}
                    tickFormatter={(val) => val.slice(5)}
                  />
                  <YAxis tick={{ fontSize: 10, fill: '#737373' }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderColor: '#404040',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '11px',
                    }}
                    formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Revenue']}
                  />
                  <Bar dataKey="amount" fill={barFill} radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No sales data recorded" description="Start billing products to view trends" />
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between">
          <div>
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Category Sales Share</h3>
            <p className="text-[11px] text-neutral-500 mb-3">Revenue distribution by category</p>
          </div>

          <div className="h-56 w-full flex items-center justify-center">
            {categorySales.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categorySales}
                    dataKey="totalAmount"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={78}
                    paddingAngle={3}
                  >
                    {categorySales.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171717',
                      borderColor: '#404040',
                      borderRadius: '8px',
                      color: '#fff',
                      fontSize: '11px',
                    }}
                    formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Amount']}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-neutral-400">No category transactions yet</p>
            )}
          </div>
        </div>
      </div>

      {/* Bottom Section: Recent Transactions, Best Sellers & Low Stock Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-6">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Recent Transactions</h3>
                <p className="text-[11px] text-neutral-500">Latest completed shopping bills</p>
              </div>
              <button
                onClick={() => navigate('/history')}
                className="text-xs font-semibold text-neutral-600 dark:text-neutral-300 hover:text-black dark:hover:text-white flex items-center gap-1"
              >
                <span>View All</span>
                <ArrowRight className="h-3 w-3" />
              </button>
            </div>

            {summary?.recentBills && summary.recentBills.length > 0 ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 text-[11px] font-semibold text-neutral-500">
                      <th className="pb-2">Invoice #</th>
                      <th className="pb-2">Customer</th>
                      <th className="pb-2">Payment</th>
                      <th className="pb-2 text-right">Amount</th>
                      <th className="pb-2 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {summary.recentBills.map((b) => (
                      <tr
                        key={b.id}
                        onClick={() => navigate(`/history?search=${b.invoiceNumber}`)}
                        className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 cursor-pointer transition-colors"
                      >
                        <td className="py-2.5 font-mono font-bold text-neutral-900 dark:text-white">
                          {b.invoiceNumber}
                        </td>
                        <td className="py-2.5 text-neutral-700 dark:text-neutral-300">
                          {b.customerName || 'Walk-in'}
                        </td>
                        <td className="py-2.5 text-neutral-500">
                          <span className="font-semibold text-neutral-700 dark:text-neutral-300">
                            {b.paymentMethod}
                          </span>
                        </td>
                        <td className="py-2.5 text-right font-mono font-bold text-neutral-900 dark:text-white">
                          ₹{Number(b.grandTotal).toFixed(2)}
                        </td>
                        <td className="py-2.5 text-center">
                          <Badge variant="success" size="xs">PAID</Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="text-xs text-neutral-400 py-6 text-center">No transactions recorded yet</p>
            )}
          </div>

          {topProducts.length > 0 && (
            <div className="pt-4 border-t border-neutral-100 dark:border-neutral-800">
              <h4 className="text-xs font-bold text-neutral-900 dark:text-white mb-2.5">Best-Selling Products</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {topProducts.slice(0, 4).map((p, idx) => (
                  <div
                    key={p.productId}
                    className="flex items-center justify-between p-2.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/50 border border-neutral-200/70 dark:border-neutral-800 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-bold text-neutral-900 dark:text-white truncate">
                        #{idx + 1} {p.productName}
                      </p>
                      <p className="text-[10px] text-neutral-500 font-mono">{p.quantitySold} units sold</p>
                    </div>
                    <span className="font-mono font-bold text-neutral-900 dark:text-white">
                      ₹{Number(p.revenue).toFixed(0)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-amber-500" />
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Low Stock Alerts</h3>
              </div>
              <button
                onClick={() => navigate('/inventory')}
                className="text-xs font-semibold text-neutral-500 hover:text-black dark:hover:text-white"
              >
                Audit
              </button>
            </div>

            {summary?.lowStockProducts && summary.lowStockProducts.length > 0 ? (
              <div className="space-y-2.5">
                {summary.lowStockProducts.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60 text-xs"
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold text-neutral-900 dark:text-white truncate">{p.name}</p>
                      <p className="text-[10px] text-neutral-500">
                        {p.productId} • {p.categoryName}
                      </p>
                    </div>
                    <StockBadge stock={p.stock} minimumStock={p.minimumStock} />
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-neutral-400 py-6 text-center">All inventory stock levels are healthy</p>
            )}
          </div>

          <button
            onClick={() => navigate('/inventory')}
            className="w-full mt-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 transition-colors"
          >
            Manage Inventory &amp; Stock-In
          </button>
        </div>
      </div>
    </div>
  );
}
