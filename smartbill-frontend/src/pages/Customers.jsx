import React, { useState, useEffect, useMemo } from 'react';
import { Users, Plus, Search, Edit, Trash2, AlertCircle, Eye, Receipt, Phone, Mail, MapPin } from 'lucide-react';
import { customerService, settingsService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Pagination from '../components/common/Pagination';
import InvoiceModal from '../components/invoice/InvoiceModal';
import { Badge } from '../components/common/Badge';
import { LoadingSpinner, EmptyState } from '../components/common/LoadingSpinner';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(12);
  const { isAdmin } = useAuth();
  const toast = useToast();

  // Add/Edit Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState(null);
  const [formData, setFormData] = useState({ name: '', phone: '', email: '', address: '' });
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // History / Details Modal
  const [historyCustomer, setHistoryCustomer] = useState(null);
  const [customerBills, setCustomerBills] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [selectedBill, setSelectedBill] = useState(null);

  // Delete Confirm
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const fetchCustomers = async () => {
    try {
      setLoading(true);
      const [res, setRes] = await Promise.all([
        customerService.getAll({ search: searchTerm }),
        settingsService.getPublic(),
      ]);
      if (res.data) setCustomers(res.data);
      if (setRes.data) setSettings(setRes.data);
    } catch (err) {
      toast.error('Failed to load customer directory');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setCurrentPage(1);
    fetchCustomers();
  }, [searchTerm]);

  const openAddModal = () => {
    setEditingCustomer(null);
    setFormData({ name: '', phone: '', email: '', address: '' });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (cust) => {
    setEditingCustomer(cust);
    setFormData({
      name: cust.name,
      phone: cust.phone,
      email: cust.email || '',
      address: cust.address || '',
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openHistoryModal = async (cust) => {
    setHistoryCustomer(cust);
    setHistoryLoading(true);
    try {
      const res = await customerService.getBills(cust.customerId);
      setCustomerBills(res.data || []);
    } catch (err) {
      toast.error('Failed to fetch customer purchase history');
      setCustomerBills([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');

    if (!/^[0-9]{10}$/.test(formData.phone.trim())) {
      setErrorMsg('Please enter a valid 10-digit mobile number');
      return;
    }

    setSubmitting(true);
    try {
      if (editingCustomer) {
        await customerService.update(editingCustomer.id, formData);
        toast.success(`Updated customer '${formData.name}'`);
      } else {
        await customerService.create(formData);
        toast.success(`Registered customer '${formData.name}'`);
      }
      setIsModalOpen(false);
      fetchCustomers();
    } catch (err) {
      setErrorMsg(err.message || 'Operation failed');
    } finally {
      setSubmitting(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await customerService.delete(deleteTarget.id);
      toast.success(`Removed customer '${deleteTarget.name}'`);
      setDeleteTarget(null);
      fetchCustomers();
    } catch (err) {
      toast.error(err.message || 'Failed to delete customer');
    } finally {
      setDeleting(false);
    }
  };

  const paginatedCustomers = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return customers.slice(start, start + pageSize);
  }, [customers, currentPage, pageSize]);

  if (loading && customers.length === 0) {
    return <LoadingSpinner text="Loading customer profiles..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#111111] dark:text-white">
            Customer Directory <span className="text-xs font-mono text-neutral-400">({customers.length})</span>
          </h2>
          <p className="text-xs text-[#737373] dark:text-neutral-400 mt-0.5">
            Registered customer contact details, purchase history &amp; lifetime spend metrics
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 shadow-sm transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Customer</span>
        </button>
      </div>

      <div className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by customer name, phone number, or email..."
            className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs outline-none focus:ring-1 focus:ring-neutral-900"
          />
        </div>
      </div>

      <div className="bg-white dark:bg-[#171717] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
        {customers.length === 0 ? (
          <EmptyState
            icon={Users}
            title="No customers found"
            description="Register customers to track purchases and generate personalized invoices."
            action={
              <button
                onClick={openAddModal}
                className="px-3.5 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold"
              >
                Register Customer
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Customer ID</th>
                    <th className="py-3 px-4">Full Name</th>
                    <th className="py-3 px-4">Mobile</th>
                    <th className="py-3 px-4">Email Address</th>
                    <th className="py-3 px-4">Address</th>
                    <th className="py-3 px-4 text-right">Lifetime Purchases</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {paginatedCustomers.map((c) => (
                    <tr
                      key={c.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-neutral-900 dark:text-white">
                        {c.customerId}
                      </td>
                      <td className="py-3 px-4 font-bold text-neutral-900 dark:text-white">
                        {c.name}
                      </td>
                      <td className="py-3 px-4 text-neutral-700 dark:text-neutral-300 font-mono">
                        {c.phone}
                      </td>
                      <td className="py-3 px-4 text-neutral-500">{c.email || '—'}</td>
                      <td className="py-3 px-4 text-neutral-500 max-w-xs truncate">{c.address || '—'}</td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-neutral-900 dark:text-white">
                        ₹{Number(c.totalPurchases || 0).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => openHistoryModal(c)}
                            className="p-1.5 rounded text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            title="View Details & Purchase History"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => openEditModal(c)}
                            className="p-1.5 rounded text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            title="Edit Customer"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteTarget(c)}
                              className="p-1.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              title="Delete Customer"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={currentPage}
              totalItems={customers.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>

      {/* Add / Edit Customer Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingCustomer ? `Edit Customer: ${editingCustomer.customerId}` : 'Register New Customer'}
        maxWidth="max-w-md"
      >
        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Full Name *</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="e.g., Rajesh Kumar"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Mobile Phone (10 digits) *</label>
            <input
              type="tel"
              maxLength={10}
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
              placeholder="9876543210"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Email Address (Optional)</label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="customer@example.com"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Billing / Shipping Address (Optional)</label>
            <textarea
              rows={2}
              value={formData.address}
              onChange={(e) => setFormData({ ...formData, address: e.target.value })}
              placeholder="Street, locality, city, pincode..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div className="flex justify-end gap-2 pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="px-4 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 text-xs font-semibold text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-50 transition-all shadow-sm"
            >
              {submitting ? 'Saving...' : editingCustomer ? 'Update' : 'Register Customer'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Customer Purchase History Modal */}
      <Modal
        isOpen={!!historyCustomer}
        onClose={() => setHistoryCustomer(null)}
        title={historyCustomer ? `${historyCustomer.name} (${historyCustomer.customerId})` : ''}
        maxWidth="max-w-2xl"
      >
        {historyCustomer && (
          <div className="space-y-4 text-xs">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3.5 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60">
              <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300">
                <Phone className="h-3.5 w-3.5 text-neutral-400" />
                <span className="font-mono">{historyCustomer.phone}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-700 dark:text-neutral-300 truncate">
                <Mail className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
                <span className="truncate">{historyCustomer.email || '—'}</span>
              </div>
              <div className="flex items-center gap-2 text-neutral-900 dark:text-white font-bold">
                <span>Lifetime: ₹{Number(historyCustomer.totalPurchases || 0).toFixed(2)}</span>
              </div>
              {historyCustomer.address && (
                <div className="sm:col-span-3 flex items-center gap-2 text-neutral-500 pt-1 border-t border-neutral-200 dark:border-neutral-700">
                  <MapPin className="h-3.5 w-3.5 shrink-0" />
                  <span>{historyCustomer.address}</span>
                </div>
              )}
            </div>

            <div>
              <h4 className="font-bold text-neutral-900 dark:text-white mb-2 flex items-center gap-1.5">
                <Receipt className="h-4 w-4" />
                <span>Purchase History ({customerBills.length} Invoices)</span>
              </h4>

              {historyLoading ? (
                <LoadingSpinner text="Loading invoices..." />
              ) : customerBills.length === 0 ? (
                <p className="text-center text-neutral-400 py-8 border border-dashed border-neutral-200 dark:border-neutral-800 rounded-xl">
                  No purchases recorded for this customer yet.
                </p>
              ) : (
                <div className="max-h-64 overflow-y-auto border border-neutral-200 dark:border-neutral-800 rounded-xl">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="bg-neutral-50 dark:bg-neutral-800/40 border-b border-neutral-200 dark:border-neutral-800 text-[10px] font-bold text-neutral-500 uppercase">
                        <th className="py-2 px-3">Invoice #</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Method</th>
                        <th className="py-2 px-3 text-right">Total</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                      {customerBills.map((b) => (
                        <tr key={b.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40">
                          <td className="py-2 px-3 font-mono font-bold text-neutral-900 dark:text-white">
                            {b.invoiceNumber}
                          </td>
                          <td className="py-2 px-3 text-neutral-500 font-mono">
                            {b.createdAt ? new Date(b.createdAt).toLocaleDateString('en-IN') : '—'}
                          </td>
                          <td className="py-2 px-3">
                            <Badge variant="info" size="xs">{b.paymentMethod}</Badge>
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-bold">
                            ₹{Number(b.grandTotal).toFixed(2)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              onClick={() => setSelectedBill(b)}
                              className="px-2 py-1 rounded border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-100 dark:hover:bg-neutral-800 font-semibold"
                            >
                              View Invoice
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>

      <InvoiceModal
        isOpen={!!selectedBill}
        onClose={() => setSelectedBill(null)}
        bill={selectedBill}
        settings={settings}
      />

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete Customer"
        message={`Are you sure you want to delete '${deleteTarget?.name}'? Customers with existing invoice history cannot be deleted.`}
        confirmText="Delete Customer"
      />
    </div>
  );
}
