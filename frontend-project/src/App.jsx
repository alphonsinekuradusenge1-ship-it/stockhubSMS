import React, { useEffect, useState } from 'react';
import api from './api/client';
import LoginPage from './components/LoginPage';
import ProductsPage from './components/ProductsPage';
import WarehousesPage from './components/WarehousesPage';
import TransactionsPage from './components/TransactionsPage';
import ReportsPage from './components/ReportsPage';
import { NavButton, Toast, useToast } from './components/ui';

export default function App() {
  const { toast, show } = useToast();
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('sms_user');
    return saved ? JSON.parse(saved) : null;
  });
  const [page, setPage] = useState('products');
  const [refreshTick, setRefreshTick] = useState(0);
  const [setupDone, setSetupDone] = useState(false);

  const requestRefresh = () => setRefreshTick((t) => t + 1);

  useEffect(() => {
    api.post('/api/setup-db')
      .then(() => setSetupDone(true))
      .catch((e) => show('error', e.message));
  }, []);

  const handleLogin = (u) => {
    setUser(u);
    localStorage.setItem('sms_user', JSON.stringify(u));
    setPage('products');
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('sms_user');
    setPage('products');
  };

  if (!user) {
    return (
      <>
        <LoginPage onLogin={handleLogin} onToast={show} />
        <Toast toast={toast} />
      </>
    );
  }

  let content = null;
  if (page === 'products') content = <ProductsPage onToast={show} refreshTick={refreshTick} />;
  else if (page === 'warehouses') content = <WarehousesPage onToast={show} refreshTick={refreshTick} />;
  else if (page === 'transactions') content = <TransactionsPage onToast={show} refreshTick={refreshTick} requestRefresh={requestRefresh} />;
  else if (page === 'reports') content = <ReportsPage onToast={show} refreshTick={refreshTick} />;

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 sticky top-0 z-40">
        <div className="max-w-6xl mx-auto px-4 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <div className="text-xl font-bold text-gray-900">StockHub Ltd — SMS</div>
            <div className="text-xs text-gray-500">Stock Management System | {user.username}</div>
          </div>
          <nav className="flex items-center gap-2 flex-wrap">
            <NavButton active={page === 'products'} onClick={() => setPage('products')}>Products</NavButton>
            <NavButton active={page === 'warehouses'} onClick={() => setPage('warehouses')}>Warehouses</NavButton>
            <NavButton active={page === 'transactions'} onClick={() => setPage('transactions')}>Transactions</NavButton>
            <NavButton active={page === 'reports'} onClick={() => setPage('reports')}>Reports</NavButton>
            <NavButton active={false} onClick={handleLogout}>Logout</NavButton>
          </nav>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-6">
        {!setupDone && (
          <div className="mb-4 bg-yellow-50 border border-yellow-200 text-yellow-800 px-4 py-3 rounded-md text-sm">
            Setting up database SMS… Check MySQL is running if this persists.
          </div>
        )}
        {content}
      </main>

      <Toast toast={toast} />
    </div>
  );
}
