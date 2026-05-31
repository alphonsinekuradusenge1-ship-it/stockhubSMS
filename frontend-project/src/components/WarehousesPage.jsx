import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Field } from './ui';

const emptyForm = { warehouseCode: '', warehouseName: '', warehouseLocation: '' };

export default function WarehousesPage({ onToast, refreshTick }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(emptyForm);

  const load = async () => {
    const r = await api.get('/api/warehouses');
    setItems(r.data || []);
  };

  useEffect(() => {
    load().catch((e) => onToast('error', e.message));
  }, [refreshTick]);

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post('/api/warehouses', form);
      onToast('success', 'Warehouse inserted');
      setForm(emptyForm);
      await load();
    } catch (err) {
      onToast('error', err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm">
        <h2 className="text-lg font-semibold">Warehouses — Insert</h2>
        <p className="text-sm text-gray-600 mt-1">Register warehouse locations (insert only).</p>

        <form onSubmit={submit} className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
          <Field label="Warehouse Code">
            <input className="input" value={form.warehouseCode} onChange={(e) => setForm((p) => ({ ...p, warehouseCode: e.target.value }))} placeholder="W001" required />
          </Field>
          <Field label="Warehouse Name">
            <input className="input" value={form.warehouseName} onChange={(e) => setForm((p) => ({ ...p, warehouseName: e.target.value }))} required />
          </Field>
          <Field label="Warehouse Location">
            <input className="input" value={form.warehouseLocation} onChange={(e) => setForm((p) => ({ ...p, warehouseLocation: e.target.value }))} placeholder="Kigali City" required />
          </Field>
          <div className="md:col-span-3">
            <button type="submit" className="btn-primary">Insert Warehouse</button>
          </div>
        </form>
      </div>

      <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm overflow-auto">
        <h3 className="font-semibold mb-3">Warehouse List</h3>
        <table className="min-w-full text-sm">
          <thead className="text-left text-gray-600">
            <tr>
              <th className="py-2 pr-3">Code</th>
              <th className="py-2 pr-3">Name</th>
              <th className="py-2">Location</th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.warehouseCode} className="border-t border-gray-100">
                <td className="py-2 pr-3 font-mono">{it.warehouseCode}</td>
                <td className="py-2 pr-3">{it.warehouseName}</td>
                <td className="py-2">{it.warehouseLocation}</td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan="3" className="py-5 text-gray-500">No warehouses yet.</td></tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
