import React, { useState, useEffect } from 'react';
import {
  Download,
  CircleDollarSign,
  Award,
  CreditCard,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  LineChart,
  Line,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { reportService, billingService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

function toIsoDate(d) {
  return d.toISOString().slice(0, 10);
}

export default function Reports() {
  const [preset, setPreset] = useState('7D'); // 'TODAY', 'YESTERDAY', '7D', '30D', 'MONTH', 'CUSTOM'
  const [customStart, setCustomStart] = useState(toIsoDate(new Date(Date.now() - 6 * 86400000)));
  const [customEnd, setCustomEnd] = useState(toIsoDate(new Date()));

  const [dailyData, setDailyData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [paymentData, setPaymentData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [profitData, setProfitData] = useState(null);
  const [bills, setBills] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useAuth();
  const { isDark } = useTheme();
  const toast = useToast();

  const resolveRange = () => {
    const today = new Date();
    if (preset === 'TODAY') {
      const s = toIsoDate(today);
      return { days: 1, start: s, end: s };
    }
    if (preset === 'YESTERDAY') {
      const y = new Date(today.getTime() - 86400000);
      const s = toIsoDate(y);
      return { days: 1, start: s, end: s };
    }
    if (preset === '30D') return { days: 30, start: null, end: null };
    if (preset === 'MONTH') {
      const first = new Date(today.getFullYear(), today.getMonth(), 1);
      return { days: 30, start: toIsoDate(first), end: toIsoDate(today) };
    }
    if (preset === 'CUSTOM') {
      return { days: 7, start: customStart, end: customEnd };
    }
    return { days: 7, start: null, end: null };
  };

  const fetchReports = async () => {
    try {
      setLoading(true);
      const { days, start, end } = resolveRange();
      const [dailyRes, catRes, payRes, topRes, billRes] = await Promise.all([
        reportService.getDailySales(days, start, end),
        reportService.getCategorySales(),
        reportService.getPaymentMethods(),
        reportService.getTopProducts(8),
        billingService.getAll(),
      ]);

      if (dailyRes.data) setDailyData(dailyRes.data);
      if (catRes.data) setCategoryData(catRes.data);
      if (payRes.data) setPaymentData(payRes.data);
      if (topRes.data) setTopProducts(topRes.data);
      if (billRes.data) setBills(billRes.data);

      if (isAdmin) {
        const profitRes = await reportService.getGrossProfit();
        if (profitRes.data) setProfitData(profitRes.data);
      }
    } catch (err) {
      toast.error('Failed to load analytics reports');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReports();
  }, [preset, customStart, customEnd]);

  const handleExportCsv = () => {
    if (bills.length === 0) {
      toast.warning('No sales transactions available to export');
      return;
    }

    const headers = ['Invoice Number', 'Date', 'Customer', 'Payment Method', 'Subtotal', 'Discount', 'Taxable', 'GST', 'Grand Total', 'Status'];
    const rows = bills.map((b) => [
      b.invoiceNumber,
      `"${new Date(b.createdAt).toLocaleString('en-IN')}"`,
      `"${b.customerName || 'Walk-in'}"`,
      b.paymentMethod,
      b.subtotal,
      b.discountAmount,
      b.taxableAmount,
      b.interState ? b.igst : Number(b.cgst) + Number(b.sgst),
      b.grandTotal,
      b.paymentStatus,
    ]);

    const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `SmartBill_Sales_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    toast.success(`Exported ${bills.length} transactions to CSV`);
  };

  const totalPeriodSales = dailyData.reduce((acc, d) => acc + (d.amount || 0), 0);
  const totalPeriodBills = dailyData.reduce((acc, d) => acc + (d.billCount || 0), 0);
  const avgBillValue = totalPeriodBills > 0 ? totalPeriodSales / totalPeriodBills : 0;

  const PIE_COLORS = isDark
    ? ['#f5f5f5', '#38bdf8', '#34d399', '#fbbf24', '#a78bfa', '#f472b6', '#94a3b8']
    : ['#111111', '#2563eb', '#16a34a', '#d97706', '#7c3aed', '#db2777', '#64748b'];
  const lineStroke = isDark ? '#fafafa' : '#111111';
  const gridStroke = isDark ? '#262626' : '#f0f0f0';

  if (loading && dailyData.length === 0) {
    return <LoadingSpinner text="Generating retail sales analytics..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      {/* Top Banner & Export */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#111111] dark:text-white">
            Sales &amp; Analytics Reports
          </h2>
          <p className="text-xs text-[#737373] dark:text-neutral-400 mt-0.5">
            Audit store turnover, payment mix, category margins &amp; estimated gross profits
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap items-center bg-neutral-100 dark:bg-neutral-800 p-1 rounded-xl text-xs font-semibold">
            {[
              { label: 'Today', val: 'TODAY' },
              { label: 'Yesterday', val: 'YESTERDAY' },
              { label: '7 Days', val: '7D' },
              { label: '30 Days', val: '30D' },
              { label: 'This Month', val: 'MONTH' },
              { label: 'Custom', val: 'CUSTOM' },
            ].map((item) => (
              <button
                key={item.val}
                onClick={() => setPreset(item.val)}
                className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                  preset === item.val
                    ? 'bg-white dark:bg-[#111111] text-black dark:text-white shadow-sm'
                    : 'text-neutral-500 hover:text-black dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {preset === 'CUSTOM' && (
            <div className="flex items-center gap-1.5 text-xs">
              <input
                type="date"
                value={customStart}
                onChange={(e) => setCustomStart(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono"
              />
              <span className="text-neutral-400">to</span>
              <input
                type="date"
                value={customEnd}
                onChange={(e) => setCustomEnd(e.target.value)}
                className="px-2 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono"
              />
            </div>
          )}

          <button
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 shadow-sm transition-all"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Primary Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <p className="text-xs font-semibold text-neutral-500">Sales Turnover ({preset})</p>
          <p className="text-2xl font-black font-mono text-neutral-900 dark:text-white mt-1">
            ₹{totalPeriodSales.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
          </p>
          <p className="text-[10px] text-neutral-400 mt-0.5">Total across {totalPeriodBills} bills</p>
        </div>

        <div className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <p className="text-xs font-semibold text-neutral-500">Average Bill Value</p>
          <p className="text-2xl font-black font-mono text-neutral-900 dark:text-white mt-1">
            ₹{avgBillValue.toFixed(2)}
          </p>
          <p className="text-[10px] text-neutral-400 mt-0.5">Mean ticket size per checkout</p>
        </div>

        <div className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <p className="text-xs font-semibold text-neutral-500">Gross Margin Estimate</p>
          <p className="text-2xl font-black font-mono text-emerald-600 mt-1">
            {profitData ? `${profitData.overallProfitMarginPercent}%` : 'Admin Only'}
          </p>
          <p className="text-[10px] text-neutral-400 mt-0.5">
            {isAdmin ? 'Weighted monthly margin over COGS' : 'Restricted to Administrators'}
          </p>
        </div>
      </div>

      {/* Admin Profit Analysis Card */}
      {isAdmin && profitData && (
        <div className="bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm space-y-4">
          <div className="flex items-center justify-between border-b border-neutral-100 dark:border-neutral-800 pb-3">
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-emerald-500/10 text-emerald-600">
                <CircleDollarSign className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-neutral-900 dark:text-white">
                  Estimated Gross Profit Audit (Admin Exclusive)
                </h3>
                <p className="text-[11px] text-neutral-500">
                  Estimated Gross Profit = Net Sales Revenue (Excl. GST) − Cost of Goods Sold (Not net business profit)
                </p>
              </div>
            </div>
            <span className="px-2.5 py-1 rounded bg-neutral-100 dark:bg-neutral-800 text-[11px] font-bold text-neutral-700 dark:text-neutral-300">
              ESTIMATED GROSS PROFIT
            </span>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-1">
            <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-700/60">
              <span className="text-[11px] text-neutral-500 block font-medium">Net Revenue Today (Excl GST)</span>
              <span className="text-base font-bold font-mono text-neutral-900 dark:text-white">
                ₹{Number(profitData.netRevenueToday).toFixed(2)}
              </span>
            </div>

            <div className="p-3 bg-neutral-50 dark:bg-neutral-800/60 rounded-xl border border-neutral-200 dark:border-neutral-700/60">
              <span className="text-[11px] text-neutral-500 block font-medium">Cost of Goods Sold (Today)</span>
              <span className="text-base font-bold font-mono text-neutral-500">
                ₹{Number(profitData.cogsToday).toFixed(2)}
              </span>
            </div>

            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 rounded-xl border border-emerald-200 dark:border-emerald-800">
              <span className="text-[11px] text-emerald-700 dark:text-emerald-400 block font-semibold">
                Est. Gross Profit (Today)
              </span>
              <span className="text-lg font-black font-mono text-emerald-600 dark:text-emerald-400">
                ₹{Number(profitData.grossProfitToday).toFixed(2)}
              </span>
            </div>

            <div className="p-3 bg-purple-50 dark:bg-purple-950/40 rounded-xl border border-purple-200 dark:border-purple-800">
              <span className="text-[11px] text-purple-700 dark:text-purple-400 block font-semibold">
                Est. Gross Profit (This Month)
              </span>
              <span className="text-lg font-black font-mono text-purple-600 dark:text-purple-400">
                ₹{Number(profitData.grossProfitMonth).toFixed(2)}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Main Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Revenue Timeline</h3>
            <p className="text-[11px] text-neutral-500">Daily gross collection in INR (₹)</p>
          </div>

          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="date" tick={{ fontSize: 10, fill: '#737373' }} tickFormatter={(d) => d.slice(5)} />
                <YAxis tick={{ fontSize: 10, fill: '#737373' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171717',
                    borderColor: '#404040',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                  formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Sales']}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke={lineStroke}
                  strokeWidth={2.5}
                  dot={{ r: 4, fill: lineStroke }}
                  activeDot={{ r: 6 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="mb-4">
            <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Category Turnover Share</h3>
            <p className="text-[11px] text-neutral-500">Distribution by merchandise categories</p>
          </div>

          <div className="h-64 w-full flex items-center justify-center">
            {categoryData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    dataKey="totalAmount"
                    nameKey="categoryName"
                    cx="50%"
                    cy="50%"
                    innerRadius={45}
                    outerRadius={75}
                    paddingAngle={3}
                  >
                    {categoryData.map((e, idx) => (
                      <Cell key={idx} fill={PIE_COLORS[idx % PIE_COLORS.length]} />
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
                    formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Turnover']}
                  />
                  <Legend wrapperStyle={{ fontSize: '10px' }} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <p className="text-xs text-neutral-400">No category transactions available</p>
            )}
          </div>
        </div>
      </div>

      {/* Payment Method Breakdown & Top Products Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="h-4 w-4 text-neutral-700 dark:text-neutral-300" />
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Payment Method Breakdown</h3>
              <p className="text-[11px] text-neutral-500">Cash vs UPI vs Card collection share</p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3 mb-4">
            {paymentData.map((pm) => (
              <div
                key={pm.paymentMethod}
                className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60 text-xs"
              >
                <span className="font-bold text-neutral-500 block">{pm.paymentMethod}</span>
                <span className="text-sm font-black font-mono text-neutral-900 dark:text-white block mt-0.5">
                  ₹{Number(pm.totalAmount || 0).toFixed(0)}
                </span>
                <span className="text-[10px] text-neutral-400">{pm.count} bill(s)</span>
              </div>
            ))}
          </div>

          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={paymentData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={gridStroke} vertical={false} />
                <XAxis dataKey="paymentMethod" tick={{ fontSize: 11, fill: '#737373' }} />
                <YAxis tick={{ fontSize: 10, fill: '#737373' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171717',
                    borderColor: '#404040',
                    borderRadius: '8px',
                    color: '#fff',
                    fontSize: '11px',
                  }}
                  formatter={(val) => [`₹${Number(val).toFixed(2)}`, 'Total']}
                />
                <Bar dataKey="totalAmount" fill={lineStroke} radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
          <div className="flex items-center gap-2 mb-4">
            <Award className="h-5 w-5 text-amber-500" />
            <div>
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Top-Selling Merchandise</h3>
              <p className="text-[11px] text-neutral-500">Ranked by units sold &amp; revenue contribution</p>
            </div>
          </div>

          {topProducts.length === 0 ? (
            <p className="text-xs text-neutral-400 py-12 text-center">No product sales recorded yet</p>
          ) : (
            <div className="overflow-x-auto max-h-64 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 text-[10px] font-bold text-neutral-500 uppercase tracking-wider">
                    <th className="py-2 px-3">#</th>
                    <th className="py-2 px-3">Product</th>
                    <th className="py-2 px-3 text-center">Qty</th>
                    <th className="py-2 px-3 text-right">Revenue</th>
                    {isAdmin && <th className="py-2 px-3 text-right">Est. Profit</th>}
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {topProducts.map((p, idx) => (
                    <tr key={p.productId} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                      <td className="py-2 px-3 font-bold text-neutral-500">{idx + 1}</td>
                      <td className="py-2 px-3 font-bold text-neutral-900 dark:text-white">
                        {p.productName}
                        <span className="text-[10px] text-neutral-400 block font-mono font-normal">{p.productId}</span>
                      </td>
                      <td className="py-2 px-3 text-center font-mono font-bold">{p.quantitySold}</td>
                      <td className="py-2 px-3 text-right font-mono font-bold">₹{Number(p.revenue).toFixed(2)}</td>
                      {isAdmin && (
                        <td className="py-2 px-3 text-right font-mono font-bold text-emerald-600">
                          ₹{Number(p.profit).toFixed(2)}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
