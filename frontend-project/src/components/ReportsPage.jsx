import React, { useEffect, useState } from 'react';
import api from '../api/client';

const PERIODS = [
  { id: 'daily', label: 'Daily' },
  { id: 'weekly', label: 'Weekly' },
  { id: 'monthly', label: 'Monthly' },
];

const REPORTS = [
  { id: 'stock', label: 'Available Stock', path: '/api/reports/stock' },
  { id: 'stock-in', label: 'Stock In', path: '/api/reports/stock-in' },
  { id: 'stock-out', label: 'Stock Out', path: '/api/reports/stock-out' },
];

export default function ReportsPage({ onToast, refreshTick }) {
  const [period, setPeriod] = useState('daily');
  const [reportType, setReportType] = useState('stock');
  const [data, setData] = useState([]);
  const [summary, setSummary] = useState(null);

  const load = async () => {
    const cfg = REPORTS.find((r) => r.id === reportType);
    const r = await api.get(cfg.path, { params: { period } });
    setData(r.data || []);
    setSummary(r.summary || null);
  };

  useEffect(() => {
    load().catch((e) => onToast('error', e.message));
  }, [period, reportType, refreshTick]);

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Reports</h2>
        <p className="text-sm text-gray-600 mt-1">Daily, weekly and monthly inventory reports.</p>

        <div className="mt-4 flex flex-wrap gap-2">
          {REPORTS.map((r) => (
            <button
              key={r.id}
              onClick={() => setReportType(r.id)}
              className={'px-3 py-1.5 rounded-md text-sm border ' + (reportType === r.id ? 'bg-blue-600 text-white border-blue-600' : 'border-gray-200 hover:bg-gray-50')}
            >
              {r.label}
            </button>
          ))}
        </div>

        <div className="mt-3 flex flex-wrap gap-2">
          {PERIODS.map((p) => (
            <button
              key={p.id}
              onClick={() => setPeriod(p.id)}
              className={'px-3 py-1.5 rounded-md text-sm border ' + (period === p.id ? 'bg-gray-800 text-white border-gray-800' : 'border-gray-200 hover:bg-gray-50')}
            >
              {p.label}
            </button>
          ))}
        </div>

        {summary && (
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
            {Object.entries(summary).map(([key, val]) => (
              <div key={key} className="bg-gray-50 rounded-md p-3 text-sm">
                <div className="text-gray-500 capitalize">{key.replace(/([A-Z])/g, ' $1')}</div>
                <div className="font-semibold text-lg">{Number(val || 0).toLocaleString()}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm overflow-auto">
        {reportType === 'stock' ? (
          <table className="min-w-full text-sm">
            <thead className="text-left text-gray-600">
              <tr>
                <th className="py-2 pr-3">Code</th>
                <th className="py-2 pr-3">Name</th>
                <th className="py-2 pr-3">Category</th>
                <th className="py-2 pr-3">In Stock</th>
                <th className="py-2 pr-3">Unit Price</th>
                <th className="py-2">Supplier</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.productCode} className="border-t border-gray-100">
                  <td className="py-2 pr-3 font-mono">{p.productCode}</td>
                  <td className="py-2 pr-3">{p.productName}</td>
                  <td className="py-2 pr-3">{p.category}</td>
                  <td className="py-2 pr-3 font-semibold">{p.quantityInStock}</td>
                  <td className="py-2 pr-3">{Number(p.unitPrice).toLocaleString()}</td>
                  <td className="py-2">{p.supplierName}</td>
                </tr>
              ))}
              {data.length === 0 && <tr><td colSpan="6" className="py-5 text-gray-500">No data for this period.</td></tr>}
            </tbody>
          </table>
        ) : (
          <table className="min-w-full text-sm">
            <thead className="text-left text-gray-600">
              <tr>
                <th className="py-2 pr-3">Date</th>
                <th className="py-2 pr-3">Product</th>
                <th className="py-2 pr-3">Warehouse</th>
                <th className="py-2 pr-3">Type</th>
                <th className="py-2">Quantity</th>
              </tr>
            </thead>
            <tbody>
              {data.map((r) => (
                <tr key={r.id} className="border-t border-gray-100">
                  <td className="py-2 pr-3">{new Date(r.transactionDate).toLocaleString()}</td>
                  <td className="py-2 pr-3">{r.productCode} — {r.productName}</td>
                  <td className="py-2 pr-3">{r.warehouseCode} — {r.warehouseName}</td>
                  <td className="py-2 pr-3">{r.transactionType}</td>
                  <td className="py-2">{r.quantityMoved}</td>
                </tr>
              ))}
              {data.length === 0 && <tr><td colSpan="5" className="py-5 text-gray-500">No data for this period.</td></tr>}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
