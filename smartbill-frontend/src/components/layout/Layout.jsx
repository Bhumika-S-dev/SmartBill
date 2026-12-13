import React, { useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import Sidebar from './Sidebar';
import Navbar from './Navbar';

export default function Layout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();

  const getPageTitle = (pathname) => {
    switch (pathname) {
      case '/dashboard':
        return 'Dashboard Overview';
      case '/billing':
        return 'New Bill (Point of Sale)';
      case '/products':
        return 'Product Catalog';
      case '/categories':
        return 'Category Management';
      case '/customers':
        return 'Customer Directory';
      case '/inventory':
        return 'Stock & Inventory Audit';
      case '/history':
        return 'Invoice History & Transactions';
      case '/reports':
        return 'Sales & Profit Analytics';
      case '/settings':
        return 'Store & System Settings';
      default:
        if (pathname.startsWith('/invoice/')) return 'Invoice Details';
        return 'SmartBill Pro';
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-[#F8F8F8] dark:bg-[#111111]">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="flex flex-1 flex-col overflow-hidden">
        <Navbar
          onMenuClick={() => setSidebarOpen(true)}
          title={getPageTitle(location.pathname)}
        />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
