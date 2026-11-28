import React, { useState } from 'react';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import StatusBadge from '@/components/common/StatusBadge';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber, formatDate } from '@/utils/formatters';
import {
  Search,
  PackageCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import toast from 'react-hot-toast';

export default function TrackOrderPage() {
  const [orderCode, setOrderCode] = useState('');
  const [orderData, setOrderData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [checkingStatus, setCheckingStatus] = useState(false);
  const [error, setError] = useState(null);

  const handleTrack = async (e) => {
    e.preventDefault();
    if (!orderCode.trim()) return;

    setLoading(true);
    setError(null);
    setOrderData(null);

    try {
      const res = await request.get(API_ENDPOINTS.PUBLIC.TRACK_ORDER(encodeURIComponent(orderCode.trim())));
      if (res.success && res.data) {
        setOrderData(res.data);
      } else {
        setError(res.message || 'Pesanan tidak ditemukan.');
      }
    } catch (err) {
      setError(err.message || 'Pesanan dengan kode tersebut tidak ditemukan.');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckLatestStatus = async () => {
    if (!orderData?.order_code || checkingStatus) return;
    setCheckingStatus(true);
    try {
      const res = await request.post(
        API_ENDPOINTS.PUBLIC.CHECK_TRACK_ORDER(encodeURIComponent(orderData.order_code))
      );
      if (res.success) {
        if (res.data) setOrderData(res.data);
        if (res.cached) {
          toast(res.message || 'Status baru saja diperiksa.', { icon: '⏳' });
        } else {
          toast.success(res.message || 'Status pesanan berhasil diperbarui!');
        }
      } else {
        toast.error(res.message || 'Gagal memeriksa status pesanan.');
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memeriksa status ke provider.');
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dot-grid text-slate-900">
      <Navbar />

      {/* Header Banner */}
      <div className="bg-white border-b-2 border-slate-900">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-300 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] mb-3">
            <PackageCheck className="w-3.5 h-3.5 text-slate-900" />
            <span className="text-[11px] font-black text-slate-900 tracking-wider uppercase">Pelacakan Real-time</span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            Lacak Status Pesanan
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-medium mt-2 max-w-lg mx-auto leading-relaxed">
            Masukkan kode pesanan unik Anda untuk melihat progres pengerjaan secara real-time tanpa perlu login.
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-3xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {/* Search form */}
        <form onSubmit={handleTrack} className="max-w-lg mx-auto mb-10">
          <div className="flex gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={orderCode}
                onChange={(e) => setOrderCode(e.target.value)}
                placeholder="Contoh: KB-20261012-0001"
                className="w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-4 py-3 text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400 shadow-[3px_3px_0px_0px_#0f172a]"
              />
            </div>
            <button
              type="submit"
              disabled={loading || !orderCode.trim()}
              className="neo-btn px-6 py-3 rounded-xl text-sm font-extrabold bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50 flex items-center gap-2 shrink-0 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Mencari...
                </span>
              ) : (
                'Lacak'
              )}
            </button>
          </div>
        </form>

        {/* Error */}
        {error && (
          <div className="max-w-lg mx-auto p-4 rounded-xl bg-rose-50 border-2 border-rose-600 text-rose-700 font-semibold flex items-center gap-3 text-sm mb-8 shadow-[3px_3px_0px_0px_#e11d48]">
            <AlertCircle className="w-5 h-5 shrink-0" />
            <p>{error}</p>
          </div>
        )}

        {/* Order Result */}
        {orderData && (
          <div className="max-w-lg mx-auto neo-card-static overflow-hidden animate-fade-in-up">
            {/* Header */}
            <div className="p-5 bg-amber-100 border-b-2 border-slate-900 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-bold text-slate-600 mb-0.5">Kode Pesanan</p>
                <p className="text-base font-black text-slate-900 font-mono">{orderData.order_code}</p>
              </div>
              <div className="flex items-center gap-2">
                <StatusBadge status={orderData.status} />
                {['Pending', 'Processing', 'In Progress'].includes(orderData.status) && (
                  <button
                    type="button"
                    onClick={handleCheckLatestStatus}
                    disabled={checkingStatus}
                    className="neo-btn px-3 py-1.5 rounded-xl bg-white hover:bg-amber-50 text-slate-900 text-xs font-extrabold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                    title="Cek Status Terbaru ke Provider"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${checkingStatus ? 'animate-spin' : ''}`} />
                    <span>{checkingStatus ? 'Cek...' : 'Cek Status'}</span>
                  </button>
                )}
              </div>
            </div>

            {/* Details */}
            <div className="p-5 space-y-4">
              <div>
                <p className="text-xs font-bold text-slate-500 mb-1">Nama Layanan</p>
                <p className="text-sm font-extrabold text-slate-900">{orderData.service_name}</p>
                <span className="text-[10px] font-extrabold text-violet-800 bg-violet-100 border border-slate-900 px-2 py-0.5 rounded-md mt-1.5 inline-block">
                  {orderData.category}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-4 p-4 rounded-xl bg-slate-50 border-2 border-slate-900 text-xs">
                <div>
                  <span className="text-slate-500 block font-semibold">Target Link:</span>
                  <a href={orderData.target_link} target="_blank" rel="noopener noreferrer" className="text-violet-700 hover:underline break-all font-bold">
                    {orderData.target_link?.length > 40 ? `${orderData.target_link.slice(0, 40)}...` : orderData.target_link}
                  </a>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Jumlah:</span>
                  <span className="font-black text-slate-900">{formatNumber(orderData.quantity)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Harga Total:</span>
                  <span className="font-black text-violet-700">{formatRupiah(orderData.price_idr)}</span>
                </div>
                <div>
                  <span className="text-slate-500 block font-semibold">Tanggal Order:</span>
                  <span className="font-bold text-slate-700">{formatDate(orderData.created_at)}</span>
                </div>
              </div>

              {/* Progress */}
              <div className="grid grid-cols-2 gap-4 text-xs">
                <div className="p-3.5 rounded-xl bg-emerald-100 border-2 border-slate-900">
                  <div className="flex items-center gap-1.5 mb-1 text-emerald-800">
                    <CheckCircle2 className="w-4 h-4" />
                    <span className="font-extrabold">Start Count</span>
                  </div>
                  <p className="font-black text-slate-900 text-sm">{formatNumber(orderData.start_count || 0)}</p>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-100 border-2 border-slate-900">
                  <div className="flex items-center gap-1.5 mb-1 text-amber-900">
                    <Clock className="w-4 h-4" />
                    <span className="font-extrabold">Remains</span>
                  </div>
                  <p className="font-black text-slate-900 text-sm">{formatNumber(orderData.remains || 0)}</p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Initial empty state */}
        {!orderData && !error && !loading && (
          <div className="max-w-lg mx-auto neo-card-static text-center py-10 px-6">
            <div className="w-14 h-14 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex items-center justify-center mx-auto mb-3">
              <PackageCheck className="w-7 h-7 text-slate-900" />
            </div>
            <p className="text-sm font-bold text-slate-700">Masukkan kode pesanan untuk melihat status</p>
            <p className="text-xs text-slate-500 mt-1">Contoh kode sample: <span className="font-mono font-bold text-slate-800">KB-20261012-0001</span></p>
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
