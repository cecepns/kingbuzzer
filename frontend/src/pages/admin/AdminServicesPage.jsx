import React, { useState, useEffect, useCallback } from 'react';
import Modal from '@/components/common/Modal';
import ConfirmModal from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import { useDebounce } from '@/hooks/useDebounce';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  Layers,
  Search,
  RefreshCw,
  Percent,
  Edit,
  Trash2,
  Home,
  ShoppingBag,
  Database,
  CheckSquare,
} from 'lucide-react';

export default function AdminServicesPage() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [summary, setSummary] = useState({ total: 0, active_count: 0, home_count: 0 });
  const [selectedCategory, setSelectedCategory] = useState('');
  const [visibilityFilter, setVisibilityFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  // Selection for bulk visibility
  const [selectedIds, setSelectedIds] = useState([]);
  const [bulkVisLoading, setBulkVisLoading] = useState(false);
  const [bulkVisConfirm, setBulkVisConfirm] = useState(null);
  const [toggleConfirm, setToggleConfirm] = useState(null);
  const [toggleLoading, setToggleLoading] = useState(false);
  const [confirmEditSaveOpen, setConfirmEditSaveOpen] = useState(false);
  const [editSaving, setEditSaving] = useState(false);
  const [confirmBulkMarkupOpen, setConfirmBulkMarkupOpen] = useState(false);

  // JAP Sync Modal State
  const [syncModalOpen, setSyncModalOpen] = useState(false);
  const [syncDefaultActive, setSyncDefaultActive] = useState(false);
  const [syncDefaultHome, setSyncDefaultHome] = useState(false);
  const [syncing, setSyncing] = useState(false);

  // Edit Modal State
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [editingService, setEditingService] = useState(null);
  const [editForm, setEditForm] = useState({
    name: '',
    custom_markup_percent: '',
    custom_rate_idr: '',
    min_quantity: '',
    max_quantity: '',
    is_active: true,
    show_on_home: false,
    description: '',
  });

  // Bulk Markup Modal State
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [bulkCategory, setBulkCategory] = useState('All');
  const [bulkMarkupPercent, setBulkMarkupPercent] = useState('30');
  const [bulkResetCustom, setBulkResetCustom] = useState(true);
  const [bulkLoading, setBulkLoading] = useState(false);

  // Delete Confirm State
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [deleteLoading, setDeleteLoading] = useState(false);
  const [bulkDeleteModalOpen, setBulkDeleteModalOpen] = useState(false);
  const [bulkDeleteLoading, setBulkDeleteLoading] = useState(false);

  const debouncedSearch = useDebounce(searchTerm, 350);

  const fetchCategories = useCallback(async () => {
    try {
      const res = await request.get(API_ENDPOINTS.ADMIN.SERVICES.CATEGORIES);
      if (res.success && res.data) {
        setCategories(res.data);
        if (res.summary) setSummary(res.summary);
      }
    } catch (err) {
      console.error('Categories error:', err);
    }
  }, []);

  const fetchServices = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.ADMIN.SERVICES.LIST, {
        page: currentPage,
        limit,
        search: debouncedSearch,
        category: selectedCategory,
        visibility: visibilityFilter,
      });

      if (res.success) {
        setServices(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
        setSelectedIds([]);
      }
    } catch (err) {
      console.error('Fetch admin services error:', err);
      toast.error('Gagal memuat layanan');
    } finally {
      setLoading(false);
    }
  }, [currentPage, limit, debouncedSearch, selectedCategory, visibilityFilter]);

  useEffect(() => {
    fetchCategories();
  }, [fetchCategories]);

  useEffect(() => {
    fetchServices();
  }, [fetchServices]);

  const handleSyncJap = async (e) => {
    e.preventDefault();
    setSyncing(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.SERVICES.SYNC_JAP, {
        default_active: syncDefaultActive,
        default_home: syncDefaultActive && syncDefaultHome,
      });
      if (res.success) {
        toast.success(res.message || 'Sinkronisasi layanan JAP berhasil!');
        setSyncModalOpen(false);
        setCurrentPage(1);
        fetchServices();
        fetchCategories();
      } else {
        toast.error(res.message || 'Sinkronisasi gagal');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat memanggil API JAP.');
    } finally {
      setSyncing(false);
    }
  };

  const handleQuickToggle = async () => {
    if (!toggleConfirm) return;
    const { service, field } = toggleConfirm;
    const nextValue = !service[field];
    const payload =
      field === 'is_active'
        ? { is_active: nextValue, ...(nextValue ? {} : { show_on_home: false }) }
        : { show_on_home: nextValue, ...(nextValue ? { is_active: true } : {}) };

    setToggleLoading(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.SERVICES.UPDATE(service.id), payload);
      if (res.success) {
        toast.success(
          field === 'is_active'
            ? nextValue
              ? 'Layanan diaktifkan di Katalog Client'
              : 'Layanan dinonaktifkan dari Katalog Client'
            : nextValue
              ? 'Layanan ditampilkan di Beranda (Home)'
              : 'Layanan dihapus dari Beranda (Home)'
        );
        setToggleConfirm(null);
        fetchServices();
        fetchCategories();
      } else {
        toast.error(res.message || 'Gagal memperbarui status layanan');
      }
    } catch (err) {
      toast.error(err.message || 'Gagal memperbarui layanan');
    } finally {
      setToggleLoading(false);
    }
  };

  const handleBulkVisibility = async () => {
    if (selectedIds.length === 0 || !bulkVisConfirm) return;
    setBulkVisLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.SERVICES.BULK_VISIBILITY, {
        ids: selectedIds,
        ...bulkVisConfirm.payload,
      });
      if (res.success) {
        toast.success(res.message || 'Visibilitas layanan berhasil diperbarui!');
        setBulkVisConfirm(null);
        fetchServices();
        fetchCategories();
      } else {
        toast.error(res.message || 'Gagal memperbarui visibilitas');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setBulkVisLoading(false);
    }
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === services.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(services.map((s) => s.id));
    }
  };

  const toggleSelectOne = (id) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const openEditModal = (service) => {
    setEditingService(service);
    setEditForm({
      name: service.name,
      custom_markup_percent: service.custom_markup_percent !== null ? String(service.custom_markup_percent) : '',
      custom_rate_idr: service.custom_rate_idr !== null ? String(service.custom_rate_idr) : '',
      min_quantity: String(service.min_quantity),
      max_quantity: String(service.max_quantity),
      is_active: Boolean(service.is_active),
      show_on_home: Boolean(service.show_on_home),
      description: service.description || '',
    });
    setEditModalOpen(true);
  };

  const handleOpenConfirmSaveEdit = (e) => {
    e.preventDefault();
    if (!editingService) return;
    setConfirmEditSaveOpen(true);
  };

  const handleSaveEdit = async () => {
    if (!editingService) return;

    setEditSaving(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.SERVICES.UPDATE(editingService.id), {
        ...editForm,
        custom_markup_percent: editForm.custom_markup_percent !== '' ? Number(editForm.custom_markup_percent) : null,
        custom_rate_idr: editForm.custom_rate_idr !== '' ? Number(editForm.custom_rate_idr) : null,
        min_quantity: Number(editForm.min_quantity),
        max_quantity: Number(editForm.max_quantity),
      });

      if (res.success) {
        toast.success('Layanan berhasil diperbarui!');
        setConfirmEditSaveOpen(false);
        setEditModalOpen(false);
        fetchServices();
        fetchCategories();
      } else {
        toast.error(res.message || 'Gagal menyimpan perubahan');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setEditSaving(false);
    }
  };

  const handleOpenConfirmBulkMarkup = (e) => {
    e.preventDefault();
    const percent = parseFloat(bulkMarkupPercent);
    if (isNaN(percent)) {
      toast.error('Persentase markup tidak valid.');
      return;
    }
    setConfirmBulkMarkupOpen(true);
  };

  const handleBulkMarkup = async () => {
    const percent = parseFloat(bulkMarkupPercent);
    if (isNaN(percent)) {
      toast.error('Persentase markup tidak valid.');
      return;
    }

    setBulkLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.SERVICES.BULK_MARKUP, {
        category: bulkCategory,
        markup_percent: percent,
        reset_custom_rate: bulkResetCustom,
      });

      if (res.success) {
        toast.success(res.message || 'Markup massal berhasil diterapkan!');
        setConfirmBulkMarkupOpen(false);
        setBulkModalOpen(false);
        fetchServices();
      } else {
        toast.error(res.message || 'Gagal menerapkan markup massal');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setBulkLoading(false);
    }
  };

  const confirmDelete = async () => {
    if (!deletingId) return;
    setDeleteLoading(true);
    try {
      const res = await request.delete(API_ENDPOINTS.ADMIN.SERVICES.DELETE(deletingId));
      if (res.success) {
        toast.success(res.message || 'Layanan berhasil dihapus/dinonaktifkan.');
        setDeleteModalOpen(false);
        fetchServices();
        fetchCategories();
      } else {
        toast.error(res.message || 'Gagal menghapus layanan');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setDeleteLoading(false);
    }
  };

  const confirmBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    setBulkDeleteLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.SERVICES.BULK_DELETE, {
        ids: selectedIds,
      });
      if (res.success) {
        toast.success(res.message || `${selectedIds.length} layanan berhasil diproses.`);
        setBulkDeleteModalOpen(false);
        const deletedAllOnPage = selectedIds.length >= services.length && currentPage > 1;
        setSelectedIds([]);
        if (deletedAllOnPage) {
          setCurrentPage((prev) => Math.max(1, prev - 1));
        } else {
          fetchServices();
        }
        fetchCategories();
      } else {
        toast.error(res.message || 'Gagal menghapus layanan terpilih.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setBulkDeleteLoading(false);
    }
  };

  const visibilityTabs = [
    { id: 'all', label: 'Semua di DB', count: summary.total },
    { id: 'active', label: 'Katalog Client', count: summary.active_count },
    { id: 'home', label: 'Tampil di Home', count: summary.home_count },
    { id: 'inactive', label: 'Draft / Nonaktif', count: Math.max(0, summary.total - summary.active_count) },
  ];

  const inputClass =
    'w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400';

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title & Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Kelola Layanan &amp; Harga
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
            Tarik semua layanan dari API JustAnotherPanel (JAP) ke database, atur harga, dan pilih mana yang tampil di Home / Katalog Client.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setBulkModalOpen(true)}
            className="neo-btn px-4 py-2.5 rounded-xl bg-white hover:bg-amber-100 text-xs font-extrabold text-slate-900 flex items-center gap-1.5 cursor-pointer"
          >
            <Percent className="w-3.5 h-3.5 text-violet-600" />
            <span>Markup Massal</span>
          </button>

          <button
            type="button"
            onClick={() => setSyncModalOpen(true)}
            className="neo-btn px-4 py-2.5 rounded-xl bg-violet-600 hover:bg-violet-700 text-white text-xs font-extrabold flex items-center gap-2 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
            <span>Sinkronisasi Layanan JAP</span>
          </button>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="neo-card-static p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-300 border-2 border-slate-900 flex items-center justify-center text-slate-900 shrink-0">
            <Database className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-extrabold text-slate-500 uppercase">Total Tersimpan di DB</p>
            <p className="text-xl font-black text-slate-900">{formatNumber(summary.total)} Layanan</p>
          </div>
        </div>

        <div className="neo-card-static p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-300 border-2 border-slate-900 flex items-center justify-center text-slate-900 shrink-0">
            <ShoppingBag className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-extrabold text-slate-500 uppercase">Aktif di Katalog Client</p>
            <p className="text-xl font-black text-slate-900">{formatNumber(summary.active_count)} Produk</p>
          </div>
        </div>

        <div className="neo-card-static p-4 flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-violet-300 border-2 border-slate-900 flex items-center justify-center text-slate-900 shrink-0">
            <Home className="w-5 h-5" />
          </div>
          <div>
            <p className="text-[11px] font-extrabold text-slate-500 uppercase">Tampil di Beranda (Home)</p>
            <p className="text-xl font-black text-slate-900">{formatNumber(summary.home_count)} Unggulan</p>
          </div>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="neo-card-static p-4 space-y-4">
        {/* Visibility Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {visibilityTabs.map((tab) => {
            const active = visibilityFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setVisibilityFilter(tab.id);
                  setCurrentPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-900 hover:bg-amber-100'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                    active ? 'bg-white text-violet-700' : 'bg-slate-100 text-slate-800'
                  }`}
                >
                  {formatNumber(tab.count)}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-col md:flex-row items-center justify-between gap-3">
          <div className="w-full md:w-72">
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-white border-2 border-slate-900 text-slate-900 font-semibold rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none cursor-pointer"
            >
              <option value="">Semua Kategori ({categories.length})</option>
              {categories.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <div className="w-full md:w-96 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari ID JAP, nama layanan, atau kategori..."
              className="w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-4 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400"
            />
          </div>
        </div>
      </div>

      {/* Bulk Selection Action Bar */}
      {selectedIds.length > 0 && (
        <div className="p-3.5 rounded-2xl bg-amber-300 border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-black text-slate-900">
            <CheckSquare className="w-4 h-4" />
            <span>{selectedIds.length} layanan dipilih</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={bulkVisLoading}
              onClick={() => setBulkVisConfirm({ label: 'aktifkan ke Katalog Client', payload: { is_active: true }, isDanger: false })}
              className="neo-btn px-3 py-1.5 rounded-xl bg-emerald-500 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              Aktifkan ke Katalog
            </button>
            <button
              type="button"
              disabled={bulkVisLoading}
              onClick={() => setBulkVisConfirm({ label: 'tampilkan di Beranda (Home)', payload: { is_active: true, show_on_home: true }, isDanger: false })}
              className="neo-btn px-3 py-1.5 rounded-xl bg-violet-600 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              Tampilkan di Home
            </button>
            <button
              type="button"
              disabled={bulkVisLoading}
              onClick={() => setBulkVisConfirm({ label: 'hapus dari Beranda (Home)', payload: { show_on_home: false }, isDanger: false })}
              className="neo-btn px-3 py-1.5 rounded-xl bg-white text-slate-900 text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              Hapus dari Home
            </button>
            <button
              type="button"
              disabled={bulkVisLoading || bulkDeleteLoading}
              onClick={() => setBulkVisConfirm({ label: 'nonaktifkan dari Katalog Client', payload: { is_active: false }, isDanger: true })}
              className="neo-btn px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white text-xs font-extrabold cursor-pointer disabled:opacity-50"
            >
              Nonaktifkan
            </button>
            <button
              type="button"
              disabled={bulkVisLoading || bulkDeleteLoading}
              onClick={() => setBulkDeleteModalOpen(true)}
              className="neo-btn px-3 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-extrabold flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus Terpilih ({selectedIds.length})</span>
            </button>
          </div>
        </div>
      )}

      {/* Services Table */}
      <div className="neo-card-static overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={8} />
        ) : services.length === 0 ? (
          <EmptyState
            icon={Layers}
            title="Tidak Ada Layanan"
            description="Layanan tidak ditemukan. Klik tombol Sinkronisasi Layanan JAP untuk menarik semua layanan dari provider."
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
                        checked={services.length > 0 && selectedIds.length === services.length}
                        onChange={toggleSelectAll}
                        className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer"
                      />
                    </th>
                    <th className="py-3.5 px-3 w-20">ID JAP</th>
                    <th className="py-3.5 px-3">Layanan</th>
                    <th className="py-3.5 px-3 w-24">Rate JAP</th>
                    <th className="py-3.5 px-3 w-28">Harga Jual</th>
                    <th className="py-3.5 px-3 w-24">Markup</th>
                    <th className="py-3.5 px-3 w-28 text-center">Katalog Client</th>
                    <th className="py-3.5 px-3 w-28 text-center">Tampil Home</th>
                    <th className="py-3.5 px-3 w-24 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {services.map((s) => (
                    <tr key={s.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-3.5 px-3">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(s.id)}
                          onChange={() => toggleSelectOne(s.id)}
                          className="w-4 h-4 rounded border-2 border-slate-900 accent-violet-600 cursor-pointer"
                        />
                      </td>
                      <td className="py-3.5 px-3 font-mono font-bold text-slate-500">
                        #{s.provider_service_id}
                      </td>
                      <td className="py-3.5 px-3 max-w-sm">
                        <span className="text-[10px] font-extrabold text-violet-800 bg-violet-100 border border-slate-900 px-2 py-0.5 rounded-md mr-1.5 inline-block uppercase">
                          {s.category}
                        </span>
                        <span className="font-bold text-slate-900 block mt-1 leading-snug">
                          {s.name}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 font-mono font-semibold text-slate-700 whitespace-nowrap">
                        ${Number(s.rate_usd).toFixed(3)}
                      </td>
                      <td className="py-3.5 px-3 font-black text-violet-700 whitespace-nowrap">
                        {formatRupiah(s.effective_price_idr)}
                      </td>
                      <td className="py-3.5 px-3 whitespace-nowrap">
                        {s.custom_rate_idr ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-cyan-200 text-slate-900 border border-slate-900">
                            Custom IDR
                          </span>
                        ) : s.custom_markup_percent !== null ? (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-extrabold bg-violet-200 text-slate-900 border border-slate-900">
                            +{s.custom_markup_percent}%
                          </span>
                        ) : (
                          <span className="text-slate-500 text-[11px] font-bold">Global</span>
                        )}
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setToggleConfirm({ service: s, field: 'is_active' })}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border-2 border-slate-900 transition-all cursor-pointer ${
                            s.is_active
                              ? 'bg-emerald-300 text-slate-900 hover:bg-emerald-400'
                              : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                          }`}
                          title="Klik untuk aktif/nonaktifkan di Katalog & Order Client"
                        >
                          {s.is_active ? 'Aktif' : 'Draft'}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-center whitespace-nowrap">
                        <button
                          type="button"
                          onClick={() => setToggleConfirm({ service: s, field: 'show_on_home' })}
                          className={`px-2.5 py-1 rounded-full text-[11px] font-extrabold border-2 border-slate-900 transition-all cursor-pointer ${
                            s.show_on_home && s.is_active
                              ? 'bg-amber-300 text-slate-900 hover:bg-amber-400'
                              : 'bg-white text-slate-500 hover:bg-amber-50'
                          }`}
                          title="Klik untuk tampil/sembunyikan di Beranda (Home)"
                        >
                          {s.show_on_home && s.is_active ? 'Tampil' : 'Tidak'}
                        </button>
                      </td>
                      <td className="py-3.5 px-3 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(s)}
                            className="p-1.5 text-slate-800 bg-white border-2 border-slate-900 rounded-lg hover:bg-amber-200 transition-colors cursor-pointer"
                            title="Edit Layanan / Markup"
                          >
                            <Edit className="w-3.5 h-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setDeletingId(s.id);
                              setDeleteModalOpen(true);
                            }}
                            className="p-1.5 text-rose-700 bg-white border-2 border-slate-900 rounded-lg hover:bg-rose-200 transition-colors cursor-pointer"
                            title="Hapus / Nonaktifkan"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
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

      {/* Modal Sinkronisasi JAP */}
      {syncModalOpen && (
        <Modal
          isOpen={syncModalOpen}
          onClose={() => !syncing && setSyncModalOpen(false)}
          title="Sinkronisasi Semua Layanan dari JAP"
          size="md"
        >
          <form onSubmit={handleSyncJap} className="space-y-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-amber-50 border-2 border-slate-900 text-slate-800 space-y-1.5">
              <p className="font-extrabold text-slate-900">Cara Kerja Sinkronisasi JAP:</p>
              <p className="text-xs leading-relaxed">
                Sistem akan mengambil <strong>seluruh daftar layanan</strong> dari API JustAnotherPanel (<code>https://justanotherpanel.com/api/v2</code>) dan menyimpannya ke database lokal. Layanan yang sudah ada akan diperbarui rate USD &amp; limitnya tanpa menimpa pengaturan visibilitas atau markup custom Anda.
              </p>
            </div>

            <div className="space-y-3 pt-1">
              <label className="flex items-start gap-2.5 p-3 rounded-xl border-2 border-slate-900 bg-white cursor-pointer">
                <input
                  type="checkbox"
                  checked={syncDefaultActive}
                  onChange={(e) => {
                    setSyncDefaultActive(e.target.checked);
                    if (!e.target.checked) setSyncDefaultHome(false);
                  }}
                  className="w-4 h-4 mt-0.5 accent-violet-600 cursor-pointer"
                />
                <div>
                  <span className="font-extrabold text-slate-900 block">
                    Langsung aktifkan layanan baru ke Katalog Client
                  </span>
                  <span className="text-[11px] text-slate-600">
                    Jika tidak dicentang (disarankan), layanan baru dari JAP masuk sebagai <strong>Draft</strong> agar Anda bisa memilih manual mana saja yang ingin dijual.
                  </span>
                </div>
              </label>

              {syncDefaultActive && (
                <label className="flex items-start gap-2.5 p-3 rounded-xl border-2 border-slate-900 bg-amber-50 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={syncDefaultHome}
                    onChange={(e) => setSyncDefaultHome(e.target.checked)}
                    className="w-4 h-4 mt-0.5 accent-violet-600 cursor-pointer"
                  />
                  <div>
                    <span className="font-extrabold text-slate-900 block">
                      Sekaligus tampilkan layanan baru di Home
                    </span>
                    <span className="text-[11px] text-slate-600">
                      Beranda hanya menampilkan maksimal 12 kartu; disarankan pilih manual layanan unggulan saja.
                    </span>
                  </div>
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setSyncModalOpen(false)}
                disabled={syncing}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={syncing}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${syncing ? 'animate-spin' : ''}`} />
                <span>{syncing ? 'Menyinkronkan dari JAP...' : 'Mulai Sinkronisasi JAP'}</span>
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Edit Service */}
      {editModalOpen && editingService && (
        <Modal
          isOpen={editModalOpen}
          onClose={() => setEditModalOpen(false)}
          title={`Edit Layanan #${editingService.provider_service_id}`}
          size="md"
        >
          <form onSubmit={handleOpenConfirmSaveEdit} className="space-y-4 text-xs sm:text-sm">
            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Nama Layanan
              </label>
              <input
                type="text"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                className={inputClass}
                required
              />
            </div>

            <div className="p-3 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs space-y-1">
              <span className="text-slate-600 font-bold">Rate Provider JAP:</span>
              <div className="font-mono font-black text-slate-900 text-sm">
                ${Number(editingService.rate_usd).toFixed(4)} USD per 1.000
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Custom Markup (%)
                </label>
                <input
                  type="number"
                  step="0.1"
                  value={editForm.custom_markup_percent}
                  onChange={(e) => setEditForm({ ...editForm, custom_markup_percent: e.target.value })}
                  placeholder="Kosongkan jika ikut global"
                  className={inputClass}
                />
                <span className="text-[11px] text-slate-500 mt-1 block">Contoh: 30 untuk markup 30%</span>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Custom Harga Fix (Rp per 1.000)
                </label>
                <input
                  type="number"
                  value={editForm.custom_rate_idr}
                  onChange={(e) => setEditForm({ ...editForm, custom_rate_idr: e.target.value })}
                  placeholder="Kosongkan jika pakai %"
                  className={inputClass}
                />
                <span className="text-[11px] text-slate-500 mt-1 block">Mengabaikan kurs USD &amp; markup % jika diisi</span>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Min Quantity
                </label>
                <input
                  type="number"
                  value={editForm.min_quantity}
                  onChange={(e) => setEditForm({ ...editForm, min_quantity: e.target.value })}
                  className={`${inputClass} font-mono`}
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-900 mb-1">
                  Max Quantity
                </label>
                <input
                  type="number"
                  value={editForm.max_quantity}
                  onChange={(e) => setEditForm({ ...editForm, max_quantity: e.target.value })}
                  className={`${inputClass} font-mono`}
                  required
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Deskripsi / Catatan Layanan
              </label>
              <textarea
                rows={3}
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
                className={inputClass}
              />
            </div>

            <div className="space-y-2.5 pt-1">
              <label className="flex items-center gap-2.5 p-2.5 rounded-xl border-2 border-slate-900 bg-emerald-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.is_active}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEditForm({
                      ...editForm,
                      is_active: checked,
                      show_on_home: checked ? editForm.show_on_home : false,
                    });
                  }}
                  className="w-4 h-4 accent-violet-600 cursor-pointer"
                />
                <span className="text-xs font-extrabold text-slate-900">
                  Aktif di Katalog &amp; Bisa Dibeli Client
                </span>
              </label>

              <label className="flex items-center gap-2.5 p-2.5 rounded-xl border-2 border-slate-900 bg-amber-50 cursor-pointer">
                <input
                  type="checkbox"
                  checked={editForm.show_on_home}
                  onChange={(e) => {
                    const checked = e.target.checked;
                    setEditForm({
                      ...editForm,
                      show_on_home: checked,
                      is_active: checked ? true : editForm.is_active,
                    });
                  }}
                  className="w-4 h-4 accent-violet-600 cursor-pointer"
                />
                <span className="text-xs font-extrabold text-slate-900">
                  Tampilkan di Beranda (Home Showcase)
                </span>
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setEditModalOpen(false)}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
              >
                Simpan Perubahan
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Modal Bulk Markup */}
      {bulkModalOpen && (
        <Modal
          isOpen={bulkModalOpen}
          onClose={() => setBulkModalOpen(false)}
          title="Terapkan Markup Massal (%)"
          size="sm"
        >
          <form onSubmit={handleOpenConfirmBulkMarkup} className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-600 font-medium text-xs">
              Ubah persentase keuntungan untuk semua layanan dalam suatu kategori sekaligus.
            </p>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Pilih Target Kategori
              </label>
              <select
                value={bulkCategory}
                onChange={(e) => setBulkCategory(e.target.value)}
                className={`${inputClass} cursor-pointer`}
              >
                <option value="All">Semua Kategori (Seluruh Layanan)</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-900 mb-1">
                Persentase Markup Baru (%)
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="1"
                  value={bulkMarkupPercent}
                  onChange={(e) => setBulkMarkupPercent(e.target.value)}
                  placeholder="Contoh: 30"
                  className={`${inputClass} pr-8 font-bold`}
                  required
                />
                <span className="text-slate-600 absolute right-3 top-1/2 -translate-y-1/2 font-black">%</span>
              </div>
            </div>

            <label className="flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={bulkResetCustom}
                onChange={(e) => setBulkResetCustom(e.target.checked)}
                className="w-4 h-4 accent-violet-600 cursor-pointer"
              />
              <span className="text-xs font-semibold text-slate-700">
                Reset harga fix manual agar mengikuti persentase ini
              </span>
            </label>

            <div className="flex justify-end gap-2 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setBulkModalOpen(false)}
                disabled={bulkLoading}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={bulkLoading}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl cursor-pointer"
              >
                {bulkLoading ? 'Menerapkan...' : 'Terapkan Markup'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Delete / Deactivate Confirm Dialog */}
      <ConfirmModal
        isOpen={deleteModalOpen}
        onClose={() => setDeleteModalOpen(false)}
        onConfirm={confirmDelete}
        title="Hapus Layanan"
        message="Apakah Anda yakin ingin menghapus layanan ini? Jika layanan memiliki riwayat pesanan, statusnya akan dinonaktifkan."
        confirmText="Ya, Hapus"
        isLoading={deleteLoading}
      />

      {/* Bulk Delete Confirm Dialog */}
      <ConfirmModal
        isOpen={bulkDeleteModalOpen}
        onClose={() => !bulkDeleteLoading && setBulkDeleteModalOpen(false)}
        onConfirm={confirmBulkDelete}
        title={`Hapus ${selectedIds.length} Layanan Terpilih`}
        message={`Apakah Anda yakin ingin menghapus ${selectedIds.length} layanan yang dipilih? Layanan tanpa riwayat pesanan akan dihapus permanen, sedangkan yang memiliki riwayat pesanan akan dinonaktifkan.`}
        confirmText={`Ya, Hapus (${selectedIds.length})`}
        isDanger={true}
        isLoading={bulkDeleteLoading}
      />

      {/* Quick Toggle Confirm Dialog */}
      <ConfirmModal
        isOpen={!!toggleConfirm}
        onClose={() => !toggleLoading && setToggleConfirm(null)}
        onConfirm={handleQuickToggle}
        title="Konfirmasi Ubah Visibilitas"
        message={
          toggleConfirm
            ? toggleConfirm.field === 'is_active'
              ? `${toggleConfirm.service.is_active ? 'Nonaktifkan (jadikan Draft)' : 'Aktifkan ke Katalog Client'} layanan "${toggleConfirm.service.name}"?`
              : `${toggleConfirm.service.show_on_home ? 'Hapus dari Beranda (Home)' : 'Tampilkan di Beranda (Home)'} layanan "${toggleConfirm.service.name}"?`
            : ''
        }
        confirmText="Ya, Ubah"
        isDanger={Boolean(toggleConfirm?.service?.[toggleConfirm?.field])}
        isLoading={toggleLoading}
      />

      {/* Bulk Visibility Confirm Dialog */}
      <ConfirmModal
        isOpen={!!bulkVisConfirm}
        onClose={() => !bulkVisLoading && setBulkVisConfirm(null)}
        onConfirm={handleBulkVisibility}
        title="Konfirmasi Ubah Visibilitas Massal"
        message={
          bulkVisConfirm
            ? `Apakah Anda yakin ingin ${bulkVisConfirm.label} untuk ${selectedIds.length} layanan yang dipilih?`
            : ''
        }
        confirmText="Ya, Terapkan"
        isDanger={Boolean(bulkVisConfirm?.isDanger)}
        isLoading={bulkVisLoading}
      />

      {/* Save Edit Service Confirm Dialog */}
      <ConfirmModal
        isOpen={confirmEditSaveOpen}
        onClose={() => !editSaving && setConfirmEditSaveOpen(false)}
        onConfirm={handleSaveEdit}
        title="Konfirmasi Simpan Layanan"
        message={editingService ? `Simpan perubahan harga, limit, dan visibilitas untuk "${editForm.name}"?` : ''}
        confirmText="Ya, Simpan"
        isDanger={false}
        isLoading={editSaving}
      />

      {/* Bulk Markup Confirm Dialog */}
      <ConfirmModal
        isOpen={confirmBulkMarkupOpen}
        onClose={() => !bulkLoading && setConfirmBulkMarkupOpen(false)}
        onConfirm={handleBulkMarkup}
        title="Konfirmasi Markup Massal"
        message={`Terapkan markup keuntungan ${bulkMarkupPercent}% untuk ${bulkCategory === 'All' ? 'SEMUA kategori layanan' : `kategori "${bulkCategory}"`}?`}
        confirmText="Ya, Terapkan Markup"
        isDanger={false}
        isLoading={bulkLoading}
      />
    </div>
  );
}
