import React, { useState, useEffect, useRef } from 'react';
import { Menu, Sun, Moon, Bell, Store, ShoppingCart, User, AlertTriangle, ArrowRight } from 'lucide-react';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { settingsService, productService } from '../../services/api';

export default function Navbar({ onMenuClick, title = 'Dashboard' }) {
  const { isDark, toggleTheme } = useTheme();
  const { user } = useAuth();
  const navigate = useNavigate();
  const [storeName, setStoreName] = useState('SmartBill Retail');
  const [lowStockItems, setLowStockItems] = useState([]);
  const [notifOpen, setNotifOpen] = useState(false);
  const notifRef = useRef(null);

  useEffect(() => {
    settingsService.getPublic()
      .then((res) => {
        if (res.data?.shopName) setStoreName(res.data.shopName);
      })
      .catch(() => {});

    productService.getLowStock()
      .then((res) => {
        if (res.data) setLowStockItems(res.data);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  return (
    <header className="sticky top-0 z-30 flex h-16 w-full items-center justify-between border-b border-[#E5E5E5] dark:border-[#262626] bg-white/95 dark:bg-[#171717]/95 px-4 lg:px-8 backdrop-blur-md">
      {/* Left Section: Menu Toggle + Title */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-2 text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-[#262626] lg:hidden"
          aria-label="Open navigation menu"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div>
          <h2 className="text-base font-bold text-[#111111] dark:text-white tracking-tight">{title}</h2>
          <div className="flex items-center gap-1.5 text-[11px] text-[#737373] dark:text-neutral-400">
            <Store className="h-3 w-3" />
            <span>{storeName}</span>
          </div>
        </div>
      </div>

      {/* Right Section: Actions + Notifications + Theme + Profile */}
      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick POS button */}
        <button
          onClick={() => navigate('/billing')}
          className="hidden sm:inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-[#111111] dark:bg-white text-white dark:text-black text-xs font-semibold hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors shadow-sm"
        >
          <ShoppingCart className="h-3.5 w-3.5" />
          <span>New Bill</span>
        </button>

        {/* Low-Stock Notification Bell */}
        <div className="relative" ref={notifRef}>
          <button
            onClick={() => setNotifOpen(!notifOpen)}
            className="relative rounded-lg p-2 text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-[#262626] transition-colors"
            title="Stock Alerts"
            aria-label="Stock alerts"
          >
            <Bell className="h-4 w-4" />
            {lowStockItems.length > 0 && (
              <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-amber-500 px-1 text-[9px] font-black text-white">
                {lowStockItems.length > 99 ? '99+' : lowStockItems.length}
              </span>
            )}
          </button>

          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#171717] shadow-2xl overflow-hidden z-50">
              <div className="flex items-center justify-between px-4 py-3 border-b border-neutral-100 dark:border-neutral-800">
                <span className="text-xs font-bold text-neutral-900 dark:text-white flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 text-amber-500" />
                  Low Stock Alerts ({lowStockItems.length})
                </span>
                <button
                  onClick={() => {
                    setNotifOpen(false);
                    navigate('/inventory');
                  }}
                  className="text-[11px] font-semibold text-neutral-500 hover:text-black dark:hover:text-white flex items-center gap-1"
                >
                  <span>Inventory</span>
                  <ArrowRight className="h-3 w-3" />
                </button>
              </div>

              <div className="max-h-64 overflow-y-auto divide-y divide-neutral-100 dark:divide-neutral-800">
                {lowStockItems.length === 0 ? (
                  <p className="py-6 text-center text-xs text-neutral-400">All products are well-stocked</p>
                ) : (
                  lowStockItems.slice(0, 8).map((item) => (
                    <div
                      key={item.productId}
                      onClick={() => {
                        setNotifOpen(false);
                        navigate('/inventory');
                      }}
                      className="px-4 py-2.5 flex items-center justify-between hover:bg-neutral-50 dark:hover:bg-neutral-800/50 cursor-pointer text-xs"
                    >
                      <div className="min-w-0 pr-2">
                        <p className="font-semibold text-neutral-900 dark:text-white truncate">{item.name}</p>
                        <p className="text-[10px] text-neutral-400 font-mono">{item.productId}</p>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded font-mono text-[10px] font-bold shrink-0 ${
                          item.stock <= 0
                            ? 'bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-400'
                            : 'bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-400'
                        }`}
                      >
                        {item.stock <= 0 ? 'OUT' : `${item.stock} left`}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Dark / Light Mode Toggle */}
        <button
          onClick={toggleTheme}
          className="rounded-lg p-2 text-neutral-600 hover:bg-neutral-100 dark:text-neutral-300 dark:hover:bg-[#262626] transition-colors"
          title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
          aria-label="Toggle theme"
        >
          {isDark ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4 text-neutral-700" />}
        </button>

        {/* Profile Pill */}
        <div className="flex items-center gap-2 pl-2 border-l border-neutral-200 dark:border-neutral-800">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-neutral-900 dark:bg-white text-white dark:text-black font-semibold text-xs">
            {user?.name ? user.name.charAt(0).toUpperCase() : <User className="h-4 w-4" />}
          </div>
          <div className="hidden md:block text-left">
            <p className="text-xs font-semibold text-[#111111] dark:text-white leading-none">{user?.name || 'Cashier'}</p>
            <p className="text-[10px] text-[#737373] dark:text-neutral-400 font-medium leading-tight mt-0.5">{user?.role || 'Staff'}</p>
          </div>
        </div>
      </div>
    </header>
  );
}
