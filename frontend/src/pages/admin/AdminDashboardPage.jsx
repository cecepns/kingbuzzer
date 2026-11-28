import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import StatusBadge from '@/components/common/StatusBadge';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  ShoppingBag,
  CreditCard,
  TrendingUp,
  DollarSign,
  Clock,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';

export default function AdminDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboard();
  }, []);

  const fetchDashboard = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.ADMIN.DASHBOARD);
      if (res.success && res.data) {
        setData(res.data);
      }
    } catch (err) {
      console.error('Admin dashboard error:', err);
      toast.error('Gagal memuat dashboard admin');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Ringkasan Statistik Panel
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
            Pantau perputaran saldo, order harian, dan koneksi provider Just Another Panel (JAP).
          </p>
        </div>
        <button
          type="button"
          onClick={fetchDashboard}
          className="neo-btn px-4 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-xs font-extrabold text-slate-900 flex items-center gap-2 self-start sm:self-auto cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-violet-600' : ''}`} />
          <span>Segarkan Data</span>
        </button>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="neo-card-static p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Total Pendapatan</span>
            <div className="p-2 rounded-xl bg-violet-200 border-2 border-slate-900 text-slate-900">
              <TrendingUp className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {formatRupiah(data?.total_revenue || 0)}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Akumulasi seluruh pesanan masuk</p>
        </div>

        <div className="neo-card-static p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Saldo Pengguna</span>
            <div className="p-2 rounded-xl bg-cyan-200 border-2 border-slate-900 text-slate-900">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 tracking-tight">
            {formatRupiah(data?.total_user_balances || 0)}
          </div>
          <p className="text-[11px] text-slate-500 font-medium mt-1">Total saldo di akun semua pengguna</p>
        </div>

        <div className="neo-card-static p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider">Total Pesanan</span>
            <div className="p-2 rounded-xl bg-emerald-200 border-2 border-slate-900 text-slate-900">
              <ShoppingBag className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-slate-900 font-mono tracking-tight">
            {formatNumber(data?.total_orders || 0)}
          </div>
          <div className="flex items-center gap-2 mt-1 text-[11px]">
            <span className="text-amber-700 font-extrabold">{data?.active_orders || 0} aktif</span>
            <span className="text-slate-300">•</span>
            <span className="text-emerald-700 font-extrabold">{data?.completed_orders || 0} selesai</span>
          </div>
        </div>

        <div className="rounded-2xl bg-violet-600 text-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] p-5">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[11px] font-extrabold text-amber-300 uppercase tracking-wider">Saldo Provider JAP</span>
            <div className="p-2 rounded-xl bg-amber-300 border-2 border-slate-900 text-slate-900">
              <DollarSign className="w-4 h-4" />
            </div>
          </div>
          <div className="text-2xl font-black text-white font-mono tracking-tight">
            {data?.jap_balance ? (typeof data.jap_balance === 'number' ? `$ ${data.jap_balance.toFixed(2)}` : data.jap_balance) : '$ 0.00'}
          </div>
          <div className="flex items-center justify-between mt-1 text-[11px]">
            <span className="text-violet-100 font-medium">JustAnotherPanel</span>
            <Link to="/admin/settings" className="text-amber-300 font-extrabold underline hover:text-white">
              Cek API Key →
            </Link>
          </div>
        </div>
      </div>

      {/* Pending Deposits Notice if any */}
      {data?.pending_deposits > 0 && (
        <div className="p-4 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] text-slate-900 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 text-xs sm:text-sm font-bold">
            <Clock className="w-5 h-5 text-slate-900 shrink-0" />
            <span>Ada <strong>{data.pending_deposits} permintaan deposit saldo</strong> yang menunggu verifikasi admin.</span>
          </div>
          <Link
            to="/admin/deposits"
            className="neo-btn px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-900 text-xs font-extrabold whitespace-nowrap"
          >
            Buka Deposit
          </Link>
        </div>
      )}

      {/* Two columns: Recent Orders & Recent Deposits */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="neo-card-static overflow-hidden">
          <div className="px-6 py-4 border-b-2 border-slate-900 bg-amber-100 flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 tracking-wide">Pesanan Terbaru Masuk</h3>
            <Link to="/admin/orders" className="text-xs font-extrabold text-violet-700 hover:underline flex items-center gap-1">
              <span>Semua Pesanan</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-[#FFFDF7] text-[10px] font-extrabold text-slate-700 uppercase tracking-wider border-b-2 border-slate-900">
                <tr>
                  <th className="py-3 px-4">Order</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Biaya</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data?.recent_orders?.map((ord) => (
                  <tr key={ord.id} className="hover:bg-amber-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-violet-700">
                      {ord.order_code}
                    </td>
                    <td className="py-3 px-4 text-slate-900 font-bold">
                      @{ord.username}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-900">
                      {formatRupiah(ord.price_idr)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={ord.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Recent Deposits */}
        <div className="neo-card-static overflow-hidden">
          <div className="px-6 py-4 border-b-2 border-slate-900 bg-cyan-100 flex items-center justify-between">
            <h3 className="text-sm font-black text-slate-900 tracking-wide">Deposit Terbaru</h3>
            <Link to="/admin/deposits" className="text-xs font-extrabold text-violet-700 hover:underline flex items-center gap-1">
              <span>Semua Deposit</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700">
              <thead className="bg-[#FFFDF7] text-[10px] font-extrabold text-slate-700 uppercase tracking-wider border-b-2 border-slate-900">
                <tr>
                  <th className="py-3 px-4">Kode</th>
                  <th className="py-3 px-4">User</th>
                  <th className="py-3 px-4">Transfer</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {data?.recent_deposits?.map((dep) => (
                  <tr key={dep.id} className="hover:bg-amber-50/60 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-violet-700">
                      {dep.deposit_code}
                    </td>
                    <td className="py-3 px-4 text-slate-900 font-bold">
                      @{dep.username}
                    </td>
                    <td className="py-3 px-4 font-extrabold text-slate-900">
                      {formatRupiah(dep.total_transfer)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={dep.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
