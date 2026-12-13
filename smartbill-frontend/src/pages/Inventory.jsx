import React, { useState, useEffect, useMemo } from 'react';
import {
  Boxes,
  Plus,
  Search,
  AlertTriangle,
  ArrowUpRight,
  ArrowDownRight,
  History,
  PackageCheck,
  PackageX,
  AlertCircle,
} from 'lucide-react';
import { inventoryService } from '../services/api';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import ProductImage from '../components/common/ProductImage';
import Pagination from '../components/common/Pagination';
import { StockBadge, Badge } from '../components/common/Badge';
import { LoadingSpinner, EmptyState } from '../components/common/LoadingSpinner';

export default function Inventory() {
  const [products, setProducts] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('stock');
  const toast = useToast();

  // Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [stockFilter, setStockFilter] = useState('ALL');
  const [stockPage, setStockPage] = useState(1);
  const [movPage, setMovPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  // Stock-In Modal
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [adjustQty, setAdjustQty] = useState('');
  const [adjustType, setAdjustType] = useState('RESTOCK');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const fetchInventoryData = async () => {
    try {
      setLoading(true);
      const [prodRes, movRes] = await Promise.all([
        inventoryService.getAll(),
        inventoryService.getMovements(),
      ]);
      if (prodRes.data) setProducts(prodRes.data);
      if (movRes.data) setMovements(movRes.data);
    } catch (err) {
      toast.error('Failed to load inventory data');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventoryData();
  }, []);

  useEffect(() => {
    setStockPage(1);
  }, [searchTerm, stockFilter, pageSize]);

  const openStockInModal = (p = null) => {
    setSelectedProduct(p || products[0] || null);
    setAdjustQty('10');
    setAdjustType('RESTOCK');
    setNotes('');
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleStockSubmit = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setErrorMsg('');
    setSubmitting(true);

    try {
      const qtyNumber = parseInt(adjustQty, 10);
      if (isNaN(qtyNumber) || qtyNumber === 0) {
        throw new Error('Please enter a non-zero adjustment quantity');
      }

      const finalQty = adjustType === 'RESTOCK' ? Math.abs(qtyNumber) : qtyNumber;

      await inventoryService.stockIn({
        productId: selectedProduct.productId,
        quantity: finalQty,
        movementType: adjustType,
        notes: notes.trim(),
      });

      toast.success(`Stock updated for '${selectedProduct.name}'`);
      setIsModalOpen(false);
      fetchInventoryData();
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update stock');
    } finally {
      setSubmitting(false);
    }
  };

  const metrics = useMemo(() => {
    const totalUnits = products.reduce((acc, p) => acc + (p.stock || 0), 0);
    const lowStock = products.filter((p) => p.stock > 0 && p.stock <= p.minimumStock).length;
    const outOfStock = products.filter((p) => p.stock <= 0).length;
    return { totalUnits, lowStock, outOfStock };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.productId.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q));

      let matchFilter = true;
      if (stockFilter === 'LOW') matchFilter = p.stock > 0 && p.stock <= p.minimumStock;
      if (stockFilter === 'OUT') matchFilter = p.stock <= 0;

      return matchSearch && matchFilter;
    });
  }, [products, searchTerm, stockFilter]);

  const paginatedStock = useMemo(() => {
    const start = (stockPage - 1) * pageSize;
    return filteredProducts.slice(start, start + pageSize);
  }, [filteredProducts, stockPage, pageSize]);

  const paginatedMovements = useMemo(() => {
    const start = (movPage - 1) * pageSize;
    return movements.slice(start, start + pageSize);
  }, [movements, movPage, pageSize]);

  if (loading && products.length === 0) {
    return <LoadingSpinner text="Loading inventory and stock logs..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#111111] dark:text-white">Inventory &amp; Stock Audit</h2>
          <p className="text-xs text-[#737373] dark:text-neutral-400 mt-0.5">
            Monitor real-time stock levels, replenishment movements &amp; audit logs
          </p>
        </div>

        <button
          onClick={() => openStockInModal()}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 shadow-sm transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>Stock In / Replenish</span>
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-neutral-500">Total Units in Stock</p>
            <p className="text-2xl font-black font-mono text-neutral-900 dark:text-white mt-1">
              {metrics.totalUnits.toLocaleString('en-IN')}
            </p>
          </div>
          <div className="p-2.5 rounded-xl bg-neutral-100 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300">
            <PackageCheck className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-neutral-500">Low Stock Products</p>
            <p className="text-2xl font-black font-mono text-amber-600 mt-1">{metrics.lowStock}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-amber-500/10 text-amber-600">
            <AlertTriangle className="h-5 w-5" />
          </div>
        </div>

        <div className="bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-neutral-500">Out of Stock Products</p>
            <p className="text-2xl font-black font-mono text-rose-600 mt-1">{metrics.outOfStock}</p>
          </div>
          <div className="p-2.5 rounded-xl bg-rose-500/10 text-rose-600">
            <PackageX className="h-5 w-5" />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 border-b border-neutral-200 dark:border-neutral-800 pb-2">
        <button
          onClick={() => setActiveTab('stock')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
            activeTab === 'stock'
              ? 'bg-[#111111] dark:bg-white text-white dark:text-black shadow-sm'
              : 'text-neutral-500 hover:text-black dark:hover:text-white'
          }`}
        >
          <Boxes className="h-4 w-4" />
          <span>Current Stock Levels ({products.length})</span>
        </button>

        <button
          onClick={() => setActiveTab('movements')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-colors ${
            activeTab === 'movements'
              ? 'bg-[#111111] dark:bg-white text-white dark:text-black shadow-sm'
              : 'text-neutral-500 hover:text-black dark:hover:text-white'
          }`}
        >
          <History className="h-4 w-4" />
          <span>Stock Movement Audit Logs ({movements.length})</span>
        </button>
      </div>

      {activeTab === 'stock' ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm text-xs">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search stock by product name, code or brand..."
                className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs outline-none focus:ring-1 focus:ring-neutral-900"
              />
            </div>

            <div className="flex items-center gap-1.5">
              {['ALL', 'LOW', 'OUT'].map((f) => (
                <button
                  key={f}
                  onClick={() => setStockFilter(f)}
                  className={`px-3 py-1.5 rounded-lg font-semibold text-xs transition-colors ${
                    stockFilter === f
                      ? 'bg-neutral-900 dark:bg-white text-white dark:text-black shadow-sm'
                      : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-200'
                  }`}
                >
                  {f === 'ALL' && 'All Statuses'}
                  {f === 'LOW' && 'Low Stock Only'}
                  {f === 'OUT' && 'Out of Stock Only'}
                </button>
              ))}
            </div>
          </div>

          <div className="bg-white dark:bg-[#171717] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Product</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-center">Available Stock</th>
                    <th className="py-3 px-4 text-center">Minimum Threshold</th>
                    <th className="py-3 px-4 text-center">Status</th>
                    <th className="py-3 px-4 text-right">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {paginatedStock.map((p) => (
                    <tr
                      key={p.id}
                      className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono font-bold text-neutral-900 dark:text-white">
                        {p.productId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2.5">
                          <ProductImage src={p.imageUrl} alt={p.name} className="h-8 w-8 shrink-0" iconSize="h-3.5 w-3.5" />
                          <div>
                            <p className="font-bold text-neutral-900 dark:text-white">{p.name}</p>
                            {p.brand && <span className="text-neutral-400 text-[10px] block font-normal">{p.brand}</span>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400">{p.categoryName}</td>
                      <td className="py-3 px-4 text-center font-mono font-bold text-base text-neutral-900 dark:text-white">
                        {p.stock}
                      </td>
                      <td className="py-3 px-4 text-center font-mono text-neutral-500">{p.minimumStock}</td>
                      <td className="py-3 px-4 text-center">
                        <StockBadge stock={p.stock} minimumStock={p.minimumStock} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          onClick={() => openStockInModal(p)}
                          className="px-2.5 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 hover:bg-neutral-100 font-semibold text-neutral-800 dark:text-neutral-200 text-xs shadow-xs"
                        >
                          Adjust / Restock
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination
              currentPage={stockPage}
              totalItems={filteredProducts.length}
              pageSize={pageSize}
              onPageChange={setStockPage}
              onPageSizeChange={setPageSize}
            />
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-[#171717] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
          {movements.length === 0 ? (
            <EmptyState
              icon={History}
              title="No inventory movements recorded"
              description="Stock adjustments and sales deductions will automatically log here."
            />
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                      <th className="py-3 px-4">Date &amp; Time</th>
                      <th className="py-3 px-4">Product</th>
                      <th className="py-3 px-4">Movement Type</th>
                      <th className="py-3 px-4 text-center">Qty Change</th>
                      <th className="py-3 px-4 text-center">Stock Path</th>
                      <th className="py-3 px-4">Reference / Notes</th>
                      <th className="py-3 px-4">Operator</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                    {paginatedMovements.map((m) => (
                      <tr key={m.id} className="hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors">
                        <td className="py-3 px-4 text-neutral-500 font-mono">
                          {m.createdAt ? new Date(m.createdAt).toLocaleString('en-IN') : '—'}
                        </td>
                        <td className="py-3 px-4 font-bold text-neutral-900 dark:text-white">
                          {m.productName}
                          <span className="text-[10px] text-neutral-400 block font-mono font-normal">{m.productId}</span>
                        </td>
                        <td className="py-3 px-4">
                          <Badge
                            variant={
                              m.movementType === 'SALE'
                                ? 'info'
                                : m.movementType === 'RESTOCK'
                                ? 'success'
                                : 'warning'
                            }
                            size="xs"
                          >
                            {m.movementType}
                          </Badge>
                        </td>
                        <td className="py-3 px-4 text-center font-mono font-bold">
                          <span
                            className={`inline-flex items-center gap-0.5 ${
                              m.quantity >= 0 ? 'text-emerald-600' : 'text-rose-600'
                            }`}
                          >
                            {m.quantity >= 0 ? <ArrowUpRight className="h-3 w-3" /> : <ArrowDownRight className="h-3 w-3" />}
                            {m.quantity > 0 ? `+${m.quantity}` : m.quantity}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-mono text-neutral-500">
                          {m.previousStock} → <strong className="text-neutral-900 dark:text-white">{m.newStock}</strong>
                        </td>
                        <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400 max-w-xs truncate">
                          {m.referenceInvoice && (
                            <span className="font-mono font-bold text-neutral-900 dark:text-white mr-1.5">
                              {m.referenceInvoice}
                            </span>
                          )}
                          {m.notes || '—'}
                        </td>
                        <td className="py-3 px-4 text-neutral-500">{m.createdBy || 'Staff'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination
                currentPage={movPage}
                totalItems={movements.length}
                pageSize={pageSize}
                onPageChange={setMovPage}
                onPageSizeChange={setPageSize}
              />
            </>
          )}
        </div>
      )}

      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title="Inventory Stock Adjustment"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleStockSubmit} className="space-y-4 text-xs">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Select Product *</label>
            <select
              value={selectedProduct?.productId || ''}
              onChange={(e) => {
                const p = products.find((prod) => prod.productId === e.target.value);
                setSelectedProduct(p || null);
              }}
              required
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
            >
              {products.map((p) => (
                <option key={p.productId} value={p.productId}>
                  {p.productId} - {p.name} (Current: {p.stock})
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Operation Type *</label>
              <select
                value={adjustType}
                onChange={(e) => setAdjustType(e.target.value)}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none font-semibold"
              >
                <option value="RESTOCK">Restock (Add Stock)</option>
                <option value="ADJUSTMENT">Manual Adjustment (+/-)</option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Quantity Units *</label>
              <input
                type="number"
                value={adjustQty}
                onChange={(e) => setAdjustQty(e.target.value)}
                required
                placeholder="10"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono font-bold outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Audit Reason / Notes</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g., Weekly supplier batch delivery, damage write-off..."
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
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
              {submitting ? 'Updating...' : 'Record Adjustment'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
