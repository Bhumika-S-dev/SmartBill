import React, { useState, useEffect, useMemo } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  Receipt,
  Search,
  Download,
  Eye,
  CreditCard,
  Banknote,
  QrCode,
} from 'lucide-react';
import { billingService, settingsService } from '../services/api';
import { useToast } from '../context/ToastContext';
import InvoiceModal from '../components/invoice/InvoiceModal';
import Pagination from '../components/common/Pagination';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner, EmptyState } from '../components/common/LoadingSpinner';

export default function BillHistory() {
  const [searchParams] = useSearchParams();
  const [bills, setBills] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState(searchParams.get('search') || '');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [dateFilter, setDateFilter] = useState('ALL'); // 'ALL', 'TODAY', 'WEEK', 'MONTH'
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);

  // Modal
  const [selectedBill, setSelectedBill] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const fetchBills = async () => {
    try {
      setLoading(true);
      const [billRes, setRes] = await Promise.all([
        billingService.getAll(),
        settingsService.getPublic(),
      ]);
      if (billRes.data) setBills(billRes.data);
      if (setRes.data) setSettings(setRes.data);
    } catch (err) {
      toast.error('Failed to load bill history');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBills();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, paymentFilter, dateFilter, pageSize]);

  const openInvoiceView = (bill) => {
    setSelectedBill(bill);
    setIsModalOpen(true);
  };

  const handleDownloadDirect = async (invoiceNumber) => {
    try {
      await billingService.downloadPdf(invoiceNumber);
      toast.success(`Downloaded Invoice-${invoiceNumber}.pdf`);
    } catch (err) {
      toast.error(err.message || 'Failed to download PDF');
    }
  };

  const filteredBills = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(now.getTime() - 7 * 86400000);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const q = searchTerm.trim().toLowerCase();

    return bills.filter((b) => {
      const matchSearch =
        !q ||
        b.invoiceNumber.toLowerCase().includes(q) ||
        (b.customerName && b.customerName.toLowerCase().includes(q)) ||
        (b.customerPhone && b.customerPhone.includes(q));

      const matchPayment = paymentFilter === 'ALL' || b.paymentMethod === paymentFilter;

      let matchDate = true;
      if (dateFilter !== 'ALL' && b.createdAt) {
        const dt = new Date(b.createdAt);
        if (dateFilter === 'TODAY') matchDate = dt >= startOfToday;
        if (dateFilter === 'WEEK') matchDate = dt >= startOfWeek;
        if (dateFilter === 'MONTH') matchDate = dt >= startOfMonth;
      }

      return matchSearch && matchPayment && matchDate;
    });
  }, [bills, searchTerm, paymentFilter, dateFilter]);

  const paginatedBills = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBills.slice(start, start + pageSize);
  }, [filteredBills, currentPage, pageSize]);

  if (loading && bills.length === 0) {
    return <LoadingSpinner text="Loading sales invoice ledger..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#111111] dark:text-white">Bill &amp; Invoice History</h2>
          <p className="text-xs text-[#737373] dark:text-neutral-400 mt-0.5">
            Audit past shopping transactions, reprint receipts and download A4 tax invoice PDFs
          </p>
        </div>

        <div className="text-right">
          <span className="text-xs font-semibold text-neutral-500">Total Transactions:</span>
          <p className="text-lg font-bold font-mono text-neutral-900 dark:text-white">
            {bills.length} Invoices
          </p>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm text-xs">
        <div className="relative flex-1 min-w-[220px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by invoice # (e.g. INV-2026-0001) or customer name/phone..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 font-semibold text-neutral-700 dark:text-neutral-300 outline-none"
          >
            <option value="ALL">All Dates</option>
            <option value="TODAY">Today</option>
            <option value="WEEK">Last 7 Days</option>
            <option value="MONTH">This Month</option>
          </select>

          <div className="flex items-center gap-1">
            {['ALL', 'CASH', 'UPI', 'CARD'].map((m) => (
              <button
                key={m}
                onClick={() => setPaymentFilter(m)}
                className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors ${
                  paymentFilter === m
                    ? 'bg-neutral-900 dark:bg-white text-white dark:text-black shadow-sm'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200'
                }`}
              >
                {m === 'ALL' ? 'All' : m}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white dark:bg-[#171717] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
        {filteredBills.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="No invoices found"
            description="Generate a shopping bill from the POS terminal to populate this history."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Invoice #</th>
                    <th className="py-3 px-4">Date &amp; Time</th>
                    <th className="py-3 px-4">Customer</th>
                    <th className="py-3 px-4 text-center">Items</th>
                    <th className="py-3 px-4">Payment Method</th>
                    <th className="py-3 px-4 text-right">Grand Total</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {paginatedBills.map((b) => (
                    <tr key={b.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-neutral-900 dark:text-white">
                        {b.invoiceNumber}
                      </td>
                      <td className="py-3 px-4 text-neutral-500 font-mono">
                        {b.createdAt ? new Date(b.createdAt).toLocaleString('en-IN') : '—'}
                      </td>
                      <td className="py-3 px-4">
                        <span className="font-bold text-neutral-900 dark:text-white block">
                          {b.customerName || 'Walk-in Customer'}
                        </span>
                        {b.customerPhone && (
                          <span className="text-[10px] text-neutral-400 font-mono">{b.customerPhone}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-neutral-700 dark:text-neutral-300">
                        {b.items?.reduce((s, i) => s + i.quantity, 0) || 0}
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 font-semibold text-neutral-800 dark:text-neutral-200">
                          {b.paymentMethod === 'CASH' && <Banknote className="h-3.5 w-3.5 text-emerald-600" />}
                          {b.paymentMethod === 'UPI' && <QrCode className="h-3.5 w-3.5 text-blue-600" />}
                          {b.paymentMethod === 'CARD' && <CreditCard className="h-3.5 w-3.5 text-purple-600" />}
                          <span>{b.paymentMethod}</span>
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-extrabold text-neutral-900 dark:text-white">
                        ₹{Number(b.grandTotal).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <Badge variant="success" size="xs">PAID</Badge>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => openInvoiceView(b)}
                            className="flex items-center gap-1 px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 text-xs font-semibold text-neutral-700 dark:text-neutral-300 shadow-xs"
                            title="View & Print Invoice"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View</span>
                          </button>
                          <button
                            onClick={() => handleDownloadDirect(b.invoiceNumber)}
                            className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            title="Download A4 PDF"
                          >
                            <Download className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={currentPage}
              totalItems={filteredBills.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>

      <InvoiceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        bill={selectedBill}
        settings={settings}
      />
    </div>
  );
}
