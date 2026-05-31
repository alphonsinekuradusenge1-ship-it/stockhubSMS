import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Field } from './ui';

const emptyForm = {
  productCode: '',
  productName: '',
  category: '',
  quantityInStock: 0,
  unitPrice: '',
  supplierName: '',
  dateReceived: new Date().toISOString().slice(0, 10),
};

export default function ProductsPage({ onToast, refreshTick }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    const r = await api.get('/api/products');
    setItems(r.data || []);
  };

  useEffect(() => {
    load().catch((e) => onToast('error', e.message));
  }, [refreshTick]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/products', {
        ...form,
        quantityInStock: Number(form.quantityInStock) || 0,
        unitPrice: Number(form.unitPrice),
      });
      onToast('success', 'Product inserted');
      setForm({ ...emptyForm, dateReceived: new Date().toISOString().slice(0, 10) });
      await load();
    } catch (err) {
      onToast('error', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Products — Insert</h2>
        <p className="text-sm text-gray-600 mt-1">Add new products to the inventory (insert only).</p>

        <form onSubmit={submit} className="mt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Field label="Product Code">
            <input className="input" value={form.productCode} onChange={(e) => setForm((p) => ({ ...p, productCode: e.target.value }))} placeholder="P001" required />
          </Field>
          <Field label="Product Name">
            <input className="input" value={form.productName} onChange={(e) => setForm((p) => ({ ...p, productName: e.target.value }))} required />
          </Field>
          <Field label="Category">
            <input className="input" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} placeholder="Electronics" required />
          </Field>
          <Field label="Quantity In Stock">
            <input type="number" min="0" className="input" value={form.quantityInStock} onChange={(e) => setForm((p) => ({ ...p, quantityInStock: e.target.value }))} />
          </Field>
          <Field label="Unit Price (RWF)">
            <input type="number" min="0" step="0.01" className="input" value={form.unitPrice} onChange={(e) => setForm((p) => ({ ...p, unitPrice: e.target.value }))} required />
          </Field>
          <Field label="Supplier Name">
            <input className="input" value={form.supplierName} onChange={(e) => setForm((p) => ({ ...p, supplierName: e.target.value }))} required />
          </Field>
          <Field label="Date Received">
            <input type="date" className="input" value={form.dateReceived} onChange={(e) => setForm((p) => ({ ...p, dateReceived: e.target.value }))} required />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <button type="submit" className="btn-primary">Insert Product</button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm overflow-auto">
        <h3 className="font-semibold mb-3">Product List</h3>
        <table className="min-w-full text-sm">
          <thead className="text-left text-gray-600">
            <tr>
              <th className="py-2 pr-3">Code</th>
              <th className="py-2 pr-3">Name</th>
              <th className="py-2 pr-3">Category</th>
              <th className="py-2 pr-3">Stock</th>
              <th className="py-2 pr-3">Unit Price</th>
              <th className="py-2 pr-3">Supplier</th>
              <th className="py-2">Date Received</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.productCode} className="border-t border-gray-100">
                <td className="py-2 pr-3 font-mono">{it.productCode}</td>
                <td className="py-2 pr-3">{it.productName}</td>
                <td className="py-2 pr-3">{it.category}</td>
                <td className="py-2 pr-3 font-semibold">{it.quantityInStock}</td>
                <td className="py-2 pr-3">{Number(it.unitPrice).toLocaleString()}</td>
                <td className="py-2 pr-3">{it.supplierName}</td>
                <td className="py-2">{it.dateReceived?.slice?.(0, 10) || it.dateReceived}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan="7" className="py-5 text-gray-500">No products yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
