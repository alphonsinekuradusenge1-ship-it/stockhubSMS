import React, { useEffect, useState } from 'react';
import api from '../api/client';
import { Field } from './ui';

export default function LoginPage({ onLogin, onToast }) {
  const [form, setForm] = useState({ username: 'manager', password: 'password123' });
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await api.post('/api/auth/login', form);
      onLogin(r.user);
      onToast('success', `Welcome, ${r.user.username}`);
    } catch (err) {
      onToast('error', err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-gray-100 px-4">
      <div className="w-full max-w-md bg-white border border-gray-200 rounded-xl shadow-sm p-6">
        <h1 className="text-2xl font-bold text-gray-900">StockHub Ltd</h1>
        <p className="text-sm text-gray-600 mt-1">Stock Management System — Kigali, Rwanda</p>

        <form onSubmit={submit} className="mt-6 space-y-4">
          <Field label="Username">
            <input
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              value={form.username}
              onChange={(e) => setForm((p) => ({ ...p, username: e.target.value }))}
              autoComplete="username"
            />
          </Field>
          <Field label="Password">
            <input
              type="password"
              className="w-full border border-gray-300 rounded-md px-3 py-2 text-sm"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
              autoComplete="current-password"
            />
          </Field>
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-2.5 rounded-md text-sm font-medium"
          >
            {loading ? 'Signing in…' : 'Login'}
          </button>
        </form>

        <p className="text-xs text-gray-500 mt-4">Default account: manager / password123</p>
      </div>
    </div>
  );
}
