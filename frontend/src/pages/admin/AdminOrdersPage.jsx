import React, { useState, useEffect, useCallback } from 'react';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import ConfirmModal from '@/components/common/ConfirmModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  ShoppingBag,
  Search,
  RefreshCw,
  ExternalLink,
  Edit,
  Trash2,
  CheckSquare,
} from 'lucide-react';

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);

  // Edit Status Modal
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingOrder, setEditingOrder] = useState(null);
  const [newStatus, setNewStatus] = useState('Pending');
  const [refundBalance, setRefundBalance] = useState(true);
  const [startCount, setStartCount] = useState('0');
  const [remains, setRemains] = useState('0');
  const [statusSubmitting, setStatusSubmitting] = useState(false);
  const [confirmSyncOpen, setConfirmSyncOpen] = useState(false);
  const [confirmUpdateStatusOpen, setConfirmUpdateStatusOpen] = useState(false);

  // Selection & Delete Order States
  const [selectedIds, setSelectedIds] = useState([]);
  const [deletingOrder, setDeletingOrder] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 350);

  const statusOptions = ['Pending', 'Processing', 'In Progress', 'Completed', 'Partial', 'Canceled', 'Error'];

  const fetchOrders = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.ADMIN.ORDERS.LIST, {
        page: currentPage,
        limit,
        search: debouncedSearch,
        status: statusFilter,
      });

      if (res.success) {
        setOrders(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
        setSelectedIds([]);
      }
    } catch (err) {
      console.error('Fetch admin orders error:', err);
      toast.error('Gagal memuat pesanan admin');
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  const handleSyncJapStatus = async () => {
    setSyncing(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.ORDERS.SYNC_STATUS_JAP);
      if (res.success) {
        toast.success(res.message || 'Status pesanan berhasil disinkronkan dengan JAP!');
        setConfirmSyncOpen(false);
        fetchOrders();
      } else {
        toast.error(res.message || 'Gagal sinkronisasi status');
      }
    } catch (err) {
      toast.error(err.message || 'Gagal terhubung ke API JAP.');
    } finally {
      setSyncing(false);
    }
  };

  const openStatusModal = (ord) => {
    setEditingOrder(ord);
    setNewStatus(ord.status);
    setStartCount(ord.start_count || '0');
    setRemains(ord.remains || '0');
    setRefundBalance(ord.status !== 'Canceled');
    setEditModalOpen(true);
  };

  const handleOpenConfirmUpdateStatus = (e) => {
    e.preventDefault();
    if (!editingOrder) return;
    setConfirmUpdateStatusOpen(true);
  };

  const handleUpdateStatus = async () => {
    if (!editingOrder) return;

    setStatusSubmitting(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.ORDERS.UPDATE_STATUS(editingOrder.id), {
        status: newStatus,
        refund_balance: newStatus === 'Canceled' && refundBalance,
        start_count: startCount,
        remains: remains,
      });

      if (res.success) {
        toast.success(res.message || 'Status pesanan berhasil diperbarui!');
        setConfirmUpdateStatusOpen(false);
        setEditModalOpen(false);
        fetchOrders();
      } else {
        toast.error(res.message || 'Gagal memperbarui status');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setStatusSubmitting(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === orders.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(orders.map((o) => o.id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDeleteOrder = async () => {
    if (!deletingOrder) return;
    setDeleteLoading(true);
    try {
      const res = await request.delete(API_ENDPOINTS.ADMIN.ORDERS.DELETE(deletingOrder.id));
      if (res.success) {
        toast.success(res.message || 'Pesanan berhasil dihapus!');
        setDeletingOrder(null);
        if (orders.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchOrders();
        }
      } else {
        toast.error(res.message || 'Gagal menghapus pesanan.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat menghapus pesanan.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBulkDeleteOrders = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleteLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.ORDERS.BULK_DELETE, {
        ids: selectedIds,
      });
      if (res.success) {
        toast.success(res.message || `${selectedIds.length} pesanan berhasil dihapus!`);
        setBulkDeleteOpen(false);
        const deletedAllOnPage = selectedIds.length >= orders.length && currentPage > 1;
        setSelectedIds([]);
        if (deletedAllOnPage) {
          setCurrentPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchOrders();
        }
      } else {
        toast.error(res.message || 'Gagal menghapus pesanan terpilih.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat menghapus pesanan.');
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  const inputClass =
    'w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400';

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title & Mass Sync Action */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Kelola Semua Pesanan
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
            Pantau seluruh order pengguna, periksa status provider JAP, dan kelola pengembalian dana saldo.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setConfirmSyncOpen(true)}
          disabled={syncing}
          className="neo-btn px-4 py-2.5 rounded-xl bg-amber-300 hover:bg-amber-400 text-slate-900 text-xs font-extrabold flex items-center gap-2 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
          <span>{syncing ? 'Memeriksa ke JAP...' : 'Cek Status JAP Massal'}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="neo-card-static p-4 space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['All', ...statusOptions].map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 whitespace-nowrap transition-all cursor-pointer ${active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-900 hover:bg-amber-100'
                  }`}
              >
                {st === 'All' ? 'Semua Pesanan' : st}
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
            placeholder="Cari kode order (KB-...), link target, ID provider JAP, atau username pengguna..."
            className="w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-900">
            <CheckSquare className="w-4 h-4" />
            <span>{selectedIds.length} pesanan dipilih</span>
          </div>
          <button
            type="button"
            disabled={bulkDeleteLoading}
            onClick={() => setBulkDeleteOpen(true)}
            className="neo-btn px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>Hapus Terpilih ({selectedIds.length})</span>
          </button>
        </div>
      )}

      {/* Orders Table */}
      <div className="neo-card-static overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={10} />
        ) : orders.length === 0 ? (
          <EmptyState
            icon={ShoppingBag}
            title="Tidak Ada Pesanan Ditemukan"
            description="Tidak ada data pesanan yang cocok dengan kriteria pencarian atau status saat ini."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm text-slate-700">
                <thead className="bg-amber-100 text-[11px] font-extrabold text-slate-900 uppercase tracking-wider border-b-2 border-slate-900">
                  <tr>
                    <th className="py-3.5 px-3 w-10">
                      <input
                        type="checkbox"
                        checked={orders.length > 0 && selectedIds.length === orders.length}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4 w-28">Order</th>
                    <th className="py-3.5 px-4 w-28">Pengguna</th>
                    <th className="py-3.5 px-4">Layanan</th>
                    <th className="py-3.5 px-4 w-28">Target</th>
                    <th className="py-3.5 px-4 w-20">Jumlah</th>
                    <th className="py-3.5 px-4 w-24">Biaya (IDR)</th>
                    <th className="py-3.5 px-4 w-24">JAP Order</th>
                    <th className="py-3.5 px-4 w-28">Status</th>
                    <th className="py-3.5 px-4 w-20 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {orders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-3.5 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(ord.id)}
                          onChange={() => toggleSelectOne(ord.id)}
                          className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-violet-700 whitespace-nowrap">
                        {ord.order_code}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-bold text-slate-900 block">@{ord.username}</span>
                        <span className="text-[10px] text-slate-500">{ord.user_name}</span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <span className="text-[10px] font-extrabold text-violet-800 bg-violet-100 border border-slate-900 px-1.5 py-0.5 rounded inline-block truncate max-w-full">
                          {ord.category}
                        </span>
                        <span className="font-bold text-slate-900 truncate block mt-1">
                          {ord.service_name}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-[140px] truncate font-mono text-slate-600">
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
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900 whitespace-nowrap">
                        {formatNumber(ord.quantity)}
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900 whitespace-nowrap">
                        {formatRupiah(ord.price_idr)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-semibold text-slate-600 whitespace-nowrap">
                        {ord.provider_order_id ? `#${ord.provider_order_id}` : '-'}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={ord.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openStatusModal(ord)}
                            className="p-1.5 text-slate-800 bg-white border-2 border-slate-900 rounded-lg hover:bg-amber-200 transition-colors cursor-pointer"
                            title="Ubah Status Order"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingOrder(ord)}
                            className="p-1.5 text-rose-700 bg-white border-2 border-slate-900 rounded-lg hover:bg-rose-200 transition-colors cursor-pointer"
                            title="Hapus Pesanan"
                          >
                            <Trash2 className="w-4 h-4" />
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

      {/* Modal Update Status */}
      {editModalOpen && editingOrder && (
        <Modal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title={`Ubah Status: ${editingOrder.order_code}`}
          size="sm"
        >
          <form onSubmit={handleOpenConfirmUpdateStatus} className="space-y-4 text-xs sm:text-sm">
            <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs space-y-1.5">
              <div>
                <span className="text-slate-600 font-semibold">Pengguna:</span>{' '}
                <strong className="text-slate-900">@{editingOrder.username}</strong>
              </div>
              <div>
                <span className="text-slate-600 font-semibold">Biaya Pesanan:</span>{' '}
                <strong className="text-violet-700">{formatRupiah(editingOrder.price_idr)}</strong>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-slate-600 font-semibold">Status Saat Ini:</span>{' '}
                <StatusBadge status={editingOrder.status} />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Pilih Status Baru
              </label>
              <select
                value={newStatus}
                onChange={(e) => setNewStatus(e.target.value)}
                className={`${inputClass} cursor-pointer`}
              >
                {statusOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Start Count
                </label>
                <input
                  type="text"
                  value={startCount}
                  onChange={(e) => setStartCount(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Sisa (Remains)
                </label>
                <input
                  type="text"
                  value={remains}
                  onChange={(e) => setRemains(e.target.value)}
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            {newStatus === 'Canceled' && (
              <div className="p-3 rounded-xl bg-amber-100 border-2 border-slate-900 text-xs space-y-2">
                <label className="flex items-center gap-2 font-extrabold text-slate-900 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={refundBalance}
                    onChange={(e) => setRefundBalance(e.target.checked)}
                    className="w-4 h-4 accent-violet-600 cursor-pointer"
                  />
                  <span>Refund Saldo Otomatis ke Akun Pengguna</span>
                </label>
                <p className="text-[11px] text-slate-700 leading-relaxed pl-6">
                  Saldo sebesar {formatRupiah(editingOrder.price_idr)} akan otomatis ditambahkan kembali ke saldo pengguna @{editingOrder.username} beserta catatan mutasi.
                </p>
              </div>
            )}

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                disabled={statusSubmitting}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={statusSubmitting}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
              >
                {statusSubmitting ? 'Menyimpan...' : 'Perbarui Status'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Konfirmasi Cek Status JAP Massal */}
      <ConfirmModal
        isOpen={confirmSyncOpen}
        onClose={() => !syncing && setConfirmSyncOpen(false)}
        onConfirm={handleSyncJapStatus}
        title="Konfirmasi Cek Status JAP Massal"
        message="Sistem akan memeriksa status terbaru semua pesanan aktif ke API JustAnotherPanel secara bersamaan. Lanjutkan?"
        confirmText="Ya, Cek Sekarang"
        isDanger={false}
        isLoading={syncing}
      />

      {/* Konfirmasi Update Status Order */}
      <ConfirmModal
        isOpen={confirmUpdateStatusOpen}
        onClose={() => !statusSubmitting && setConfirmUpdateStatusOpen(false)}
        onConfirm={handleUpdateStatus}
        title="Konfirmasi Ubah Status Order"
        message={
          editingOrder
            ? `Ubah status order ${editingOrder.order_code} menjadi "${newStatus}"?${newStatus === 'Canceled' && refundBalance ? ` Saldo sebesar ${formatRupiah(editingOrder.price_idr)} akan otomatis di-refund ke @${editingOrder.username}.` : ''}`
            : ''
        }
        confirmText="Ya, Perbarui Status"
        isDanger={newStatus === 'Canceled'}
        isLoading={statusSubmitting}
      />

      {/* Konfirmasi Hapus Satu Pesanan */}
      <ConfirmModal
        isOpen={!!deletingOrder}
        onClose={() => !deleteLoading && setDeletingOrder(null)}
        onConfirm={handleDeleteOrder}
        title="Konfirmasi Hapus Pesanan"
        message={
          deletingOrder
            ? `Apakah Anda yakin ingin menghapus pesanan ${deletingOrder.order_code} (@${deletingOrder.username}) secara permanen? Riwayat mutasi saldo akun tidak akan berubah.`
            : ''
        }
        confirmText="Ya, Hapus Pesanan"
        isDanger={true}
        isLoading={deleteLoading}
      />

      {/* Konfirmasi Hapus Pesanan Massal */}
      <ConfirmModal
        isOpen={bulkDeleteOpen}
        onClose={() => !bulkDeleteLoading && setBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteOrders}
        title={`Hapus ${selectedIds.length} Pesanan Terpilih`}
        message={`Apakah Anda yakin ingin menghapus ${selectedIds.length} pesanan yang dipilih secara permanen? Riwayat mutasi saldo akun tidak akan berubah.`}
        confirmText={`Ya, Hapus (${selectedIds.length})`}
        isDanger={true}
        isLoading={bulkDeleteLoading}
      />
    </div>
  );
}
