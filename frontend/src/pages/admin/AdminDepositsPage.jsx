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
import { formatRupiah, formatDate } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  CreditCard,
  Search,
  FileImage,
  Trash2,
  CheckSquare,
} from 'lucide-react';

const UPLOAD_BASE_URL = (import.meta.env.VITE_API_URL || 'https://api.kingcreativestudio.my.id/kingbuzzer/api').replace(/\/api\/?$/, '');

export default function AdminDepositsPage() {
  const [deposits, setDeposits] = useState([]);
  const [statusFilter, setStatusFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Detail / Proof Modal
  const [selectedDeposit, setSelectedDeposit] = useState(null);

  // Approve Confirm Dialog
  const [approveModalOpen, setApproveModalOpen] = useState(false);
  const [approvingDeposit, setApprovingDeposit] = useState(null);
  const [approveLoading, setApproveLoading] = useState(false);

  // Reject Modal
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [rejectingId, setRejectingId] = useState(null);
  const [rejectReason, setRejectReason] = useState('');
  const [rejectLoading, setRejectLoading] = useState(false);

  // Selection & Delete Deposit States
  const [selectedIds, setSelectedIds] = useState([]);
  const [deletingDeposit, setDeletingDeposit] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 350);

  const fetchDeposits = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.ADMIN.DEPOSITS.LIST, {
        page: currentPage,
        limit,
        search: debouncedSearch,
        status: statusFilter,
      });

      if (res.success) {
        setDeposits(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
        setSelectedIds([]);
      }
    } catch (err) {
      console.error('Fetch admin deposits error:', err);
      toast.error('Gagal memuat deposit');
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, debouncedSearch, statusFilter]);

  useEffect(() => {
    fetchDeposits();
  }, [fetchDeposits]);

  const handleApprove = async () => {
    if (!approvingDeposit) return;
    setApproveLoading(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.DEPOSITS.APPROVE(approvingDeposit.id));
      if (res.success) {
        toast.success(res.message || 'Deposit berhasil disetujui!');
        setApproveModalOpen(false);
        setSelectedDeposit(null);
        fetchDeposits();
      } else {
        toast.error(res.message || 'Gagal menyetujui deposit');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setApproveLoading(false);
    }
  };

  const handleReject = async (e) => {
    e.preventDefault();
    if (!rejectingId) return;

    setRejectLoading(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.DEPOSITS.REJECT(rejectingId), {
        reason: rejectReason,
      });

      if (res.success) {
        toast.success(res.message || 'Deposit berhasil ditolak.');
        setRejectModalOpen(false);
        setRejectReason('');
        setSelectedDeposit(null);
        fetchDeposits();
      } else {
        toast.error(res.message || 'Gagal menolak deposit');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setRejectLoading(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === deposits.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(deposits.map((d) => d.id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDeleteDeposit = async () => {
    if (!deletingDeposit) return;
    setDeleteLoading(true);
    try {
      const res = await request.delete(API_ENDPOINTS.ADMIN.DEPOSITS.DELETE(deletingDeposit.id));
      if (res.success) {
        toast.success(res.message || 'Data deposit berhasil dihapus!');
        setDeletingDeposit(null);
        setSelectedDeposit(null);
        if (deposits.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchDeposits();
        }
      } else {
        toast.error(res.message || 'Gagal menghapus deposit.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat menghapus deposit.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBulkDeleteDeposits = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleteLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.DEPOSITS.BULK_DELETE, {
        ids: selectedIds,
      });
      if (res.success) {
        toast.success(res.message || `${selectedIds.length} deposit berhasil dihapus!`);
        setBulkDeleteOpen(false);
        const deletedAllOnPage = selectedIds.length >= deposits.length && currentPage > 1;
        setSelectedIds([]);
        if (deletedAllOnPage) {
          setCurrentPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchDeposits();
        }
      } else {
        toast.error(res.message || 'Gagal menghapus deposit terpilih.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat menghapus deposit.');
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Kelola Tiket Deposit Saldo
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
          Verifikasi bukti pembayaran transfer bank / QRIS dan setujui penambahan saldo akun pelanggan.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="neo-card-static p-4 space-y-4">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {['All', 'pending', 'approved', 'rejected'].map((st) => {
            const active = statusFilter === st;
            return (
              <button
                key={st}
                type="button"
                onClick={() => {
                  setStatusFilter(st);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold uppercase tracking-wider border-2 whitespace-nowrap transition-all cursor-pointer ${active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-900 hover:bg-amber-100'
                  }`}
              >
                {st === 'All' ? 'Semua Deposit' : st}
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
            placeholder="Cari kode deposit (DEP-...), username, atau email pengguna..."
            className="w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-900">
            <CheckSquare className="w-4 h-4" />
            <span>{selectedIds.length} deposit dipilih</span>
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

      {/* Deposits Table */}
      <div className="neo-card-static overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={9} />
        ) : deposits.length === 0 ? (
          <EmptyState
            icon={CreditCard}
            title="Tidak Ada Data Deposit"
            description="Belum ada tiket pengisian saldo pada filter pencarian ini."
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
                        checked={deposits.length > 0 && selectedIds.length === deposits.length}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-4 w-28">Kode Tiket</th>
                    <th className="py-3.5 px-4 w-32">Pengguna</th>
                    <th className="py-3.5 px-4 w-28">Nominal</th>
                    <th className="py-3.5 px-4 w-32">Total Transfer</th>
                    <th className="py-3.5 px-4 w-24">Metode</th>
                    <th className="py-3.5 px-4 w-24">Bukti</th>
                    <th className="py-3.5 px-4 w-24">Status</th>
                    <th className="py-3.5 px-4 w-32 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {deposits.map((dep) => (
                    <tr key={dep.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-3.5 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(dep.id)}
                          onChange={() => toggleSelectOne(dep.id)}
                          className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono font-extrabold text-violet-700 whitespace-nowrap">
                        {dep.deposit_code}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-bold text-slate-900 block">@{dep.username}</span>
                        <span className="text-[10px] text-slate-500">{dep.user_email}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-700 whitespace-nowrap">
                        {formatRupiah(dep.amount)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-black text-slate-900 whitespace-nowrap">
                        {formatRupiah(dep.total_transfer)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800 whitespace-nowrap">
                        {dep.payment_method}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {dep.proof_image ? (
                          <button
                            type="button"
                            onClick={() => setSelectedDeposit(dep)}
                            className="inline-flex items-center gap-1 text-[11px] font-extrabold text-violet-700 hover:underline cursor-pointer"
                          >
                            <FileImage className="w-3.5 h-3.5" />
                            <span>Lihat Foto</span>
                          </button>
                        ) : (
                          <span className="text-slate-400 text-[11px] font-medium">Belum Ada</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={dep.status} />
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {dep.status === 'pending' && (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setApprovingDeposit(dep);
                                  setApproveModalOpen(true);
                                }}
                                className="neo-btn px-2.5 py-1 text-xs font-extrabold rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white cursor-pointer"
                                title="Setujui Deposit"
                              >
                                Setujui
                              </button>
                              <button
                                type="button"
                                onClick={() => {
                                  setRejectingId(dep.id);
                                  setRejectModalOpen(true);
                                }}
                                className="neo-btn px-2.5 py-1 text-xs font-extrabold rounded-lg bg-amber-300 hover:bg-amber-400 text-slate-900 cursor-pointer"
                                title="Tolak Deposit"
                              >
                                Tolak
                              </button>
                            </>
                          )}
                          <button
                            type="button"
                            onClick={() => setDeletingDeposit(dep)}
                            className="p-1.5 text-rose-700 bg-white border-2 border-slate-900 rounded-lg hover:bg-rose-200 transition-colors cursor-pointer"
                            title="Hapus Data Deposit"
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

      {/* Modal Detail & Foto Bukti Transfer */}
      {selectedDeposit && (
        <Modal
          isOpen={!!selectedDeposit}
          onClose={() => setSelectedDeposit(null)}
          title={`Detail Deposit: ${selectedDeposit.deposit_code}`}
          size="md"
        >
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs">
              <div>
                <span className="text-slate-500 font-semibold block">Pengguna:</span>
                <span className="font-extrabold text-slate-900">@{selectedDeposit.username}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Metode Pembayaran:</span>
                <span className="font-extrabold text-slate-900">{selectedDeposit.payment_method}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Nominal Permintaan:</span>
                <span className="font-bold text-slate-800 font-mono">{formatRupiah(selectedDeposit.amount)}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Total Ditransfer:</span>
                <span className="font-black text-violet-700 font-mono text-sm">{formatRupiah(selectedDeposit.total_transfer)}</span>
              </div>
            </div>

            <div>
              <span className="text-xs font-bold text-slate-900 block mb-2">Foto Struk / Bukti Transfer:</span>
              {selectedDeposit.proof_image ? (
                <div className="rounded-2xl overflow-hidden border-2 border-slate-900 bg-slate-50 p-2 flex justify-center max-h-96">
                  <img
                    src={`${UPLOAD_BASE_URL}/uploads/${selectedDeposit.proof_image}`}
                    alt="Bukti Transfer"
                    className="max-h-80 w-auto object-contain rounded-xl"
                  />
                </div>
              ) : (
                <div className="p-6 text-center text-slate-500 bg-slate-50 border-2 border-slate-900 rounded-xl font-medium">
                  Pengguna belum mengunggah foto bukti pembayaran.
                </div>
              )}
            </div>

            {selectedDeposit.notes && (
              <div className="p-3 rounded-xl bg-slate-50 border-2 border-slate-200 text-xs text-slate-700">
                <span className="text-slate-500 font-bold block mb-0.5">Catatan:</span>
                {selectedDeposit.notes}
              </div>
            )}

            <div className="flex items-center justify-between pt-3 border-t-2 border-slate-100">
              <span className="text-xs text-slate-500 font-medium">Dibuat: {formatDate(selectedDeposit.created_at)}</span>
              <div className="flex gap-2">
                {selectedDeposit.status === 'pending' && (
                  <>
                    <button
                      type="button"
                      onClick={() => {
                        setApprovingDeposit(selectedDeposit);
                        setApproveModalOpen(true);
                      }}
                      className="neo-btn px-4 py-2 text-xs font-extrabold text-white bg-emerald-500 hover:bg-emerald-600 rounded-xl cursor-pointer"
                    >
                      Setujui
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setRejectingId(selectedDeposit.id);
                        setRejectModalOpen(true);
                      }}
                      className="neo-btn px-4 py-2 text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
                    >
                      Tolak
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => setSelectedDeposit(null)}
                  className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
                >
                  Tutup
                </button>
              </div>
            </div>
          </div>
        </Modal>
      )}

      {/* Confirm Approve Modal */}
      <ConfirmModal
        isOpen={approveModalOpen}
        onClose={() => setApproveModalOpen(false)}
        onConfirm={handleApprove}
        title="Setujui Deposit Saldo"
        message={
          approvingDeposit
            ? `Apakah Anda yakin ingin menyetujui deposit sebesar ${formatRupiah(approvingDeposit.total_transfer)} untuk pengguna @${approvingDeposit.username}? Saldo pengguna akan otomatis ditambahkan.`
            : ''
        }
        confirmText="Ya, Setujui & Tambah Saldo"
        isDanger={false}
        isLoading={approveLoading}
      />

      {/* Reject Reason Modal */}
      {rejectModalOpen && (
        <Modal
          isOpen={rejectModalOpen}
          onClose={() => setRejectModalOpen(false)}
          title="Tolak Deposit"
          size="sm"
        >
          <form onSubmit={handleReject} className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-600 font-medium text-xs">
              Tuliskan alasan penolakan deposit (akan terlihat oleh pengguna di status deposit):
            </p>
            <textarea
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Contoh: Bukti transfer tidak valid atau dana belum masuk ke mutasi rekening."
              className="w-full bg-white border-2 border-slate-900 text-slate-900 rounded-xl p-3 text-xs focus:ring-2 focus:ring-rose-500 focus:outline-none"
              required
            />
            <div className="flex justify-end gap-2 pt-2 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setRejectModalOpen(false)}
                disabled={rejectLoading}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={rejectLoading}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-rose-600 hover:bg-rose-700 rounded-xl cursor-pointer"
              >
                {rejectLoading ? 'Menolak...' : 'Konfirmasi Tolak'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Konfirmasi Hapus Satu Deposit */}
      <ConfirmModal
        isOpen={!!deletingDeposit}
        onClose={() => !deleteLoading && setDeletingDeposit(null)}
        onConfirm={handleDeleteDeposit}
        title="Konfirmasi Hapus Deposit"
        message={
          deletingDeposit
            ? `Apakah Anda yakin ingin menghapus tiket deposit ${deletingDeposit.deposit_code} (@${deletingDeposit.username}) secara permanen? Saldo akun pengguna tidak akan berubah.`
            : ''
        }
        confirmText="Ya, Hapus Deposit"
        isDanger={true}
        isLoading={deleteLoading}
      />

      {/* Konfirmasi Hapus Deposit Massal */}
      <ConfirmModal
        isOpen={bulkDeleteOpen}
        onClose={() => !bulkDeleteLoading && setBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteDeposits}
        title={`Hapus ${selectedIds.length} Deposit Terpilih`}
        message={`Apakah Anda yakin ingin menghapus ${selectedIds.length} data deposit yang dipilih secara permanen? Saldo akun pengguna tidak akan berubah.`}
        confirmText={`Ya, Hapus (${selectedIds.length})`}
        isDanger={true}
        isLoading={bulkDeleteLoading}
      />
    </div>
  );
}
