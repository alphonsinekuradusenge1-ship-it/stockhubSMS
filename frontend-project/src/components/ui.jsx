import React, { useEffect, useState } from 'react';

export function Field({ label, children }) {
  return (
    <label className="block">
      <div className="text-sm text-gray-700 mb-1">{label}</div>
      {children}
    </label>
  );
}

export function NavButton({ active, onClick, children }) {
  return (
    <button
      onClick={onClick}
      className={
        'px-3 py-2 rounded-md text-sm font-medium transition-colors ' +
        (active ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-100 text-gray-800 border border-gray-200')
      }
    >
      {children}
    </button>
  );
}

export function Toast({ toast }) {
  if (!toast) return null;
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50">
      <div
        className={
          'px-4 py-2 rounded-md text-sm shadow ' +
          (toast.type === 'success' ? 'bg-green-600 text-white' : 'bg-red-600 text-white')
        }
      >
        {toast.msg}
      </div>
    </div>
  );
}

export function useToast() {
  const [toast, setToast] = useState(null);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 2500);
    return () => clearTimeout(t);
  }, [toast]);
  return {
    toast,
    show: (type, msg) => setToast({ type, msg }),
  };
}
