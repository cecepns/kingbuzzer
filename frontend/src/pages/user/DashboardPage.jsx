import React, { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import StatusBadge from '@/components/common/StatusBadge';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber, formatDate } from '@/utils/formatters';
import {
  ShoppingCart,
  History,
  PlusCircle,
  Clock,
  ArrowRight,
  Sparkles,
} from 'lucide-react';

export default function DashboardPage() {
  const { user, refreshProfile } = useAuth();
  const [stats, setStats] = useState({
    total_orders: 0,
    active_orders: 0,
    completed_orders: 0,
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [announcement, setAnnouncement] = useState('');
  const [loading, setLoading] = useState(true);

  const fetchDashboardData = useCallback(async () => {
    setLoading(true);
    try {
      const orderRes = await request.get(API_ENDPOINTS.USER.ORDERS.LIST, { limit: 5 });
      if (orderRes.success) {
        setRecentOrders(orderRes.data);
        const allOrders = orderRes.data;
        const active = allOrders.filter((o) => ['Pending', 'Processing', 'In Progress'].includes(o.status)).length;
        const comp = allOrders.filter((o) => o.status === 'Completed').length;
        setStats({
          total_orders: orderRes.pagination.total,
          active_orders: active,
          completed_orders: comp,
        });
      }

      const setRes = await request.get(API_ENDPOINTS.PUBLIC.SETTINGS);
      if (setRes.success && setRes.data.site_announcement) {
        setAnnouncement(setRes.data.site_announcement);
      }
    } catch (err) {
      console.error('Dashboard data error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshProfile();
    fetchDashboardData();
  }, [refreshProfile, fetchDashboardData]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Announcement Banner */}
      {announcement && (
        <div className="p-4 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] text-slate-900 text-xs sm:text-sm flex items-center gap-3">
          <div className="p-1.5 rounded-lg bg-white border-2 border-slate-900 shrink-0">
            <Sparkles className="w-4 h-4 text-violet-700" />
          </div>
          <span className="leading-relaxed font-bold">{announcement}</span>
        </div>
      )}

      {/* Top Welcome & Saldo Hero Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* Balance Card */}
        <div className="lg:col-span-2 p-6 sm:p-8 rounded-2xl bg-violet-600 text-white border-2 border-slate-900 shadow-[5px_5px_0px_0px_#0f172a] flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs uppercase tracking-wider font-extrabold text-amber-300">
                Saldo Akun Anda
              </span>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black bg-emerald-300 text-slate-900 border-2 border-slate-900 uppercase">
                Aktif
              </span>
            </div>
            <div className="text-3xl sm:text-4xl font-black text-white tracking-tight">
              {formatRupiah(user?.balance || 0)}
            </div>
            <p className="text-xs text-violet-100 font-medium mt-1.5 max-w-md">
              Gunakan saldo Anda untuk memesan seluruh layanan media sosial 24/7 otomatis dan instan.
            </p>
          </div>

          <div className="mt-6 pt-5 border-t-2 border-white/20 flex flex-wrap items-center gap-3">
            <Link
              to="/dashboard/deposit"
              className="neo-btn px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm bg-amber-300 hover:bg-amber-400 text-slate-900 flex items-center gap-2"
            >
              <PlusCircle className="w-4 h-4" />
              <span>Top Up Saldo</span>
            </Link>
            <Link
              to="/dashboard/order"
              className="neo-btn px-5 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm bg-white hover:bg-slate-50 text-slate-900 flex items-center gap-2"
            >
              <ShoppingCart className="w-4 h-4 text-violet-700" />
              <span>Buat Pesanan Baru</span>
            </Link>
          </div>
        </div>

        {/* Quick Order Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-1 gap-4">
          <div className="neo-card-static p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-violet-200 border-2 border-slate-900 flex items-center justify-center text-slate-900 shrink-0">
              <History className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-slate-500 uppercase">Total Pesanan</span>
              <h4 className="text-2xl font-black text-slate-900 mt-0.5">
                {formatNumber(stats.total_orders)}
              </h4>
            </div>
          </div>

          <div className="neo-card-static p-5 flex items-center gap-4">
            <div className="w-12 h-12 rounded-xl bg-amber-300 border-2 border-slate-900 flex items-center justify-center text-slate-900 shrink-0">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <span className="text-xs font-extrabold text-slate-500 uppercase">Diproses</span>
              <h4 className="text-2xl font-black text-slate-900 mt-0.5">
                {formatNumber(stats.active_orders)}
              </h4>
            </div>
          </div>
        </div>
      </div>

      {/* Recent Orders Section */}
      <div className="neo-card-static overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-slate-900 bg-amber-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShoppingCart className="w-4 h-4 text-slate-900" />
            <h3 className="text-sm font-black text-slate-900 tracking-wide">Pesanan Terbaru Anda</h3>
          </div>
          <Link
            to="/dashboard/orders"
            className="text-xs font-extrabold text-violet-700 hover:underline flex items-center gap-1"
          >
            <span>Lihat Semua</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {loading ? (
          <div className="p-8 text-center text-xs font-bold text-slate-500">Memuat riwayat...</div>
        ) : recentOrders.length === 0 ? (
          <div className="py-12 px-4 text-center">
            <div className="w-12 h-12 rounded-2xl bg-amber-200 border-2 border-slate-900 flex items-center justify-center mx-auto mb-3">
              <ShoppingCart className="w-6 h-6 text-slate-900" />
            </div>
            <p className="text-xs text-slate-600 font-bold">Belum ada pesanan yang dibuat.</p>
            <Link
              to="/dashboard/order"
              className="neo-btn mt-4 inline-block px-4 py-2 text-xs font-extrabold bg-violet-600 hover:bg-violet-700 text-white rounded-xl"
            >
              Buat Pesanan Pertama Anda
            </Link>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs sm:text-sm text-slate-700">
              <thead className="bg-[#FFFDF7] text-[11px] font-extrabold text-slate-900 uppercase tracking-wider border-b-2 border-slate-900">
                <tr>
                  <th className="py-3 px-4">Kode Order</th>
                  <th className="py-3 px-4">Layanan</th>
                  <th className="py-3 px-4">Jumlah</th>
                  <th className="py-3 px-4">Total Biaya</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4">Tanggal</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-xs">
                {recentOrders.map((ord) => (
                  <tr key={ord.id} className="hover:bg-amber-50/50 transition-colors">
                    <td className="py-3 px-4 font-mono font-extrabold text-violet-700">
                      {ord.order_code}
                    </td>
                    <td className="py-3 px-4 max-w-xs truncate text-slate-900 font-bold">
                      {ord.service_name}
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-slate-800">
                      {formatNumber(ord.quantity)}
                    </td>
                    <td className="py-3 px-4 font-black text-slate-900">
                      {formatRupiah(ord.price_idr)}
                    </td>
                    <td className="py-3 px-4 whitespace-nowrap">
                      <StatusBadge status={ord.status} />
                    </td>
                    <td className="py-3 px-4 text-slate-500 font-medium whitespace-nowrap">
                      {formatDate(ord.created_at)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
