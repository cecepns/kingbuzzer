import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import ConfirmModal from '@/components/common/ConfirmModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber, formatDate } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  History,
  Search,
  RotateCcw,
  RefreshCw,
  Info,
  ExternalLink,
} from 'lucide-react';

export default function OrdersPage() {
  const { refreshProfile } = useAuth();
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [refillTarget, setRefillTarget] = useState(null);
  const [refillLoading, setRefillLoading] = useState(false);
  const [checkingOrderId, setCheckingOrderId] = useState(null);

  const debouncedSearch = useDebounce(searchTerm, 350);

  const statusTabs = [
    { label: 'Semua', value: 'All' },
    { label: 'Pending', value: 'Pending' },
    { label: 'Diproses', value: 'In Progress' },
    { label: 'Selesai', value: 'Completed' },
    { label: 'Sebagian', value: 'Partial' },
    { label: 'Dibatalkan', value: 'Canceled' },
  ];

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.USER.ORDERS.LIST, {
        page: currentPage,
        limit,
        search: debouncedSearch,
        status: statusFilter,
      });

      if (res.success) {
        setOrders(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      console.error('Fetch orders error:', err);
      toast.error('Gagal memuat pesanan');
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleRefill = async () => {
    if (!refillTarget) return;
    setRefillLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.USER.ORDERS.REFILL(refillTarget.id));
      if (res.success) {
        toast.success(res.message || 'Permintaan refill berhasil dikirimkan!');
        setRefillTarget(null);
        fetchOrders();
        if (selectedOrder && selectedOrder.id === refillTarget.id) {
          setSelectedOrder({ ...selectedOrder, refill_status: 'Refill Requested' });
        }
      } else {
        toast.error(res.message || 'Gagal mengajukan refill.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat memproses refill.');
    } finally {
      setRefillLoading(false);
    }
  };

  const isOrderActive = (status) => ['Pending', 'Processing', 'In Progress'].includes(status);

  const handleCheckStatus = async (ord) => {
    if (!ord || checkingOrderId) return;
    setCheckingOrderId(ord.id);
    try {
      const res = await request.post(API_ENDPOINTS.USER.ORDERS.CHECK_STATUS(ord.id));
      if (res.success) {
        if (res.data) {
          setOrders((prev) => prev.map((item) => (item.id === ord.id ? res.data : item)));
          setSelectedOrder((prev) => (prev && prev.id === ord.id ? res.data : prev));
        }
        if (res.refunded) {
          refreshProfile();
        }
        if (res.cached) {
          toast(res.message || 'Status baru saja diperiksa.', { icon: '⏳' });
        } else {
          toast.success(res.message || 'Status pesanan berhasil diperbarui!');
        }
      } else {
        toast.error(res.message || 'Gagal memeriksa status pesanan.');
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memeriksa status pesanan.');
    } finally {
      setCheckingOrderId(null);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Riwayat Pesanan
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
          Pantau progres status seluruh pesanan media sosial Anda secara real-time.
        </p>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="neo-card-static p-4 space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {statusTabs.map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <button
                key={tab.value}
                type="button"
                onClick={() => {
                  setStatusFilter(tab.value);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 whitespace-nowrap transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-900 hover:bg-amber-100'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari berdasarkan kode order (KB-...), link target, atau nama layanan..."
            className="w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="neo-card-static overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={7} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={History}
            title="Tidak Ada Pesanan"
            description="Belum ada pesanan dengan kriteria status atau pencarian ini."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm text-slate-700">
                <thead className="bg-amber-100 text-[11px] font-extrabold text-slate-900 uppercase tracking-wider border-b-2 border-slate-900">
                  <tr>
                    <th className="py-3.5 px-4 w-28">Kode Order</th>
                    <th className="py-3.5 px-4">Layanan</th>
                    <th className="py-3.5 px-4 w-32">Link Target</th>
                    <th className="py-3.5 px-4 w-24">Jumlah</th>
                    <th className="py-3.5 px-4 w-28">Biaya</th>
                    <th className="py-3.5 px-4 w-28">Status</th>
                    <th className="py-3.5 px-4 w-28 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-extrabold text-violet-700 whitespace-nowrap">
                        {ord.order_code}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="text-[10px] font-extrabold text-violet-800 bg-violet-100 border border-slate-900 px-1.5 py-0.5 rounded inline-block uppercase truncate max-w-full">
                          {ord.category}
                        </span>
                        <span className="font-bold text-slate-900 truncate block mt-1">
                          {ord.service_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-[160px] truncate font-mono text-slate-600">
                        <a
                          href={ord.target_link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-violet-700 hover:underline flex items-center gap-1 font-medium"
                        >
                          <span className="truncate">{ord.target_link}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold whitespace-nowrap text-slate-900">
                        {formatNumber(ord.quantity)}
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">
                        {formatRupiah(ord.price_idr)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={ord.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {isOrderActive(ord.status) && (
                            <button
                              type="button"
                              onClick={() => handleCheckStatus(ord)}
                              disabled={checkingOrderId === ord.id}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-extrabold text-slate-900 bg-amber-300 border-2 border-slate-900 rounded-lg hover:bg-amber-400 transition-colors cursor-pointer disabled:opacity-50"
                              title="Cek Status Terbaru ke Provider"
                            >
                              <RefreshCw className={`w-3.5 h-3.5 ${checkingOrderId === ord.id ? 'animate-spin' : ''}`} />
                              <span>{checkingOrderId === ord.id ? 'Cek...' : 'Cek Status'}</span>
                            </button>
                          )}
                          {Boolean(ord.service_refill) && ['Completed', 'Partial'].includes(ord.status) && (
                            <button
                              type="button"
                              onClick={() => setRefillTarget(ord)}
                              disabled={refillLoading || ord.refill_status === 'Refill Requested'}
                              className="p-1.5 text-emerald-800 bg-emerald-200 border-2 border-slate-900 rounded-lg hover:bg-emerald-300 transition-colors cursor-pointer disabled:opacity-40"
                              title="Ajukan Garansi Refill"
                            >
                              <RotateCcw className="w-4 h-4" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setSelectedOrder(ord)}
                            className="p-1.5 text-slate-800 bg-white border-2 border-slate-900 rounded-lg hover:bg-amber-200 transition-colors cursor-pointer"
                            title="Lihat Detail Pesanan"
                          >
                            <Info className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <Pagination
              currentPage={currentPage}
              totalPages={totalPages}
              totalItems={totalItems}
              limit={limit}
              onPageChange={(p) => setCurrentPage(p)}
              onLimitChange={(l) => {
                setLimit(l);
                setCurrentPage(1);
              }}
            />
          </>
        )}
      </div>

      {/* Order Detail Modal */}
      {selectedOrder && (
        <Modal
          isOpen={!!selectedOrder}
          onClose={() => setSelectedOrder(null)}
          title={`Detail Pesanan: ${selectedOrder.order_code}`}
          size="md"
        >
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="flex items-center justify-between pb-3 border-b-2 border-slate-100">
              <div>
                <span className="text-[10px] font-bold text-slate-500 uppercase">Kategori:</span>
                <span className="text-xs font-extrabold text-violet-700 block">{selectedOrder.category}</span>
              </div>
              <div>
                <StatusBadge status={selectedOrder.status} />
              </div>
            </div>

            <div>
              <span className="text-slate-500 font-semibold block mb-1 text-xs">Nama Layanan:</span>
              <p className="text-sm font-black text-slate-900 leading-snug">{selectedOrder.service_name}</p>
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border-2 border-slate-900 space-y-2.5">
              <div>
                <span className="text-slate-600 font-semibold block text-[11px]">Link Target / Akun:</span>
                <a
                  href={selectedOrder.target_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-violet-700 hover:underline break-all font-mono inline-flex items-center gap-1 font-bold"
                >
                  <span>{selectedOrder.target_link}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t-2 border-slate-900/15 text-xs">
                <div>
                  <span className="text-slate-500 font-semibold block text-[11px]">Jumlah:</span>
                  <span className="font-black text-slate-900 font-mono">{formatNumber(selectedOrder.quantity)}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block text-[11px]">Total Biaya:</span>
                  <span className="font-black text-violet-700">{formatRupiah(selectedOrder.price_idr)}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block text-[11px]">Start Count:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedOrder.start_count || '0'}</span>
                </div>
                <div>
                  <span className="text-slate-500 font-semibold block text-[11px]">Remains:</span>
                  <span className="font-mono font-bold text-slate-800">{selectedOrder.remains || '0'}</span>
                </div>
              </div>
            </div>

            <div className="text-xs text-slate-600 font-medium flex items-center justify-between pt-1">
              <span>Waktu Order: {formatDate(selectedOrder.created_at)}</span>
              {selectedOrder.refill_status && (
                <span className="text-emerald-700 font-extrabold">Refill: {selectedOrder.refill_status}</span>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-4 border-t-2 border-slate-100">
              {isOrderActive(selectedOrder.status) && (
                <button
                  type="button"
                  onClick={() => handleCheckStatus(selectedOrder)}
                  disabled={checkingOrderId === selectedOrder.id}
                  className="neo-btn px-4 py-2 text-xs font-extrabold rounded-xl bg-amber-300 hover:bg-amber-400 text-slate-900 flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${checkingOrderId === selectedOrder.id ? 'animate-spin' : ''}`} />
                  <span>{checkingOrderId === selectedOrder.id ? 'Memeriksa...' : 'Cek Status Terbaru'}</span>
                </button>
              )}
              {Boolean(selectedOrder.service_refill) && ['Completed', 'Partial'].includes(selectedOrder.status) && (
                <button
                  type="button"
                  onClick={() => setRefillTarget(selectedOrder)}
                  disabled={refillLoading || selectedOrder.refill_status === 'Refill Requested'}
                  className="neo-btn px-4 py-2 text-xs font-extrabold rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{refillLoading ? 'Memproses...' : 'Klaim Garansi Refill'}</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setSelectedOrder(null)}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Konfirmasi Klaim Refill */}
      <ConfirmModal
        isOpen={!!refillTarget}
        onClose={() => !refillLoading && setRefillTarget(null)}
        onConfirm={handleRefill}
        title="Konfirmasi Klaim Garansi Refill"
        message={
          refillTarget
            ? `Apakah Anda yakin ingin mengajukan permintaan isi ulang (Refill) untuk pesanan ${refillTarget.order_code}?`
            : ''
        }
        confirmText="Ya, Ajukan Refill"
        isDanger={false}
        isLoading={refillLoading}
      />
    </div>
  );
}
