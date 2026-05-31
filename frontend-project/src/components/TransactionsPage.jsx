import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Field } from './ui';

function emptyForm() {
  return {
    productCode: '',
    warehouseCode: '',
    transactionType: 'IN',
    quantityMoved: 1,
    transactionDate: new Date().toISOString().slice(0, 16),
  };
}

export default function TransactionsPage({ onToast, refreshTick, requestRefresh }) {
  const [products, setProducts] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [rows, setRows] = useState([]);
  const [form, setForm] = useState(emptyForm());
  const [editingId, setEditingId] = useState(null);

  const loadAll = async () => {
    const [p, w, t] = await Promise.all([
      api.get('/api/products'),
      api.get('/api/warehouses'),
      api.get('/api/transactions'),
    ]);
    setProducts(p.data || []);
    setWarehouses(w.data || []);
    setRows(t.data || []);
  };

  useEffect(() => {
    loadAll().catch((e) => onToast('error', e.message));
  }, [refreshTick]);

  useEffect(() => {
    if (!products.length || !warehouses.length) return;
    setForm((prev) => ({
      ...prev,
      productCode: prev.productCode || products[0].productCode,
      warehouseCode: prev.warehouseCode || warehouses[0].warehouseCode,
    }));
  }, [products, warehouses]);

  const resetForm = () => {
    setEditingId(null);
    setForm(emptyForm());
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        ...form,
        quantityMoved: Number(form.quantityMoved),
        transactionDate: form.transactionDate.replace('T', ' ') + ':00',
      };

      if (editingId) {
        await api.put(`/api/transactions/${editingId}`, payload);
        onToast('success', 'Transaction updated');
      } else {
        await api.post('/api/transactions', payload);
        onToast('success', 'Transaction inserted');
      }
      resetForm();
      requestRefresh();
    } catch (err) {
      onToast('error', err.message);
    }
  };

  const startEdit = (row) => {
    setEditingId(row.id);
    setForm({
      productCode: row.productCode,
      warehouseCode: row.warehouseCode,
      transactionType: row.transactionType,
      quantityMoved: row.quantityMoved,
      transactionDate: row.transactionDate?.slice?.(0, 16) || new Date().toISOString().slice(0, 16),
    });
  };

  const remove = async (id) => {
    if (!window.confirm('Delete this transaction? Stock will be adjusted.')) return;
    try {
      await api.delete(`/api/transactions/${id}`);
      onToast('success', 'Transaction deleted');
      requestRefresh();
    } catch (err) {
      onToast('error', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <h2 className="text-lg font-semibold">{editingId ? 'Update Transaction' : 'Transactions — Insert'}</h2>
        <p className="text-sm text-gray-600 mt-1">Full CRUD: insert, retrieve, update and delete stock movements.</p>

        <form onSubmit={submit} className="mt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          <Field label="Product">
            <select className="input" value={form.productCode} onChange={(e) => setForm((p) => ({ ...p, productCode: e.target.value }))} required>
              {products.map((p) => (
                <option key={p.productCode} value={p.productCode}>{p.productCode} — {p.productName}</option>
              ))}
            </select>
          </Field>
          <Field label="Warehouse">
            <select className="input" value={form.warehouseCode} onChange={(e) => setForm((p) => ({ ...p, warehouseCode: e.target.value }))} required>
              {warehouses.map((w) => (
                <option key={w.warehouseCode} value={w.warehouseCode}>{w.warehouseCode} — {w.warehouseName}</option>
              ))}
            </select>
          </Field>
          <Field label="Transaction Type">
            <select className="input" value={form.transactionType} onChange={(e) => setForm((p) => ({ ...p, transactionType: e.target.value }))}>
              <option value="IN">IN (Stock In)</option>
              <option value="OUT">OUT (Stock Out)</option>
            </select>
          </Field>
          <Field label="Quantity Moved">
            <input type="number" min="1" className="input" value={form.quantityMoved} onChange={(e) => setForm((p) => ({ ...p, quantityMoved: e.target.value }))} required />
          </Field>
          <Field label="Transaction Date">
            <input type="datetime-local" className="input" value={form.transactionDate} onChange={(e) => setForm((p) => ({ ...p, transactionDate: e.target.value }))} required />
          </Field>
          <div className="md:col-span-2 lg:col-span-3 flex gap-2">
            <button type="submit" className="btn-primary">{editingId ? 'Update' : 'Insert Transaction'}</button>
            {editingId && (
              <button type="button" onClick={resetForm} className="px-4 py-2 rounded-md text-sm border border-gray-300 hover:bg-gray-50">Cancel</button>
            )}
          </div>
        </form>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm overflow-auto">
        <h3 className="font-semibold mb-3">Transaction History</h3>
        <table className="min-w-full text-sm">
          <thead className="text-left text-gray-600">
            <tr>
              <th className="py-2 pr-3">Date</th>
              <th className="py-2 pr-3">Product</th>
              <th className="py-2 pr-3">Warehouse</th>
              <th className="py-2 pr-3">Type</th>
              <th className="py-2 pr-3">Qty</th>
              <th className="py-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t border-gray-100">
                <td className="py-2 pr-3 whitespace-nowrap">{new Date(r.transactionDate).toLocaleString()}</td>
                <td className="py-2 pr-3">{r.productCode} — {r.productName}</td>
                <td className="py-2 pr-3">{r.warehouseCode} — {r.warehouseName}</td>
                <td className="py-2 pr-3 font-semibold">
                  <span className={r.transactionType === 'IN' ? 'text-green-700' : 'text-red-700'}>{r.transactionType}</span>
                </td>
                <td className="py-2 pr-3">{r.quantityMoved}</td>
                <td className="py-2">
                  <div className="flex gap-2">
                    <button onClick={() => startEdit(r)} className="text-xs px-2 py-1 rounded border border-gray-200 hover:bg-gray-50">Edit</button>
                    <button onClick={() => remove(r.id)} className="text-xs px-2 py-1 rounded border border-red-200 text-red-700 hover:bg-red-50">Delete</button>
                  </div>
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr><td colSpan="6" className="py-5 text-gray-500">No transactions yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
