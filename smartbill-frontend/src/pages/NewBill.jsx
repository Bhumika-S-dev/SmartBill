import React, { useState, useEffect, useMemo } from 'react';
import {
  Search,
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  User,
  UserPlus,
  Percent,
  Receipt,
  AlertCircle,
  PauseCircle,
  PlayCircle,
  Package,
  Filter,
} from 'lucide-react';
import { productService, categoryService, customerService, billingService, settingsService } from '../services/api';
import { useToast } from '../context/ToastContext';
import PaymentModal from '../components/billing/PaymentModal';
import InvoiceModal from '../components/invoice/InvoiceModal';
import Modal from '../components/common/Modal';
import ProductImage from '../components/common/ProductImage';
import { StockBadge } from '../components/common/Badge';
import { LoadingSpinner } from '../components/common/LoadingSpinner';

function generateIdempotencyKey() {
  if (typeof crypto !== 'undefined' && crypto.randomUUID) {
    return crypto.randomUUID();
  }
  return `bill-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

export default function NewBill() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [settings, setSettings] = useState({});
  const [loading, setLoading] = useState(true);
  const toast = useToast();

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [inStockOnly, setInStockOnly] = useState(false);

  // Cart & Bill State
  const [cart, setCart] = useState([]);
  const [selectedCustomer, setSelectedCustomer] = useState(null); // null = Walk-in
  const [isInterState, setIsInterState] = useState(false);
  const [billDiscountPercent, setBillDiscountPercent] = useState(0);
  const [drafts, setDrafts] = useState(() => {
    try {
      const saved = sessionStorage.getItem('smartbill_pos_drafts');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });
  const [showDraftsModal, setShowDraftsModal] = useState(false);

  // Quick Add Customer Modal
  const [isQuickCustOpen, setIsQuickCustOpen] = useState(false);
  const [quickCustForm, setQuickCustForm] = useState({ name: '', phone: '', email: '', address: '' });
  const [quickCustSaving, setQuickCustSaving] = useState(false);

  // Modals & Finalization
  const [isPaymentOpen, setIsPaymentOpen] = useState(false);
  const [idempotencyKey, setIdempotencyKey] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [completedBill, setCompletedBill] = useState(null);
  const [isInvoiceOpen, setIsInvoiceOpen] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    loadInitialData();
  }, []);

  useEffect(() => {
    try {
      sessionStorage.setItem('smartbill_pos_drafts', JSON.stringify(drafts));
    } catch {
      // ignore storage quota errors
    }
  }, [drafts]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      const [prodRes, catRes, custRes, setRes] = await Promise.all([
        productService.getAll({ all: false }),
        categoryService.getAll(),
        customerService.getAll(),
        settingsService.getPublic(),
      ]);

      if (prodRes.data) setProducts(prodRes.data);
      if (catRes.data) setCategories(catRes.data);
      if (custRes.data) setCustomers(custRes.data);
      if (setRes.data) {
        setSettings(setRes.data);
        setIsInterState(setRes.data.interStateDefault || false);
      }
    } catch (err) {
      toast.error('Failed to load POS catalog');
    } finally {
      setLoading(false);
    }
  };

  const categoryCounts = useMemo(() => {
    const counts = {};
    products.forEach((p) => {
      counts[p.categoryId] = (counts[p.categoryId] || 0) + 1;
    });
    return counts;
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
      if (inStockOnly && p.stock <= 0) return false;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        p.productId.toLowerCase().includes(q) ||
        (p.brand && p.brand.toLowerCase().includes(q));
      const matchCategory = selectedCategory === 'ALL' || p.categoryId === selectedCategory;
      return matchSearch && matchCategory;
    });
  }, [products, searchTerm, selectedCategory, inStockOnly]);

  // Barcode / Quick-Code Enter-to-add
  const handleSearchKeyDown = (e) => {
    if (e.key !== 'Enter' || !searchTerm.trim()) return;
    e.preventDefault();
    const q = searchTerm.trim().toLowerCase();
    const exactMatch = products.find((p) => p.productId.toLowerCase() === q);
    const target = exactMatch || (filteredProducts.length === 1 ? filteredProducts[0] : null);
    if (target) {
      if (target.stock <= 0) {
        toast.warning(`'${target.name}' is currently out of stock`);
      } else {
        addToCart(target);
        setSearchTerm('');
      }
    }
  };

  // Cart operations
  const addToCart = (product) => {
    setErrorMsg('');
    setCart((prev) => {
      const existing = prev.find((item) => item.productId === product.productId);
      if (existing) {
        if (existing.quantity >= product.stock) {
          toast.warning(`Max stock reached for '${product.name}' (${product.stock})`);
          return prev;
        }
        return prev.map((item) =>
          item.productId === product.productId
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      }
      if (product.stock <= 0) {
        toast.warning(`'${product.name}' is out of stock`);
        return prev;
      }
      return [
        ...prev,
        {
          product,
          productId: product.productId,
          name: product.name,
          brand: product.brand,
          price: Number(product.sellingPrice),
          gstRate: Number(product.gstRate),
          stock: product.stock,
          quantity: 1,
          discountPercent: 0,
        },
      ];
    });
  };

  const updateQuantity = (productId, delta) => {
    setErrorMsg('');
    setCart((prev) =>
      prev
        .map((item) => {
          if (item.productId === productId) {
            const newQty = item.quantity + delta;
            if (newQty <= 0) return null;
            if (newQty > item.stock) {
              toast.warning(`Only ${item.stock} unit(s) available in stock`);
              return item;
            }
            return { ...item, quantity: newQty };
          }
          return item;
        })
        .filter(Boolean)
    );
  };

  const setItemDiscount = (productId, percent) => {
    const val = Math.min(100, Math.max(0, Number(percent) || 0));
    setCart((prev) =>
      prev.map((item) =>
        item.productId === productId ? { ...item, discountPercent: val } : item
      )
    );
  };

  const removeFromCart = (productId) => {
    setCart((prev) => prev.filter((item) => item.productId !== productId));
  };

  const clearCart = () => {
    setCart([]);
    setBillDiscountPercent(0);
    setErrorMsg('');
  };

  const handleHoldDraft = () => {
    if (cart.length === 0) return;
    const draft = {
      id: `DRF-${Date.now().toString().slice(-4)}`,
      createdAt: new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
      customer: selectedCustomer,
      isInterState,
      billDiscountPercent,
      cart,
      total: calculations.grandTotal,
    };
    setDrafts((prev) => [draft, ...prev]);
    clearCart();
    setSelectedCustomer(null);
    toast.info(`Draft ${draft.id} held for later`);
  };

  const handleResumeDraft = (draft) => {
    setCart(draft.cart);
    setSelectedCustomer(draft.customer);
    setIsInterState(draft.isInterState);
    setBillDiscountPercent(draft.billDiscountPercent || 0);
    setDrafts((prev) => prev.filter((d) => d.id !== draft.id));
    setShowDraftsModal(false);
    toast.success(`Resumed draft ${draft.id}`);
  };

  const handleQuickCustomerSubmit = async (e) => {
    e.preventDefault();
    if (!/^[0-9]{10}$/.test(quickCustForm.phone.trim())) {
      toast.error('Please enter a valid 10-digit mobile number');
      return;
    }
    setQuickCustSaving(true);
    try {
      const res = await customerService.create(quickCustForm);
      if (res.data) {
        setCustomers((prev) => [...prev, res.data]);
        setSelectedCustomer(res.data);
        setIsQuickCustOpen(false);
        setQuickCustForm({ name: '', phone: '', email: '', address: '' });
        toast.success(`Customer '${res.data.name}' added & selected`);
      }
    } catch (err) {
      toast.error(err.message || 'Failed to add customer');
    } finally {
      setQuickCustSaving(false);
    }
  };

  // Calculations
  const calculations = useMemo(() => {
    let subtotal = 0;
    let itemDiscountsTotal = 0;
    let taxableTotal = 0;
    let gstTotal = 0;

    cart.forEach((item) => {
      const raw = item.price * item.quantity;
      const itemDisc = (raw * (item.discountPercent || 0)) / 100;
      const taxable = raw - itemDisc;
      const gst = (taxable * item.gstRate) / 100;

      subtotal += raw;
      itemDiscountsTotal += itemDisc;
      taxableTotal += taxable;
      gstTotal += gst;
    });

    const clampedBillDisc = Math.min(100, Math.max(0, billDiscountPercent || 0));
    const overallDiscAmt = (taxableTotal * clampedBillDisc) / 100;
    const finalTaxable = Math.max(0, taxableTotal - overallDiscAmt);
    const finalGst = Math.max(0, gstTotal - (gstTotal * clampedBillDisc) / 100);
    const grandTotal = finalTaxable + finalGst;

    const cgst = isInterState ? 0 : finalGst / 2;
    const sgst = isInterState ? 0 : finalGst / 2;
    const igst = isInterState ? finalGst : 0;

    return {
      subtotal,
      totalDiscount: itemDiscountsTotal + overallDiscAmt,
      overallDiscAmt,
      taxableTotal: finalTaxable,
      gstTotal: finalGst,
      cgst,
      sgst,
      igst,
      grandTotal,
    };
  }, [cart, billDiscountPercent, isInterState]);

  const openCheckoutModal = () => {
    if (cart.length === 0) return;
    setIdempotencyKey(generateIdempotencyKey());
    setIsPaymentOpen(true);
  };

  // Handle finalize bill
  const handlePaymentConfirm = async (paymentDetails) => {
    try {
      setSubmitting(true);
      setErrorMsg('');

      const billPayload = {
        customerId: selectedCustomer?.customerId || null,
        customerName: selectedCustomer ? selectedCustomer.name : 'Walk-in Customer',
        customerPhone: selectedCustomer ? selectedCustomer.phone : '',
        interState: isInterState,
        overallDiscountPercent: Math.min(100, Math.max(0, billDiscountPercent || 0)),
        paymentMethod: paymentDetails.paymentMethod,
        amountReceived: paymentDetails.amountReceived,
        paymentReference: paymentDetails.paymentReference,
        idempotencyKey,
        items: cart.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          discountPercent: item.discountPercent,
        })),
      };

      const response = await billingService.createBill(billPayload);
      if (response.success && response.data) {
        setCompletedBill(response.data);
        setIsPaymentOpen(false);
        setIsInvoiceOpen(true);
        clearCart();
        setSelectedCustomer(null);
        toast.success(`Invoice ${response.data.invoiceNumber} generated!`);
        productService.getAll({ all: false }).then((res) => {
          if (res.data) setProducts(res.data);
        });
      }
    } catch (err) {
      setErrorMsg(err.message || 'Failed to generate bill');
      toast.error(err.message || 'Failed to generate bill');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <LoadingSpinner text="Initializing POS billing terminal..." size="lg" />;
  }

  return (
    <div className="flex flex-col lg:flex-row gap-5 lg:h-[calc(100vh-6.5rem)] min-h-[620px]">
      {/* LEFT COLUMN: Catalog & Product Selection */}
      <div className="flex-1 flex flex-col bg-white dark:bg-[#171717] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden min-h-[420px]">
        {/* Search & Category Header */}
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[220px]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-neutral-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                placeholder="Search name, brand or code (Press Enter on PRD-XXX to quick-add)..."
                className="w-full pl-9 pr-4 py-2 rounded-xl border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs text-neutral-900 dark:text-white outline-none focus:ring-1 focus:ring-neutral-900 dark:focus:ring-white transition-all"
              />
            </div>

            <button
              type="button"
              onClick={() => setInStockOnly(!inStockOnly)}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-colors ${
                inStockOnly
                  ? 'bg-[#111111] dark:bg-white text-white dark:text-black border-transparent'
                  : 'border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800'
              }`}
            >
              <Filter className="h-3.5 w-3.5" />
              <span>In Stock</span>
            </button>

            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="text-xs font-semibold text-neutral-500 hover:text-black dark:hover:text-white px-2 py-1"
              >
                Clear
              </button>
            )}
          </div>

          {/* Category Filter Pills */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs">
            <button
              onClick={() => setSelectedCategory('ALL')}
              className={`px-3 py-1.5 rounded-lg font-semibold shrink-0 transition-colors ${
                selectedCategory === 'ALL'
                  ? 'bg-[#111111] dark:bg-white text-white dark:text-black shadow-sm'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
              }`}
            >
              All Items ({products.length})
            </button>
            {categories.map((cat) => (
              <button
                key={cat.categoryId}
                onClick={() => setSelectedCategory(cat.categoryId)}
                className={`px-3 py-1.5 rounded-lg font-semibold shrink-0 transition-colors ${
                  selectedCategory === cat.categoryId
                    ? 'bg-[#111111] dark:bg-white text-white dark:text-black shadow-sm'
                    : 'bg-neutral-100 dark:bg-neutral-800 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700'
                }`}
              >
                {cat.name} ({categoryCounts[cat.categoryId] || 0})
              </button>
            ))}
          </div>
        </div>

        {/* Product Cards Grid */}
        <div className="flex-1 overflow-y-auto p-4">
          {filteredProducts.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-64 text-neutral-400">
              <Package className="h-10 w-10 mb-2 opacity-40" />
              <p className="text-xs font-semibold">No products found matching filters</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
              {filteredProducts.map((p) => {
                const isOutOfStock = p.stock <= 0;
                const inCartQty = cart.find((c) => c.productId === p.productId)?.quantity || 0;
                return (
                  <div
                    key={p.productId}
                    onClick={() => !isOutOfStock && addToCart(p)}
                    className={`relative flex flex-col justify-between p-3 rounded-xl border transition-all text-left group ${
                      isOutOfStock
                        ? 'opacity-50 border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900 cursor-not-allowed'
                        : inCartQty > 0
                        ? 'border-neutral-900 dark:border-white bg-neutral-50 dark:bg-neutral-800/70 shadow-sm cursor-pointer'
                        : 'border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-800/30 hover:border-neutral-400 dark:hover:border-neutral-600 hover:shadow-md cursor-pointer'
                    }`}
                  >
                    {inCartQty > 0 && (
                      <span className="absolute top-2 right-2 z-10 h-5 min-w-[20px] px-1.5 rounded-full bg-[#111111] dark:bg-white text-white dark:text-black text-[10px] font-black flex items-center justify-center shadow">
                        {inCartQty}
                      </span>
                    )}

                    <div>
                      <ProductImage src={p.imageUrl} alt={p.name} className="h-24 w-full mb-2.5" />

                      <div className="flex items-center justify-between text-[10px] text-neutral-500 mb-1">
                        <span className="font-mono">{p.productId}</span>
                        <span className="truncate ml-1">{p.categoryName}</span>
                      </div>

                      <h4 className="text-xs font-bold text-neutral-900 dark:text-white line-clamp-2 leading-tight">
                        {p.name}
                      </h4>
                      {p.brand && (
                        <p className="text-[10px] text-neutral-400 mt-0.5 truncate">{p.brand}</p>
                      )}
                    </div>

                    <div className="mt-3 pt-2 border-t border-neutral-100 dark:border-neutral-700/60 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-black font-mono text-neutral-900 dark:text-white">
                          ₹{Number(p.sellingPrice).toFixed(2)}
                        </span>
                        <span className="text-[10px] text-neutral-400 block">GST {p.gstRate}%</span>
                      </div>
                      <StockBadge stock={p.stock} minimumStock={p.minimumStock} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* RIGHT COLUMN: Shopping Cart & Checkout */}
      <div className="w-full lg:w-[400px] flex flex-col bg-white dark:bg-[#171717] rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm overflow-hidden shrink-0">
        {/* Cart Header */}
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="h-4 w-4 text-neutral-700 dark:text-neutral-300" />
              <h3 className="text-sm font-bold text-neutral-900 dark:text-white">Shopping Cart</h3>
              <span className="px-2 py-0.5 rounded-full bg-neutral-100 dark:bg-neutral-800 text-[10px] font-bold">
                {cart.reduce((sum, item) => sum + item.quantity, 0)}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {drafts.length > 0 && (
                <button
                  type="button"
                  onClick={() => setShowDraftsModal(true)}
                  className="text-[11px] font-bold text-amber-600 dark:text-amber-400 hover:underline flex items-center gap-1"
                >
                  <PlayCircle className="h-3.5 w-3.5" />
                  <span>Drafts ({drafts.length})</span>
                </button>
              )}
              {cart.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={handleHoldDraft}
                    title="Hold Draft"
                    className="text-[11px] font-semibold text-neutral-500 hover:text-black dark:hover:text-white flex items-center gap-1"
                  >
                    <PauseCircle className="h-3.5 w-3.5" />
                    <span>Hold</span>
                  </button>
                  <button
                    onClick={clearCart}
                    className="text-[11px] font-semibold text-rose-600 hover:text-rose-700 flex items-center gap-1"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Clear</span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Customer Selection & State Toggle */}
          <div className="space-y-2">
            <div className="flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-neutral-400 shrink-0" />
              <select
                value={selectedCustomer?.customerId || ''}
                onChange={(e) => {
                  const cust = customers.find((c) => c.customerId === e.target.value);
                  setSelectedCustomer(cust || null);
                }}
                className="flex-1 px-2 py-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-xs font-medium text-neutral-800 dark:text-neutral-200 outline-none"
              >
                <option value="">Walk-in Customer (Default)</option>
                {customers.map((c) => (
                  <option key={c.customerId} value={c.customerId}>
                    {c.name} ({c.phone})
                  </option>
                ))}
              </select>
              <button
                type="button"
                onClick={() => setIsQuickCustOpen(true)}
                title="Quick Register Customer"
                className="p-1.5 rounded-lg border border-neutral-200 dark:border-neutral-700 bg-neutral-50 dark:bg-neutral-800 text-neutral-700 dark:text-neutral-300 hover:bg-neutral-200 dark:hover:bg-neutral-700"
              >
                <UserPlus className="h-3.5 w-3.5" />
              </button>
            </div>

            <div className="flex items-center justify-between px-2.5 py-1.5 bg-neutral-50 dark:bg-neutral-800/60 rounded-lg text-xs">
              <span className="text-[11px] font-medium text-neutral-600 dark:text-neutral-400">
                Place of Supply:
              </span>
              <label className="flex items-center gap-1.5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isInterState}
                  onChange={(e) => setIsInterState(e.target.checked)}
                  className="rounded text-neutral-900 focus:ring-neutral-900"
                />
                <span className="text-[11px] font-semibold text-neutral-800 dark:text-neutral-200">
                  {isInterState ? 'Inter-State (IGST)' : 'Intra-State (CGST+SGST)'}
                </span>
              </label>
            </div>
          </div>
        </div>

        {/* Cart Items List */}
        <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
          {errorMsg && (
            <div className="flex items-center gap-2 p-2.5 rounded-lg bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-900 text-rose-700 dark:text-rose-400 text-xs">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {cart.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-48 text-neutral-400">
              <ShoppingCart className="h-8 w-8 mb-2 opacity-30" />
              <p className="text-xs font-medium">Cart is empty</p>
              <p className="text-[10px] text-neutral-400 mt-0.5">Click products on left or scan code to add</p>
            </div>
          ) : (
            cart.map((item) => {
              const raw = item.price * item.quantity;
              const disc = (raw * (item.discountPercent || 0)) / 100;
              const lineNet = raw - disc;
              return (
                <div
                  key={item.productId}
                  className="p-2.5 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50/50 dark:bg-neutral-800/40 space-y-2 text-xs"
                >
                  <div className="flex justify-between items-start">
                    <div className="min-w-0 pr-2">
                      <h5 className="font-bold text-neutral-900 dark:text-white truncate">
                        {item.name}
                      </h5>
                      <p className="text-[10px] text-neutral-400 font-mono">
                        ₹{item.price.toFixed(2)} • GST {item.gstRate}%
                      </p>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.productId)}
                      className="text-neutral-400 hover:text-rose-600 transition-colors"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    {/* Quantity Stepper */}
                    <div className="flex items-center border border-neutral-200 dark:border-neutral-700 rounded-lg overflow-hidden bg-white dark:bg-neutral-800">
                      <button
                        onClick={() => updateQuantity(item.productId, -1)}
                        className="px-2 py-1 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                      >
                        <Minus className="h-3 w-3" />
                      </button>
                      <span className="px-2.5 py-1 text-xs font-bold font-mono text-neutral-900 dark:text-white">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.productId, 1)}
                        className="px-2 py-1 text-neutral-600 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-700"
                      >
                        <Plus className="h-3 w-3" />
                      </button>
                    </div>

                    {/* Item Discount % */}
                    <div className="flex items-center gap-1 text-[10px] text-neutral-500">
                      <span>Disc%</span>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        value={item.discountPercent}
                        onChange={(e) => setItemDiscount(item.productId, e.target.value)}
                        className="w-12 px-1.5 py-0.5 rounded border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-right font-mono text-neutral-900 dark:text-white outline-none"
                      />
                    </div>

                    {/* Line Total */}
                    <div className="text-right">
                      <span className="font-mono font-bold text-neutral-900 dark:text-white">
                        ₹{lineNet.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Cart Summary & Checkout Footer */}
        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/60 space-y-2.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-neutral-600 dark:text-neutral-400 flex items-center gap-1">
              <Percent className="h-3 w-3" /> Extra Bill Discount (%):
            </span>
            <input
              type="number"
              min="0"
              max="100"
              value={billDiscountPercent}
              onChange={(e) => setBillDiscountPercent(Math.min(100, Math.max(0, Number(e.target.value) || 0)))}
              className="w-16 px-2 py-1 rounded border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-xs text-right font-mono font-semibold outline-none"
            />
          </div>

          <div className="space-y-1 text-xs text-neutral-600 dark:text-neutral-400 pt-1 border-t border-neutral-200 dark:border-neutral-800 font-mono">
            <div className="flex justify-between">
              <span className="font-sans">Subtotal:</span>
              <span>₹{calculations.subtotal.toFixed(2)}</span>
            </div>
            {calculations.totalDiscount > 0 && (
              <div className="flex justify-between text-rose-600">
                <span className="font-sans">Total Discount:</span>
                <span>-₹{calculations.totalDiscount.toFixed(2)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="font-sans">Taxable Value:</span>
              <span>₹{calculations.taxableTotal.toFixed(2)}</span>
            </div>
            {isInterState ? (
              <div className="flex justify-between">
                <span className="font-sans">IGST:</span>
                <span>₹{calculations.igst.toFixed(2)}</span>
              </div>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="font-sans">CGST:</span>
                  <span>₹{calculations.cgst.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans">SGST:</span>
                  <span>₹{calculations.sgst.toFixed(2)}</span>
                </div>
              </>
            )}
          </div>

          <div className="pt-2 border-t border-neutral-200 dark:border-neutral-800 flex justify-between items-center">
            <span className="text-xs font-bold text-neutral-900 dark:text-white uppercase tracking-wider">
              Grand Total:
            </span>
            <span className="text-xl font-black font-mono text-neutral-900 dark:text-white">
              ₹{calculations.grandTotal.toFixed(2)}
            </span>
          </div>

          <button
            onClick={openCheckoutModal}
            disabled={cart.length === 0}
            className="w-full py-2.5 rounded-xl bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-bold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            <Receipt className="h-4 w-4" />
            <span>Proceed to Payment</span>
          </button>
        </div>
      </div>

      {/* Quick Register Customer Modal */}
      <Modal
        isOpen={isQuickCustOpen}
        onClose={() => setIsQuickCustOpen(false)}
        title="Quick Register Customer"
        maxWidth="max-w-sm"
      >
        <form onSubmit={handleQuickCustomerSubmit} className="space-y-3 text-xs">
          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={quickCustForm.name}
              onChange={(e) => setQuickCustForm({ ...quickCustForm, name: e.target.value })}
              placeholder="Customer name"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white outline-none"
            />
          </div>
          <div>
            <label className="block font-bold text-neutral-700 dark:text-neutral-300 mb-1">10-Digit Mobile *</label>
            <input
              type="tel"
              maxLength={10}
              required
              value={quickCustForm.phone}
              onChange={(e) => setQuickCustForm({ ...quickCustForm, phone: e.target.value })}
              placeholder="9876543210"
              className="w-full px-3 py-2 rounded-lg border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-neutral-800 text-neutral-900 dark:text-white font-mono outline-none"
            />
          </div>
          <div className="flex justify-end gap-2 pt-2 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              onClick={() => setIsQuickCustOpen(false)}
              className="px-3 py-1.5 rounded-lg border border-neutral-300 dark:border-neutral-700 font-semibold"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={quickCustSaving}
              className="px-4 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black font-bold disabled:opacity-50"
            >
              {quickCustSaving ? 'Saving...' : 'Add & Select'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Held Drafts Modal */}
      <Modal
        isOpen={showDraftsModal}
        onClose={() => setShowDraftsModal(false)}
        title="Held Bill Drafts"
        maxWidth="max-w-md"
      >
        <div className="space-y-2.5 text-xs">
          {drafts.length === 0 ? (
            <p className="text-center text-neutral-400 py-4">No held drafts</p>
          ) : (
            drafts.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between p-3 rounded-xl border border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-800/50"
              >
                <div>
                  <p className="font-mono font-bold text-neutral-900 dark:text-white">
                    {d.id} • ₹{Number(d.total).toFixed(2)}
                  </p>
                  <p className="text-[11px] text-neutral-500">
                    {d.customer?.name || 'Walk-in'} • {d.cart.length} item(s) • Held at {d.createdAt}
                  </p>
                </div>
                <button
                  onClick={() => handleResumeDraft(d)}
                  className="px-3 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black font-bold"
                >
                  Resume
                </button>
              </div>
            ))
          )}
        </div>
      </Modal>

      {/* Payment Confirmation Modal */}
      <PaymentModal
        isOpen={isPaymentOpen}
        onClose={() => setIsPaymentOpen(false)}
        totalAmount={calculations.grandTotal}
        onConfirm={handlePaymentConfirm}
        loading={submitting}
      />

      {/* Generated Invoice Modal */}
      <InvoiceModal
        isOpen={isInvoiceOpen}
        onClose={() => setIsInvoiceOpen(false)}
        bill={completedBill}
        settings={settings}
      />
    </div>
  );
}
