import React, { useState, useEffect, useMemo } from 'react';
import {
  Package,
  Plus,
  Search,
  Edit,
  Trash2,
  Eye,
  ArrowUpDown,
  AlertCircle,
} from 'lucide-react';
import { productService, categoryService } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useToast } from '../context/ToastContext';
import Modal from '../components/common/Modal';
import ConfirmDialog from '../components/common/ConfirmDialog';
import ProductImage from '../components/common/ProductImage';
import Pagination from '../components/common/Pagination';
import { StockBadge, Badge } from '../components/common/Badge';
import { LoadingSpinner, EmptyState } from '../components/common/LoadingSpinner';

export default function Products() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const { isAdmin } = useAuth();
  const toast = useToast();

  // Search, Filters & Pagination
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [stockStatus, setStockStatus] = useState('ALL'); // 'ALL', 'IN_STOCK', 'LOW', 'OUT'
  const [sortBy, setSortBy] = useState('name');
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(24);

  // Add/Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // View Details Modal & Delete Confirm
  const [viewingProduct, setViewingProduct] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const [formData, setFormData] = useState({
    name: '',
    categoryId: '',
    brand: '',
    description: '',
    purchasePrice: '',
    sellingPrice: '',
    gstRate: '18',
    stock: '',
    minimumStock: '10',
    imageUrl: '',
  });

  const fetchData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes] = await Promise.all([
        productService.getAll({ all: true }),
        categoryService.getAll(),
      ]);
      if (prodRes.data) setProducts(prodRes.data);
      if (catRes.data) setCategories(catRes.data);
    } catch (err) {
      toast.error('Failed to load product catalog');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchTerm, selectedCategory, stockStatus, sortBy, pageSize]);

  const openAddModal = () => {
    setEditingProduct(null);
    setFormData({
      name: '',
      categoryId: categories[0]?.categoryId || '',
      brand: '',
      description: '',
      purchasePrice: '',
      sellingPrice: '',
      gstRate: '18',
      stock: '20',
      minimumStock: '10',
      imageUrl: '',
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const openEditModal = (p) => {
    setEditingProduct(p);
    setFormData({
      name: p.name,
      categoryId: p.categoryId,
      brand: p.brand || '',
      description: p.description || '',
      purchasePrice: String(p.purchasePrice),
      sellingPrice: String(p.sellingPrice),
      gstRate: String(p.gstRate),
      stock: String(p.stock),
      minimumStock: String(p.minimumStock),
      imageUrl: p.imageUrl || '',
    });
    setErrorMsg('');
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);

    try {
      const payload = {
        name: formData.name.trim(),
        categoryId: formData.categoryId,
        brand: formData.brand.trim(),
        description: formData.description.trim(),
        purchasePrice: parseFloat(formData.purchasePrice) || 0,
        sellingPrice: parseFloat(formData.sellingPrice) || 0,
        gstRate: parseFloat(formData.gstRate) || 0,
        stock: parseInt(formData.stock, 10) || 0,
        minimumStock: parseInt(formData.minimumStock, 10) || 10,
        imageUrl: formData.imageUrl.trim(),
      };

      if (editingProduct) {
        await productService.update(editingProduct.id, payload);
        toast.success(`Updated '${payload.name}'`);
      } else {
        await productService.create(payload);
        toast.success(`Added '${payload.name}' to catalog`);
      }

      setIsModalOpen(false);
      fetchData();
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
      await productService.delete(deleteTarget.id);
      toast.success(`Deleted/archived '${deleteTarget.name}'`);
      setDeleteTarget(null);
      fetchData();
    } catch (err) {
      toast.error(err.message || 'Failed to delete product');
    } finally {
      setDeleting(false);
    }
  };

  const processedProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products
      .filter((p) => {
        const matchSearch =
          !q ||
          p.name.toLowerCase().includes(q) ||
          p.productId.toLowerCase().includes(q) ||
          (p.brand && p.brand.toLowerCase().includes(q));

        const matchCat = selectedCategory === 'ALL' || p.categoryId === selectedCategory;

        let matchStock = true;
        if (stockStatus === 'IN_STOCK') matchStock = p.stock > p.minimumStock;
        if (stockStatus === 'LOW') matchStock = p.stock > 0 && p.stock <= p.minimumStock;
        if (stockStatus === 'OUT') matchStock = p.stock <= 0;

        return matchSearch && matchCat && matchStock;
      })
      .sort((a, b) => {
        if (sortBy === 'name') return a.name.localeCompare(b.name);
        if (sortBy === 'priceAsc') return a.sellingPrice - b.sellingPrice;
        if (sortBy === 'priceDesc') return b.sellingPrice - a.sellingPrice;
        if (sortBy === 'stockAsc') return a.stock - b.stock;
        return 0;
      });
  }, [products, searchTerm, selectedCategory, stockStatus, sortBy]);

  const paginatedProducts = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return processedProducts.slice(start, start + pageSize);
  }, [processedProducts, currentPage, pageSize]);

  if (loading && products.length === 0) {
    return <LoadingSpinner text="Loading product inventory..." size="lg" />;
  }

  return (
    <div className="space-y-6">
      {/* Header & Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-white dark:bg-[#171717] p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm">
        <div>
          <h2 className="text-lg font-extrabold text-[#111111] dark:text-white">
            Product Catalog <span className="text-xs font-mono font-semibold text-neutral-400">({products.length} SKUs)</span>
          </h2>
          <p className="text-xs text-[#737373] dark:text-neutral-400 mt-0.5">
            Manage store merchandise, tax rates, pricing &amp; inventory levels
          </p>
        </div>

        <button
          onClick={openAddModal}
          className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 shadow-sm transition-all"
        >
          <Plus className="h-4 w-4" />
          <span>Add New Product</span>
        </button>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-[#171717] p-4 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-sm text-xs">
        <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[240px]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-neutral-400" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by product name, code or brand..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 font-semibold text-neutral-700 dark:text-neutral-300 outline-none"
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c.categoryId} value={c.categoryId}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={stockStatus}
            onChange={(e) => setStockStatus(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 font-semibold text-neutral-700 dark:text-neutral-300 outline-none"
          >
            <option value="ALL">All Stock Statuses</option>
            <option value="IN_STOCK">Sufficient Stock</option>
            <option value="LOW">Low Stock</option>
            <option value="OUT">Out of Stock</option>
          </select>
        </div>

        <div className="flex items-center gap-1.5 text-neutral-500">
          <ArrowUpDown className="h-3.5 w-3.5" />
          <span className="font-semibold text-[11px]">Sort:</span>
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value)}
            className="px-2 py-1 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-semibold text-neutral-800 dark:text-neutral-200 outline-none"
          >
            <option value="name">Alphabetical (A-Z)</option>
            <option value="priceAsc">Price: Low to High</option>
            <option value="priceDesc">Price: High to Low</option>
            <option value="stockAsc">Stock: Low to High</option>
          </select>
        </div>
      </div>

      {/* Product Table */}
      <div className="bg-white dark:bg-[#171717] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden">
        {processedProducts.length === 0 ? (
          <EmptyState
            icon={Package}
            title="No products found"
            description="Adjust your search criteria or add a new product."
            action={
              <button
                onClick={openAddModal}
                className="px-3.5 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold"
              >
                Add Product
              </button>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-neutral-200 dark:border-neutral-800 bg-neutral-50/60 dark:bg-neutral-800/40 text-[11px] font-bold text-neutral-500 uppercase tracking-wider">
                    <th className="py-3 px-4">Code</th>
                    <th className="py-3 px-4">Product Details</th>
                    <th className="py-3 px-4">Category</th>
                    <th className="py-3 px-4 text-right">Cost Price</th>
                    <th className="py-3 px-4 text-right">Selling Price</th>
                    <th className="py-3 px-4 text-center">GST %</th>
                    <th className="py-3 px-4 text-center">Stock Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-neutral-100 dark:divide-neutral-800">
                  {paginatedProducts.map((p) => (
                    <tr
                      key={p.id}
                      className={`hover:bg-neutral-50 dark:hover:bg-neutral-800/40 transition-colors ${
                        !p.active ? 'opacity-50' : ''
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-bold text-neutral-900 dark:text-white">
                        {p.productId}
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <ProductImage src={p.imageUrl} alt={p.name} className="h-10 w-10 shrink-0" iconSize="h-4 w-4" />
                          <div>
                            <p className="font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                              <span>{p.name}</span>
                              {!p.active && <Badge variant="danger" size="xs">Archived</Badge>}
                            </p>
                            {p.brand && <p className="text-[10px] text-neutral-400">{p.brand}</p>}
                          </div>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-neutral-600 dark:text-neutral-400">
                        {p.categoryName}
                      </td>
                      <td className="py-3 px-4 text-right font-mono text-neutral-500">
                        ₹{Number(p.purchasePrice).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-neutral-900 dark:text-white">
                        ₹{Number(p.sellingPrice).toFixed(2)}
                      </td>
                      <td className="py-3 px-4 text-center text-neutral-700 dark:text-neutral-300 font-semibold">
                        {Number(p.gstRate).toFixed(0)}%
                      </td>
                      <td className="py-3 px-4 text-center">
                        <StockBadge stock={p.stock} minimumStock={p.minimumStock} />
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            onClick={() => setViewingProduct(p)}
                            className="p-1.5 rounded text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            title="View Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>
                          <button
                            onClick={() => openEditModal(p)}
                            className="p-1.5 rounded text-neutral-500 hover:text-black dark:hover:text-white hover:bg-neutral-100 dark:hover:bg-neutral-800"
                            title="Edit Product"
                          >
                            <Edit className="h-3.5 w-3.5" />
                          </button>
                          {isAdmin && (
                            <button
                              onClick={() => setDeleteTarget(p)}
                              className="p-1.5 rounded text-neutral-400 hover:text-rose-600 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                              title="Delete Product"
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
              totalItems={processedProducts.length}
              pageSize={pageSize}
              onPageChange={setCurrentPage}
              onPageSizeChange={setPageSize}
            />
          </>
        )}
      </div>

      {/* Product Details Quick View Modal */}
      <Modal
        isOpen={!!viewingProduct}
        onClose={() => setViewingProduct(null)}
        title={viewingProduct ? `${viewingProduct.productId} — Product Details` : ''}
        maxWidth="max-w-lg"
      >
        {viewingProduct && (
          <div className="space-y-4 text-xs">
            <div className="flex gap-4 items-start">
              <ProductImage src={viewingProduct.imageUrl} alt={viewingProduct.name} className="h-28 w-28 shrink-0" iconSize="h-8 w-8" />
              <div className="space-y-1 flex-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                  {viewingProduct.categoryName} • {viewingProduct.brand || 'Generic'}
                </span>
                <h3 className="text-base font-extrabold text-neutral-900 dark:text-white">
                  {viewingProduct.name}
                </h3>
                <p className="text-neutral-500 dark:text-neutral-400 leading-relaxed">
                  {viewingProduct.description || 'No description provided'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60">
                <span className="text-[10px] text-neutral-500 block">Cost Price</span>
                <span className="font-mono font-bold text-sm text-neutral-800 dark:text-neutral-200">
                  ₹{Number(viewingProduct.purchasePrice).toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60">
                <span className="text-[10px] text-neutral-500 block">Selling Price</span>
                <span className="font-mono font-bold text-sm text-neutral-900 dark:text-white">
                  ₹{Number(viewingProduct.sellingPrice).toFixed(2)}
                </span>
              </div>
              <div className="p-3 rounded-xl bg-neutral-50 dark:bg-neutral-800/60 border border-neutral-200 dark:border-neutral-700/60">
                <span className="text-[10px] text-neutral-500 block">GST Slab</span>
                <span className="font-mono font-bold text-sm text-neutral-900 dark:text-white">
                  {Number(viewingProduct.gstRate).toFixed(0)}%
                </span>
              </div>
              <div className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800">
                <span className="text-[10px] text-emerald-700 dark:text-emerald-400 block">Unit Margin</span>
                <span className="font-mono font-bold text-sm text-emerald-600 dark:text-emerald-400">
                  ₹{(Number(viewingProduct.sellingPrice) - Number(viewingProduct.purchasePrice)).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-neutral-800">
              <div className="flex items-center gap-2">
                <span className="text-neutral-500">Available Stock:</span>
                <StockBadge stock={viewingProduct.stock} minimumStock={viewingProduct.minimumStock} />
                <span className="text-neutral-400 font-mono">(Min: {viewingProduct.minimumStock})</span>
              </div>
              <button
                onClick={() => {
                  const target = viewingProduct;
                  setViewingProduct(null);
                  openEditModal(target);
                }}
                className="px-4 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black font-bold"
              >
                Edit Product
              </button>
            </div>
          </div>
        )}
      </Modal>

      {/* Add / Edit Product Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingProduct ? `Edit Product: ${editingProduct.productId}` : 'Add New Product'}
        maxWidth="max-w-xl"
      >
        <form onSubmit={handleSubmit} className="space-y-3.5 text-xs">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
              Product Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
              placeholder="e.g., Dove Intense Repair Shampoo 340ml"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none focus:ring-1 focus:ring-neutral-900"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Category *
              </label>
              <select
                value={formData.categoryId}
                onChange={(e) => setFormData({ ...formData, categoryId: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
              >
                {categories.map((c) => (
                  <option key={c.categoryId} value={c.categoryId}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Brand Name
              </label>
              <input
                type="text"
                value={formData.brand}
                onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                placeholder="e.g., Dove / Tata / Nestle"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
              Description (Optional)
            </label>
            <input
              type="text"
              value={formData.description}
              onChange={(e) => setFormData({ ...formData, description: e.target.value })}
              placeholder="Short product summary"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
            />
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Purchase Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0"
                value={formData.purchasePrice}
                onChange={(e) => setFormData({ ...formData, purchasePrice: e.target.value })}
                required
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Selling Price (₹) *
              </label>
              <input
                type="number"
                step="0.01"
                min="0.01"
                value={formData.sellingPrice}
                onChange={(e) => setFormData({ ...formData, sellingPrice: e.target.value })}
                required
                placeholder="0.00"
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono outline-none font-bold"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                GST Rate (%) *
              </label>
              <select
                value={formData.gstRate}
                onChange={(e) => setFormData({ ...formData, gstRate: e.target.value })}
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
              >
                <option value="0">0% (Exempt)</option>
                <option value="5">5% (Staples)</option>
                <option value="12">12% (Standard)</option>
                <option value="18">18% (Standard Plus)</option>
                <option value="28">28% (Luxury)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Opening Stock Qty *
              </label>
              <input
                type="number"
                min="0"
                value={formData.stock}
                onChange={(e) => setFormData({ ...formData, stock: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono outline-none"
              />
            </div>

            <div>
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Low Stock Threshold *
              </label>
              <input
                type="number"
                min="1"
                value={formData.minimumStock}
                onChange={(e) => setFormData({ ...formData, minimumStock: e.target.value })}
                required
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono outline-none"
              />
            </div>
          </div>

          <div className="flex items-end gap-3">
            <div className="flex-1">
              <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">
                Image URL (Optional)
              </label>
              <input
                type="text"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                placeholder="https://... or /images/products/..."
                className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
              />
            </div>
            <ProductImage src={formData.imageUrl} alt="Preview" className="h-10 w-10 shrink-0" iconSize="h-4 w-4" />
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
              {submitting ? 'Saving...' : editingProduct ? 'Update Product' : 'Save Product'}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        loading={deleting}
        title="Delete / Archive Product"
        message={`Are you sure you want to remove '${deleteTarget?.name}'? If this product appears on past invoices, it will be safely archived rather than permanently deleted.`}
        confirmText="Remove Product"
      />
    </div>
  );
}
