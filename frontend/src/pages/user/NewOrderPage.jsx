import React, { useState, useEffect, useCallback } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import Modal from '@/components/common/Modal';
import SearchableSelect from '@/components/common/SearchableSelect';
import { getPlatformTheme } from '@/utils/platformTheme';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  ShoppingCart,
  Layers,
  Link2,
  Hash,
  AlertCircle,
  AlertTriangle,
  Sparkles,
  HelpCircle,
  PlusCircle,
  RotateCcw,
} from 'lucide-react';

export default function NewOrderPage() {
  const { user, refreshProfile } = useAuth();
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [services, setServices] = useState([]);
  const [selectedServiceId, setSelectedServiceId] = useState('');
  const [selectedService, setSelectedService] = useState(null);
  const [targetLink, setTargetLink] = useState('');
  const [quantity, setQuantity] = useState('');
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [activeOrders, setActiveOrders] = useState([]);

  const [searchParams] = useSearchParams();
  const preSelectedServiceId = searchParams.get('service_id');
  const navigate = useNavigate();

  const loadCategoryServices = useCallback(async (categoryName) => {
    try {
      const servRes = await request.get(API_ENDPOINTS.PUBLIC.SERVICES, {
        category: categoryName || '',
        limit: 200,
      });
      if (servRes.success && servRes.data) {
        setServices(servRes.data);
        return servRes.data;
      }
    } catch (err) {
      console.error('Load category services error:', err);
    }
    return [];
  }, []);

  const loadInitialData = useCallback(async () => {
    setLoading(true);
    try {
      const catRes = await request.get(API_ENDPOINTS.PUBLIC.CATEGORIES);
      if (catRes.success && catRes.data) {
        setCategories(catRes.data);
      }

      const initialServices = await loadCategoryServices('');
      if (preSelectedServiceId && initialServices.length > 0) {
        const match = initialServices.find((s) => String(s.id) === String(preSelectedServiceId));
        if (match) {
          setSelectedCategory(match.category);
          setSelectedServiceId(match.id);
          setSelectedService(match);
        }
      }

      const ordersRes = await request.get(API_ENDPOINTS.USER.ORDERS.LIST, { limit: 100 });
      if (ordersRes.success && Array.isArray(ordersRes.data)) {
        setActiveOrders(
          ordersRes.data.filter((o) => ['Pending', 'Processing', 'In Progress'].includes(o.status))
        );
      }
    } catch (err) {
      console.error('Load initial order error:', err);
    } finally {
      setLoading(false);
    }
  }, [preSelectedServiceId, loadCategoryServices]);

  useEffect(() => {
    refreshProfile();
    loadInitialData();
  }, [refreshProfile, loadInitialData]);

  const filteredServices = selectedCategory
    ? services.filter((s) => s.category === selectedCategory)
    : services;

  const handleCategorySelect = async (catValue) => {
    const cat = catValue || '';
    setSelectedCategory(cat);
    setSelectedServiceId('');
    setSelectedService(null);
    if (cat) {
      await loadCategoryServices(cat);
    }
  };

  const handleServiceSelect = (sId, serviceObj) => {
    if (!sId) {
      setSelectedServiceId('');
      setSelectedService(null);
      return;
    }
    setSelectedServiceId(sId);
    const match = serviceObj || services.find((s) => String(s.id) === String(sId));
    setSelectedService(match || null);
    if (match && quantity) {
      const numQ = parseInt(quantity);
      if (numQ < match.min_quantity) setQuantity(String(match.min_quantity));
    }
  };

  const numQty = parseInt(quantity) || 0;
  const pricePer1k = selectedService ? Number(selectedService.price_per_1000) : 0;
  const totalPrice = selectedService && numQty > 0 ? Math.ceil((pricePer1k / 1000) * numQty) : 0;
  const userBalance = Number(user?.balance || 0);
  const remainingBalance = userBalance - totalPrice;
  const isInsufficient = totalPrice > userBalance;

  const igFollowersText = `${selectedService?.category || selectedCategory || ''} ${selectedService?.name || ''}`.toLowerCase();
  const isInstagramFollowers =
    (igFollowersText.includes('instagram') || /\big\b/.test(igFollowersText)) &&
    igFollowersText.includes('follower');

  const normalizeTarget = (raw) => String(raw || '').trim().toLowerCase().replace(/\/+$/, '');
  const activeDuplicateOrder =
    selectedService && targetLink.trim()
      ? activeOrders.find(
          (o) =>
            Number(o.service_id) === Number(selectedService.id) &&
            normalizeTarget(o.target_link) === normalizeTarget(targetLink)
        )
      : null;

  const isValid =
    selectedService &&
    targetLink.trim().length > 0 &&
    numQty >= (selectedService?.min_quantity || 1) &&
    numQty <= (selectedService?.max_quantity || 1000000) &&
    !isInsufficient &&
    !activeDuplicateOrder;

  const handleOpenConfirm = (e) => {
    e.preventDefault();
    if (activeDuplicateOrder) {
      toast.error(
        `Pesanan ${activeDuplicateOrder.order_code} untuk layanan dan target link ini masih berstatus ${activeDuplicateOrder.status}.`
      );
      return;
    }
    if (!isValid) return;
    setConfirmModalOpen(true);
  };

  const handleSubmitOrder = async () => {
    setSubmitting(true);
    try {
      const res = await request.post(API_ENDPOINTS.USER.ORDERS.CREATE, {
        service_id: selectedService.id,
        target_link: targetLink.trim(),
        quantity: numQty,
      });

      if (res.success) {
        toast.success(`Pesanan ${res.data.order_code} berhasil dibuat!`);
        refreshProfile();
        setConfirmModalOpen(false);
        navigate('/dashboard/orders');
      } else {
        toast.error(res.message || 'Gagal membuat pesanan');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl px-4 py-3 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400';

  const renderCategoryBadge = (catName) => {
    const theme = getPlatformTheme(catName);
    const ThemeIcon = theme.icon;
    return (
      <div className="flex items-center gap-2.5 min-w-0">
        {theme.imageSrc ? (
          <span className="w-6 h-6 rounded-lg bg-white border border-slate-900 p-0.5 flex items-center justify-center shrink-0">
            <img src={theme.imageSrc} alt="" className="w-full h-full object-contain" />
          </span>
        ) : (
          <span className={`w-6 h-6 rounded-lg border border-slate-900 flex items-center justify-center text-white shrink-0 ${theme.artworkBg}`}>
            {ThemeIcon && <ThemeIcon className="w-3.5 h-3.5" />}
          </span>
        )}
        <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">{catName}</span>
      </div>
    );
  };

  return (
    <div className="max-w-5xl mx-auto space-y-6 animate-fade-in-up">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Buat Pesanan Baru
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
          Pilih kategori dan cari layanan media sosial yang Anda inginkan, masukkan link target, pesanan diproses otomatis 24/7.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Form (2 cols) */}
        <div className="lg:col-span-2 neo-card-static p-6 sm:p-8 space-y-5">
          <form onSubmit={handleOpenConfirm} className="space-y-5">
            {/* 1. Searchable Category Select */}
            <div>
              <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Layers className="w-4 h-4 text-violet-700" />
                <span>1. Pilih Kategori Media Sosial</span>
              </label>
              <SearchableSelect
                options={categories}
                value={selectedCategory}
                onChange={handleCategorySelect}
                placeholder="-- Pilih Kategori Platform --"
                searchPlaceholder="Cari kategori (contoh: Instagram, TikTok, YouTube)..."
                emptyMessage="Kategori tidak ditemukan."
                getOptionValue={(c) => c}
                getOptionLabel={(c) => c}
                renderValue={(c) => renderCategoryBadge(c)}
                renderOption={(c) => renderCategoryBadge(c)}
              />
            </div>

            {/* 2. Searchable Service Select */}
            <div>
              <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <ShoppingCart className="w-4 h-4 text-violet-700" />
                <span>2. Pilih Layanan Spesifik</span>
              </label>
              <SearchableSelect
                options={filteredServices}
                value={selectedServiceId}
                onChange={handleServiceSelect}
                disabled={!selectedCategory}
                placeholder={selectedCategory ? '-- Cari & Pilih Layanan --' : '-- Pilih Kategori Terlebih Dahulu --'}
                searchPlaceholder="Ketik ID atau nama layanan (contoh: Indonesia, Real, Views)..."
                emptyMessage="Layanan tidak ditemukan di kategori ini."
                getOptionValue={(s) => s.id}
                getOptionLabel={(s) => s.name}
                filterOption={(s, q) =>
                  s.name.toLowerCase().includes(q) ||
                  String(s.provider_service_id || s.id).includes(q) ||
                  s.category.toLowerCase().includes(q)
                }
                renderValue={(s) => (
                  <div className="flex items-center justify-between gap-2 min-w-0">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="px-1.5 py-0.5 rounded bg-amber-300 border border-slate-900 text-[10px] font-black font-mono text-slate-900 shrink-0">
                        #{s.provider_service_id || s.id}
                      </span>
                      <span className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {s.name}
                      </span>
                    </div>
                    <span className="text-xs font-black text-violet-700 shrink-0">
                      {formatRupiah(s.price_per_1000)}/1K
                    </span>
                  </div>
                )}
                renderOption={(s) => (
                  <div className="space-y-1">
                    <div className="flex items-center flex-wrap gap-1.5">
                      <span className="px-1.5 py-0.5 rounded bg-amber-200 border border-slate-900 text-[10px] font-black font-mono text-slate-900">
                        #{s.provider_service_id || s.id}
                      </span>
                      {s.refill && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-emerald-200 border border-slate-900 text-[10px] font-extrabold text-emerald-950">
                          <RotateCcw className="w-2.5 h-2.5" />
                          Refill
                        </span>
                      )}
                      <span className="text-xs font-bold text-slate-900 leading-snug">
                        {s.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] pt-0.5">
                      <span className="font-mono text-slate-500 font-semibold">
                        Min {formatNumber(s.min_quantity)} • Max {formatNumber(s.max_quantity)}
                      </span>
                      <span className="font-black text-violet-700">
                        {formatRupiah(s.price_per_1000)} / 1.000
                      </span>
                    </div>
                  </div>
                )}
              />
            </div>

            {selectedService && (
              <div className="p-4 rounded-xl bg-amber-50 border-2 border-slate-900 space-y-2">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 font-bold">Harga Satuan per 1.000:</span>
                  <span className="font-black text-violet-700 text-sm">
                    {formatRupiah(selectedService.price_per_1000)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 font-bold">Batas Order:</span>
                  <span className="font-mono text-slate-900 font-extrabold">
                    Min: {formatNumber(selectedService.min_quantity)} / Max: {formatNumber(selectedService.max_quantity)}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-slate-600 font-bold">Garansi Refill:</span>
                  <span className={`font-extrabold ${selectedService.refill ? 'text-emerald-700' : 'text-slate-500'}`}>
                    {selectedService.refill ? '✓ Tersedia Garansi Refill' : '✗ Tidak Ada Refill'}
                  </span>
                </div>
                {selectedService.description && (
                  <div className="pt-2 mt-2 border-t-2 border-slate-900/10 text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
                    <span className="font-extrabold text-slate-900 block mb-0.5">Catatan Layanan:</span>
                    {selectedService.description}
                  </div>
                )}
              </div>
            )}

            {isInstagramFollowers && (
              <div className="p-4 rounded-xl bg-rose-50 border-2 border-rose-600 shadow-[3px_3px_0px_0px_#e11d48] text-rose-950 space-y-2">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
                  <div className="text-xs leading-relaxed space-y-1.5">
                    <p className="font-extrabold text-rose-900">
                      Pembelian followers Instagram wajib melakukan setting ini di pengaturan sebelum order.
                    </p>
                    <p className="font-bold text-rose-800">
                      Langkah: buka Setting &gt; Ikuti dan undang teman &gt; Laporkan untuk ditinjau (WAJIB DINONAKTIFKAN / FLAG).
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-2 flex items-center gap-1.5">
                <Link2 className="w-4 h-4 text-violet-700" />
                <span>3. Link Target / Username</span>
              </label>
              <input
                type="text"
                value={targetLink}
                onChange={(e) => setTargetLink(e.target.value)}
                placeholder="Contoh: https://instagram.com/akunanda atau https://tiktok.com/@creator/video/123"
                className={`${inputClass} font-mono`}
                required
              />
              <p className="text-[11px] text-slate-500 font-medium mt-1">
                Pastikan akun/postingan bersifat PUBLIK (tidak diprivate).
              </p>
              {activeDuplicateOrder && (
                <div className="mt-2.5 p-3 rounded-xl bg-rose-50 border-2 border-rose-600 text-rose-900 text-xs flex items-start gap-2">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-bold leading-relaxed">
                      Pesanan <span className="font-mono font-black">{activeDuplicateOrder.order_code}</span> dengan layanan dan target link yang sama masih berstatus{' '}
                      <span className="font-black">{activeDuplicateOrder.status}</span>. Tunggu hingga selesai sebelum order ulang.
                    </p>
                    <Link to="/dashboard/orders" className="inline-block font-extrabold text-rose-700 underline">
                      Cek Status di Riwayat Pesanan →
                    </Link>
                  </div>
                </div>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Hash className="w-4 h-4 text-violet-700" />
                  <span>4. Jumlah Pesanan</span>
                </label>
                {selectedService && (
                  <span className="text-[11px] text-slate-600 font-mono font-bold">
                    Min: {formatNumber(selectedService.min_quantity)} - Max: {formatNumber(selectedService.max_quantity)}
                  </span>
                )}
              </div>
              <input
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                placeholder={selectedService ? `Minimal ${selectedService.min_quantity}` : '1000'}
                min={selectedService?.min_quantity || 1}
                max={selectedService?.max_quantity || 1000000}
                className={`${inputClass} font-mono font-bold`}
                required
              />
            </div>

            <button
              type="submit"
              disabled={!isValid || loading}
              className="neo-btn w-full py-3.5 px-6 rounded-xl font-extrabold text-sm bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Proses Pesanan Sekarang</span>
            </button>
          </form>
        </div>

        {/* Right Live Calculator & Balance Widget */}
        <div className="space-y-5">
          <div className="neo-card-static p-6 space-y-4">
            <h3 className="text-sm font-black text-slate-900 tracking-wide flex items-center gap-2 pb-2 border-b-2 border-slate-900">
              <Sparkles className="w-4 h-4 text-violet-700" />
              <span>Rincian Pembayaran</span>
            </h3>

            <div className="space-y-3 text-xs pt-1">
              <div className="flex items-center justify-between text-slate-600 font-semibold">
                <span>Harga per 1.000:</span>
                <span className="font-extrabold text-slate-900">
                  {formatRupiah(pricePer1k)}
                </span>
              </div>
              <div className="flex items-center justify-between text-slate-600 font-semibold">
                <span>Jumlah Dipesan:</span>
                <span className="font-mono font-extrabold text-slate-900">
                  {formatNumber(numQty)}
                </span>
              </div>
              <div className="pt-3 border-t-2 border-slate-200 flex items-center justify-between">
                <span className="font-extrabold text-slate-900">Total Biaya:</span>
                <span className="text-lg font-black text-violet-700">
                  {formatRupiah(totalPrice)}
                </span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-semibold">Saldo Anda Saat Ini:</span>
                <span className="font-extrabold text-slate-900">{formatRupiah(userBalance)}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 font-semibold">Sisa Saldo:</span>
                <span className={`font-black ${remainingBalance < 0 ? 'text-rose-700' : 'text-emerald-700'}`}>
                  {formatRupiah(Math.max(0, remainingBalance))}
                </span>
              </div>
            </div>

            {isInsufficient && (
              <div className="p-3.5 rounded-xl bg-rose-100 border-2 border-slate-900 text-rose-900 text-xs space-y-2">
                <div className="flex items-center gap-2 font-black">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>Saldo Anda Tidak Cukup</span>
                </div>
                <p className="text-[11px] font-medium leading-relaxed">
                  Kurang {formatRupiah(totalPrice - userBalance)}. Silakan lakukan top up saldo untuk melanjutkan.
                </p>
                <Link
                  to="/dashboard/deposit"
                  className="neo-btn w-full inline-flex items-center justify-center gap-1.5 py-2 px-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-extrabold text-xs"
                >
                  <PlusCircle className="w-3.5 h-3.5" />
                  <span>Top Up Saldo Sekarang</span>
                </Link>
              </div>
            )}
          </div>

          <div className="neo-card-static p-5 text-xs text-slate-700 space-y-2 bg-amber-50">
            <h4 className="font-black text-slate-900 flex items-center gap-1.5">
              <HelpCircle className="w-3.5 h-3.5 text-violet-700" />
              <span>Ketentuan Pemesanan:</span>
            </h4>
            <ul className="space-y-1.5 list-disc list-inside text-[11px] font-medium text-slate-700 leading-relaxed">
              <li>Jangan melakukan order ganda pada link yang sama sebelum order pertama selesai.</li>
              <li>Pastikan link target valid dan akun tidak di-private.</li>
              <li>Order yang sudah masuk server tidak dapat dibatalkan manual secara sepihak.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* Confirmation Modal */}
      {confirmModalOpen && selectedService && (
        <Modal
          isOpen={confirmModalOpen}
          onClose={() => setConfirmModalOpen(false)}
          title="Konfirmasi Pemesanan"
          size="sm"
        >
          <div className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-700 font-medium">
              Apakah rincian pesanan Anda sudah benar? Saldo Anda akan otomatis terpotong sebesar{' '}
              <span className="font-black text-violet-700">{formatRupiah(totalPrice)}</span>.
            </p>

            <div className="p-4 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs space-y-2.5">
              <div>
                <span className="text-slate-500 font-semibold block text-[11px]">Layanan:</span>
                <span className="font-extrabold text-slate-900">{selectedService.name}</span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block text-[11px]">Link Target:</span>
                <span className="font-mono font-bold text-violet-700 break-all">{targetLink}</span>
              </div>
              <div className="flex justify-between pt-2 border-t-2 border-slate-900/15">
                <div>
                  <span className="text-slate-500 font-semibold block text-[11px]">Jumlah:</span>
                  <span className="font-mono font-extrabold text-slate-900">{formatNumber(numQty)}</span>
                </div>
                <div className="text-right">
                  <span className="text-slate-500 font-semibold block text-[11px]">Total Biaya:</span>
                  <span className="font-black text-violet-700 text-sm">{formatRupiah(totalPrice)}</span>
                </div>
              </div>
            </div>

            {isInstagramFollowers && (
              <div className="p-3.5 rounded-xl bg-rose-50 border-2 border-rose-600 text-rose-950 text-xs leading-relaxed space-y-1">
                <p className="font-extrabold text-rose-900 flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
                  <span>Wajib Setting Sebelum Order:</span>
                </p>
                <p className="font-semibold text-rose-900">
                  Pembelian followers Instagram wajib melakukan setting ini di pengaturan sebelum order.
                </p>
                <p className="font-bold text-rose-800">
                  Langkah: buka Setting &gt; Ikuti dan undang teman &gt; Laporkan untuk ditinjau (WAJIB DINONAKTIFKAN / FLAG).
                </p>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setConfirmModalOpen(false)}
                disabled={submitting}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={submitting}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                {submitting ? 'Mengirim ke Server...' : 'Ya, Bayar & Kirim Order'}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
