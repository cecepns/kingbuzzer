import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import Pagination from '@/components/common/Pagination';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import ConfirmModal from '@/components/common/ConfirmModal';
import { useDebounce } from '@/hooks/useDebounce';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  Users,
  Search,
  UserCheck,
  UserX,
  PlusCircle,
  MinusCircle,
  CheckCircle,
  XCircle,
  Edit,
  Eye,
  EyeOff,
  Lock,
  Trash2,
  CheckSquare,
} from 'lucide-react';

export default function AdminUsersPage() {
  const { user: currentUser } = useAuth();
  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('All');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Balance Adjustment Modal State
  const [adjustModalOpen, setAdjustModalOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [adjustAction, setAdjustAction] = useState('add');
  const [adjustAmount, setAdjustAmount] = useState('');
  const [adjustNote, setAdjustNote] = useState('');
  const [adjustLoading, setAdjustLoading] = useState(false);
  const [confirmAdjustOpen, setConfirmAdjustOpen] = useState(false);

  // Toggle Status Confirm Modal
  const [statusTargetUser, setStatusTargetUser] = useState(null);
  const [statusToggleLoading, setStatusToggleLoading] = useState(false);

  // Edit User Account Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    role: 'user',
    status: 'active',
    newPassword: '',
  });
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [confirmEditOpen, setConfirmEditOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);

  // Selection & Delete User States
  const [selectedIds, setSelectedIds] = useState([]);
  const [deletingUser, setDeletingUser] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [bulkDeleteOpen, setBulkDeleteOpen] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 350);

  const fetchUsers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.ADMIN.USERS.LIST, {
        page: currentPage,
        limit,
        search: debouncedSearch,
        role: roleFilter,
      });

      if (res.success) {
        setUsers(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
        setSelectedIds([]);
      }
    } catch (err) {
      console.error('Fetch users error:', err);
      toast.error('Gagal memuat pengguna');
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, debouncedSearch, roleFilter]);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const openAdjustModal = (u) => {
    setSelectedUser(u);
    setAdjustAction('add');
    setAdjustAmount('');
    setAdjustNote('');
    setAdjustModalOpen(true);
  };

  const handleOpenConfirmAdjust = (e) => {
    e.preventDefault();
    if (!selectedUser) return;
    const num = parseFloat(adjustAmount);
    if (isNaN(num) || num <= 0) {
      toast.error('Nominal penyesuaian harus lebih dari 0.');
      return;
    }
    setConfirmAdjustOpen(true);
  };

  const handleAdjustBalance = async () => {
    if (!selectedUser) return;
    const num = parseFloat(adjustAmount);
    if (isNaN(num) || num <= 0) {
      toast.error('Nominal penyesuaian harus lebih dari 0.');
      return;
    }

    setAdjustLoading(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.USERS.ADJUST_BALANCE(selectedUser.id), {
        action: adjustAction,
        amount: num,
        note: adjustNote,
      });

      if (res.success) {
        toast.success(res.message || 'Saldo pengguna berhasil diperbarui!');
        setConfirmAdjustOpen(false);
        setAdjustModalOpen(false);
        fetchUsers();
      } else {
        toast.error(res.message || 'Gagal mengubah saldo');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setAdjustLoading(false);
    }
  };

  const handleToggleStatus = async () => {
    if (!statusTargetUser) return;
    const nextStatus = statusTargetUser.status === 'active' ? 'suspended' : 'active';
    setStatusToggleLoading(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.USERS.UPDATE_STATUS(statusTargetUser.id), {
        status: nextStatus,
      });

      if (res.success) {
        toast.success(res.message || `Status akun berhasil diubah menjadi ${nextStatus}!`);
        setStatusTargetUser(null);
        fetchUsers();
      } else {
        toast.error(res.message || 'Gagal mengubah status');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setStatusToggleLoading(false);
    }
  };

  const openEditUserModal = (u) => {
    setEditingUser(u);
    setEditForm({
      name: u.name || '',
      username: u.username || '',
      email: u.email || '',
      phone: u.phone || '',
      role: u.role || 'user',
      status: u.status || 'active',
      newPassword: '',
    });
    setShowEditPassword(false);
    setEditModalOpen(true);
  };

  const handleOpenConfirmEdit = (e) => {
    e.preventDefault();
    if (!editingUser) return;
    const cleanName = editForm.name.trim();
    const cleanUsername = editForm.username.trim();
    const cleanEmail = editForm.email.trim();
    const cleanPhone = editForm.phone.trim();

    if (cleanName.length < 2 || cleanName.length > 80) {
      toast.error('Nama lengkap harus antara 2 hingga 80 karakter.');
      return;
    }
    if (!/^[a-zA-Z0-9_]{3,30}$/.test(cleanUsername)) {
      toast.error('Username harus 3–30 karakter (huruf, angka, atau underscore).');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      toast.error('Format email tidak valid.');
      return;
    }
    if (cleanPhone && !/^[0-9+\-\s()]{6,25}$/.test(cleanPhone)) {
      toast.error('Format nomor WhatsApp tidak valid.');
      return;
    }
    if (editForm.newPassword && (editForm.newPassword.length < 6 || editForm.newPassword.length > 72)) {
      toast.error('Password baru harus antara 6 hingga 72 karakter.');
      return;
    }

    setConfirmEditOpen(true);
  };

  const handleSaveUserEdit = async () => {
    if (!editingUser) return;
    setEditSaving(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        username: editForm.username.trim(),
        email: editForm.email.trim(),
        phone: editForm.phone.trim(),
        role: editForm.role,
        status: editForm.status,
      };
      if (editForm.newPassword) {
        payload.newPassword = editForm.newPassword;
      }

      const res = await request.put(API_ENDPOINTS.ADMIN.USERS.UPDATE(editingUser.id), payload);
      if (res.success) {
        toast.success(res.message || 'Data akun pengguna berhasil diperbarui!');
        setConfirmEditOpen(false);
        setEditModalOpen(false);
        fetchUsers();
      } else {
        toast.error(res.message || 'Gagal memperbarui data akun.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setEditSaving(false);
    }
  };

  const deletableUsers = users.filter((u) => Number(u.id) !== Number(currentUser?.id));

  const toggleSelectAll = () => {
    if (deletableUsers.length > 0 && selectedIds.length === deletableUsers.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(deletableUsers.map((u) => u.id));
    }
  };

  const toggleSelectOne = (id) => {
    if (Number(id) === Number(currentUser?.id)) return;
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleDeleteUser = async () => {
    if (!deletingUser) return;
    setDeleteLoading(true);
    try {
      const res = await request.delete(API_ENDPOINTS.ADMIN.USERS.DELETE(deletingUser.id));
      if (res.success) {
        toast.success(res.message || 'Akun pengguna berhasil dihapus!');
        setDeletingUser(null);
        if (users.length === 1 && currentPage > 1) {
          setCurrentPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchUsers();
        }
      } else {
        toast.error(res.message || 'Gagal menghapus pengguna.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat menghapus pengguna.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const handleBulkDeleteUsers = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleteLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.USERS.BULK_DELETE, {
        ids: selectedIds,
      });
      if (res.success) {
        toast.success(res.message || `${selectedIds.length} akun pengguna berhasil dihapus!`);
        setBulkDeleteOpen(false);
        const deletedAllOnPage = selectedIds.length >= users.length && currentPage > 1;
        setSelectedIds([]);
        if (deletedAllOnPage) {
          setCurrentPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchUsers();
        }
      } else {
        toast.error(res.message || 'Gagal menghapus pengguna terpilih.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat menghapus pengguna.');
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  const inputClass =
    'w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400';

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Kelola Pengguna &amp; Saldo
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
          Daftar akun pelanggan terdaftar, kontrol saldo manual, dan manajemen status akun.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div className="neo-card-static p-4 flex flex-col md:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-2 w-full md:w-auto">
          {['All', 'user', 'admin'].map((r) => {
            const active = roleFilter === r;
            return (
              <button
                key={r}
                type="button"
                onClick={() => {
                  setRoleFilter(r);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold capitalize border-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-900 hover:bg-amber-100'
                }`}
              >
                {r === 'All' ? 'Semua Role' : r}
              </button>
            );
          })}
        </div>

        <div className="w-full md:w-80 relative">
          <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
            placeholder="Cari nama, username, email, nomor HP..."
            className="w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400"
          />
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-900">
            <CheckSquare className="w-4 h-4" />
            <span>{selectedIds.length} pengguna dipilih</span>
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

      {/* Users Table */}
      <div className="neo-card-static overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={8} />
        ) : users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Tidak Ada Pengguna"
            description="Tidak ada data pengguna yang sesuai dengan filter pencarian."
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
                        checked={deletableUsers.length > 0 && selectedIds.length === deletableUsers.length}
                        onChange={toggleSelectAll}
                        disabled={deletableUsers.length === 0}
                        className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer disabled:opacity-40"
                      />
                    </th>
                    <th className="py-3.5 px-4 w-16">ID</th>
                    <th className="py-3.5 px-4">Pengguna</th>
                    <th className="py-3.5 px-4">Kontak</th>
                    <th className="py-3.5 px-4 w-32">Saldo</th>
                    <th className="py-3.5 px-4 w-24">Role</th>
                    <th className="py-3.5 px-4 w-24">Status</th>
                    <th className="py-3.5 px-4 w-36 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {users.map((u) => {
                    const isSelf = Number(u.id) === Number(currentUser?.id);
                    return (
                    <tr key={u.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-3.5 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(u.id)}
                          onChange={() => toggleSelectOne(u.id)}
                          disabled={isSelf}
                          title={isSelf ? 'Akun Anda sendiri tidak dapat dihapus' : 'Pilih pengguna'}
                          className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                        />
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-500">#{u.id}</td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="font-extrabold text-slate-900 block">{u.name}</span>
                        <span className="text-[11px] font-mono font-bold text-violet-700">@{u.username}</span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span className="text-slate-800 font-medium block">{u.email}</span>
                        <span className="text-[11px] text-slate-500">{u.phone || '-'}</span>
                      </td>
                      <td className="py-3.5 px-4 font-black text-slate-900 font-mono whitespace-nowrap">
                        {formatRupiah(u.balance)}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <span
                          className={`px-2.5 py-0.5 rounded-md text-[10px] font-black uppercase border border-slate-900 ${
                            u.role === 'admin'
                              ? 'bg-amber-300 text-slate-900'
                              : 'bg-slate-100 text-slate-800'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        {u.status === 'active' ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-700">
                            <CheckCircle className="w-3.5 h-3.5" /> Aktif
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-rose-700">
                            <XCircle className="w-3.5 h-3.5" /> Ditangguhkan
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditUserModal(u)}
                            className="p-1.5 rounded-lg border-2 border-slate-900 bg-white text-slate-800 hover:bg-amber-200 transition-colors cursor-pointer"
                            title="Edit Akun & Password"
                          >
                            <Edit className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => openAdjustModal(u)}
                            className="neo-btn px-2.5 py-1 text-xs font-extrabold rounded-lg bg-amber-300 hover:bg-amber-400 text-slate-900 cursor-pointer"
                            title="Atur Saldo Pengguna"
                          >
                            Atur Saldo
                          </button>
                          <button
                            type="button"
                            onClick={() => setStatusTargetUser(u)}
                            className={`p-1.5 rounded-lg border-2 border-slate-900 bg-white transition-colors cursor-pointer ${
                              u.status === 'active'
                                ? 'text-rose-700 hover:bg-rose-100'
                                : 'text-emerald-700 hover:bg-emerald-100'
                            }`}
                            title={u.status === 'active' ? 'Tangguhkan Akun' : 'Aktifkan Akun'}
                          >
                            {u.status === 'active' ? <UserX className="w-4 h-4" /> : <UserCheck className="w-4 h-4" />}
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeletingUser(u)}
                            disabled={isSelf}
                            className="p-1.5 rounded-lg border-2 border-slate-900 bg-white text-rose-700 hover:bg-rose-200 transition-colors cursor-pointer disabled:opacity-30 disabled:cursor-not-allowed"
                            title={isSelf ? 'Akun Anda sendiri tidak dapat dihapus' : 'Hapus Akun Pengguna'}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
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

      {/* Modal Penyesuaian Saldo */}
      {adjustModalOpen && selectedUser && (
        <Modal
          isOpen={adjustModalOpen}
          onClose={() => setAdjustModalOpen(false)}
          title={`Penyesuaian Saldo: @${selectedUser.username}`}
          size="sm"
        >
          <form onSubmit={handleOpenConfirmAdjust} className="space-y-4 text-xs sm:text-sm">
            <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs">
              <span className="text-slate-600 font-bold">Saldo Saat Ini:</span>
              <div className="text-lg font-black text-violet-700 font-mono mt-0.5">
                {formatRupiah(selectedUser.balance)}
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1.5">
                Pilih Jenis Penyesuaian:
              </label>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setAdjustAction('add')}
                  className={`p-2.5 rounded-xl border-2 border-slate-900 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    adjustAction === 'add'
                      ? 'bg-emerald-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <PlusCircle className="w-4 h-4" />
                  <span>Tambah Saldo (+)</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAdjustAction('subtract')}
                  className={`p-2.5 rounded-xl border-2 border-slate-900 text-xs font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-all ${
                    adjustAction === 'subtract'
                      ? 'bg-rose-300 text-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                      : 'bg-white text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  <MinusCircle className="w-4 h-4" />
                  <span>Kurangi Saldo (-)</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Nominal (Rp)
              </label>
              <input
                type="number"
                value={adjustAmount}
                onChange={(e) => setAdjustAmount(e.target.value)}
                placeholder="Contoh: 50000"
                className={`${inputClass} font-bold`}
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Catatan / Keterangan
              </label>
              <input
                type="text"
                value={adjustNote}
                onChange={(e) => setAdjustNote(e.target.value)}
                placeholder="Contoh: Bonus pendaftaran, koreksi saldo deposit, dll"
                className={inputClass}
              />
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setAdjustModalOpen(false)}
                disabled={adjustLoading}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={adjustLoading}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
              >
                {adjustLoading ? 'Menyimpan...' : 'Terapkan Perubahan'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Konfirmasi Penyesuaian Saldo */}
      <ConfirmModal
        isOpen={confirmAdjustOpen}
        onClose={() => !adjustLoading && setConfirmAdjustOpen(false)}
        onConfirm={handleAdjustBalance}
        title="Konfirmasi Perubahan Saldo"
        message={
          selectedUser
            ? `Anda yakin ingin ${adjustAction === 'add' ? 'menambah' : 'mengurangi'} saldo @${selectedUser.username} sebesar ${formatRupiah(parseFloat(adjustAmount) || 0)}?`
            : ''
        }
        confirmText="Ya, Terapkan Saldo"
        isDanger={adjustAction === 'subtract'}
        isLoading={adjustLoading}
      />

      {/* Konfirmasi Tangguhkan / Aktifkan Akun */}
      <ConfirmModal
        isOpen={!!statusTargetUser}
        onClose={() => !statusToggleLoading && setStatusTargetUser(null)}
        onConfirm={handleToggleStatus}
        title={statusTargetUser?.status === 'active' ? 'Tangguhkan Akun Pengguna' : 'Aktifkan Kembali Akun'}
        message={
          statusTargetUser
            ? statusTargetUser.status === 'active'
              ? `Apakah Anda yakin ingin menangguhkan akun @${statusTargetUser.username}? Pengguna tidak akan bisa login selama ditangguhkan.`
              : `Aktifkan kembali akun @${statusTargetUser.username} agar bisa login dan bertransaksi?`
            : ''
        }
        confirmText={statusTargetUser?.status === 'active' ? 'Ya, Tangguhkan' : 'Ya, Aktifkan'}
        isDanger={statusTargetUser?.status === 'active'}
        isLoading={statusToggleLoading}
      />

      {/* Modal Edit Akun & Password Pengguna */}
      {editModalOpen && editingUser && (
        <Modal
          isOpen={editModalOpen}
          onClose={() => !editSaving && setEditModalOpen(false)}
          title={`Edit Akun: @${editingUser.username}`}
          size="md"
        >
          <form onSubmit={handleOpenConfirmEdit} className="space-y-4 text-xs sm:text-sm">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Nama Lengkap
                </label>
                <input
                  type="text"
                  value={editForm.name}
                  onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Username
                </label>
                <input
                  type="text"
                  value={editForm.username}
                  onChange={(e) => setEditForm({ ...editForm, username: e.target.value })}
                  className={`${inputClass} font-mono`}
                  required
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Alamat Email
                </label>
                <input
                  type="email"
                  value={editForm.email}
                  onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                  className={inputClass}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  value={editForm.phone}
                  onChange={(e) => setEditForm({ ...editForm, phone: e.target.value })}
                  placeholder="082214094779"
                  className={`${inputClass} font-mono`}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Role Akun
                </label>
                <select
                  value={editForm.role}
                  onChange={(e) => setEditForm({ ...editForm, role: e.target.value })}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="user">user (Customer)</option>
                  <option value="admin">admin (Super Admin)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Status Akun
                </label>
                <select
                  value={editForm.status}
                  onChange={(e) => setEditForm({ ...editForm, status: e.target.value })}
                  className={`${inputClass} cursor-pointer`}
                >
                  <option value="active">active (Aktif)</option>
                  <option value="suspended">suspended (Ditangguhkan)</option>
                </select>
              </div>
            </div>

            <div className="pt-2 border-t-2 border-slate-100">
              <label className="block text-xs font-extrabold text-violet-700 mb-1 flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5" />
                <span>Reset Password Baru (Opsional)</span>
              </label>
              <div className="relative">
                <input
                  type={showEditPassword ? 'text' : 'password'}
                  value={editForm.newPassword}
                  onChange={(e) => setEditForm({ ...editForm, newPassword: e.target.value })}
                  placeholder="Kosongkan jika tidak ingin mengganti password"
                  className={`${inputClass} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setShowEditPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label={showEditPassword ? 'Sembunyikan password' : 'Lihat password'}
                >
                  {showEditPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Minimal 6 karakter jika ingin mengubah kata sandi pengguna ini.
              </span>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                disabled={editSaving}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={editSaving}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Konfirmasi Simpan Edit Akun Pengguna */}
      <ConfirmModal
        isOpen={confirmEditOpen}
        onClose={() => !editSaving && setConfirmEditOpen(false)}
        onConfirm={handleSaveUserEdit}
        title="Konfirmasi Simpan Data Pengguna"
        message={
          editingUser
            ? `Simpan perubahan profil${editForm.newPassword ? ' dan password baru' : ''} untuk akun @${editingUser.username}?`
            : ''
        }
        confirmText="Ya, Simpan"
        isDanger={false}
        isLoading={editSaving}
      />

      {/* Konfirmasi Hapus Satu Pengguna */}
      <ConfirmModal
        isOpen={!!deletingUser}
        onClose={() => !deleteLoading && setDeletingUser(null)}
        onConfirm={handleDeleteUser}
        title="Konfirmasi Hapus Pengguna"
        message={
          deletingUser
            ? `Apakah Anda yakin ingin menghapus akun @${deletingUser.username} (${deletingUser.name}) secara permanen? Seluruh riwayat pesanan, deposit, dan mutasi saldo akun ini juga akan terhapus.`
            : ''
        }
        confirmText="Ya, Hapus Akun"
        isDanger={true}
        isLoading={deleteLoading}
      />

      {/* Konfirmasi Hapus Pengguna Massal */}
      <ConfirmModal
        isOpen={bulkDeleteOpen}
        onClose={() => !bulkDeleteLoading && setBulkDeleteOpen(false)}
        onConfirm={handleBulkDeleteUsers}
        title={`Hapus ${selectedIds.length} Pengguna Terpilih`}
        message={`Apakah Anda yakin ingin menghapus ${selectedIds.length} akun pengguna yang dipilih secara permanen? Seluruh riwayat pesanan, deposit, dan mutasi saldo akun tersebut juga akan terhapus.`}
        confirmText={`Ya, Hapus (${selectedIds.length})`}
        isDanger={true}
        isLoading={bulkDeleteLoading}
      />
    </div>
  );
}
