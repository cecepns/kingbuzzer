import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import Modal from '@/components/common/Modal';
import ConfirmModal from '@/components/common/ConfirmModal';
import Pagination from '@/components/common/Pagination';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import { useDebounce } from '@/hooks/useDebounce';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber } from '@/utils/formatters';
import { useAuth } from '@/context/AuthContext';
import {
  Search,
  Filter,
  Info,
  ShoppingCart,
  RotateCcw,
  Sparkles,
  Layers,
} from 'lucide-react';

export default function CatalogPage() {
  const [services, setServices] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const [selectedService, setSelectedService] = useState(null);
  const [orderConfirmItem, setOrderConfirmItem] = useState(null);

  const debouncedSearch = useDebounce(searchTerm, 350); // min 300ms debounce
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  // Fetch categories on mount
  useEffect(() => {
    request.get(API_ENDPOINTS.PUBLIC.CATEGORIES)
      .then((res) => {
        if (res.success && res.data) {
          setCategories(res.data);
        }
      })
      .catch((err) => console.error('Fetch categories error:', err));
  }, []);

  // Fetch services when search, category, page, or limit changes
  useEffect(() => {
    fetchServices();
  }, [debouncedSearch, selectedCategory, currentPage, limit]);

  const fetchServices = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.PUBLIC.SERVICES, {
        page: currentPage,
        limit,
        search: debouncedSearch,
        category: selectedCategory,
      });

      if (res.success) {
        setServices(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      console.error('Fetch services error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOrderClick = (item) => {
    setOrderConfirmItem(item);
  };

  const handleConfirmOrder = () => {
    if (!orderConfirmItem) return;
    const serviceId = orderConfirmItem.id;
    setOrderConfirmItem(null);
    if (isAuthenticated) {
      navigate(`/dashboard/order?service_id=${serviceId}`);
    } else {
      navigate(`/login?redirect=/dashboard/order?service_id=${serviceId}`);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-dot-grid text-slate-900">
      <Navbar />

      {/* Header Banner */}
      <div className="bg-white border-b-2 border-slate-900">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-300 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] mb-3">
            <Sparkles className="w-3.5 h-3.5 text-slate-900" />
            <span className="text-[11px] font-black text-slate-900 tracking-wider uppercase">
              Katalog Resmi &amp; Transparan
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-slate-900 tracking-tight">
            Katalog Layanan &amp; Daftar Harga
          </h1>
          <p className="text-sm sm:text-base text-slate-600 font-medium mt-2 max-w-xl leading-relaxed">
            Daftar lengkap layanan media sosial dengan harga terupdate langsung dalam Rupiah (IDR).
          </p>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8">
        {/* Filter & Search Bar */}
        <div className="neo-card-static p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Category Dropdown Filter */}
          <div className="w-full md:w-72 flex items-center gap-2">
            <Filter className="w-4 h-4 text-slate-700 shrink-0 hidden sm:block" />
            <select
              value={selectedCategory}
              onChange={(e) => {
                setSelectedCategory(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full bg-white border-2 border-slate-900 text-slate-900 font-semibold rounded-xl px-3.5 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none transition-all cursor-pointer"
            >
              <option value="">Semua Kategori Layanan</option>
              {categories.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Search Input with Debounce */}
          <div className="w-full md:w-80 relative">
            <Search className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              placeholder="Cari ID atau nama layanan..."
              className="w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-8 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400 transition-all"
            />
            {searchTerm && (
              <button
                type="button"
                onClick={() => setSearchTerm('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-500 hover:text-slate-900"
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Table Content */}
        <div className="neo-card-static overflow-hidden">
          {loading ? (
            <TableSkeleton rows={8} cols={6} />
          ) : services.length === 0 ? (
            <EmptyState
              icon={Layers}
              title="Layanan Tidak Ditemukan"
              description="Tidak ada layanan yang sesuai dengan pencarian atau kategori yang dipilih."
              action={
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategory('');
                    setSearchTerm('');
                  }}
                  className="neo-btn px-4 py-2 text-xs font-extrabold bg-violet-600 text-white rounded-xl hover:bg-violet-700"
                >
                  Reset Filter
                </button>
              }
            />
          ) : (
            <>
              {/* Desktop / Tablet Table */}
              <div className="overflow-x-auto hidden sm:block">
                <table className="w-full text-left text-sm text-slate-700">
                  <thead className="bg-amber-100 text-xs font-extrabold text-slate-900 uppercase tracking-wider border-b-2 border-slate-900">
                    <tr>
                      <th className="py-3.5 px-4 w-16">ID</th>
                      <th className="py-3.5 px-4">Layanan</th>
                      <th className="py-3.5 px-4 w-36">Harga / 1K</th>
                      <th className="py-3.5 px-4 w-32">Min / Max</th>
                      <th className="py-3.5 px-4 w-28 text-center">Garansi</th>
                      <th className="py-3.5 px-4 w-28 text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 text-xs sm:text-sm">
                    {services.map((item) => (
                      <tr key={item.id} className="hover:bg-amber-50/60 transition-colors">
                        <td className="py-3.5 px-4 font-mono font-bold text-slate-500">
                          #{item.provider_service_id || item.id}
                        </td>
                        <td className="py-3.5 px-4 max-w-md">
                          <span className="text-[10px] font-extrabold uppercase tracking-wider text-violet-800 bg-violet-100 border border-slate-900 px-2 py-0.5 rounded-md mr-2 inline-block">
                            {item.category}
                          </span>
                          <span className="font-bold text-slate-900 block mt-1 leading-snug">
                            {item.name}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span className="font-black text-violet-600 text-sm">
                            {formatRupiah(item.price_per_1000)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap text-xs text-slate-600 font-mono font-semibold">
                          {formatNumber(item.min_quantity)} / {formatNumber(item.max_quantity)}
                        </td>
                        <td className="py-3.5 px-4 text-center whitespace-nowrap">
                          {item.refill ? (
                            <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-800 bg-emerald-200 border border-slate-900 px-2.5 py-0.5 rounded-full">
                              <RotateCcw className="w-3 h-3" /> Refill
                            </span>
                          ) : (
                            <span className="text-slate-500 text-xs font-medium">No Refill</span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right whitespace-nowrap">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              onClick={() => setSelectedService(item)}
                              className="p-1.5 text-slate-700 hover:text-slate-900 rounded-lg border-2 border-slate-900 bg-white hover:bg-amber-100 transition-colors cursor-pointer"
                              title="Detail Info"
                            >
                              <Info className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleOrderClick(item)}
                              className="neo-btn px-3 py-1.5 text-xs font-extrabold rounded-lg bg-violet-600 hover:bg-violet-700 text-white flex items-center gap-1 cursor-pointer"
                            >
                              <ShoppingCart className="w-3.5 h-3.5" />
                              <span>Order</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card List View */}
              <div className="sm:hidden divide-y-2 divide-slate-900/10">
                {services.map((item) => (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-extrabold text-violet-800 bg-violet-100 border border-slate-900 px-2 py-0.5 rounded-md">
                        {item.category}
                      </span>
                      <span className="font-mono text-xs font-bold text-slate-500">
                        #{item.provider_service_id || item.id}
                      </span>
                    </div>

                    <h4 className="text-sm font-extrabold text-slate-900 leading-snug">
                      {item.name}
                    </h4>

                    <div className="grid grid-cols-2 gap-2 text-xs py-2.5 px-3 rounded-xl bg-amber-50 border-2 border-slate-900">
                      <div>
                        <span className="text-slate-600 block text-[10px] font-semibold">Harga / 1.000:</span>
                        <span className="font-black text-violet-600 text-sm">
                          {formatRupiah(item.price_per_1000)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-600 block text-[10px] font-semibold">Min / Max:</span>
                        <span className="font-mono font-bold text-slate-900">
                          {formatNumber(item.min_quantity)} - {formatNumber(item.max_quantity)}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-1">
                      <div>
                        {item.refill ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-extrabold text-emerald-800 bg-emerald-200 border border-slate-900 px-2.5 py-0.5 rounded-full">
                            <RotateCcw className="w-3 h-3" /> Garansi Refill
                          </span>
                        ) : (
                          <span className="text-slate-500 text-xs font-medium">No Refill</span>
                        )}
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setSelectedService(item)}
                          className="p-2 text-slate-800 rounded-lg border-2 border-slate-900 bg-white"
                        >
                          <Info className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleOrderClick(item)}
                          className="neo-btn px-3.5 py-1.5 text-xs font-extrabold bg-violet-600 text-white rounded-lg"
                        >
                          Order Sekarang
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Pagination Controls */}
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
      </main>

      {/* Modal Detail Layanan */}
      {selectedService && (
        <Modal
          isOpen={!!selectedService}
          onClose={() => setSelectedService(null)}
          title="Detail Informasi Layanan"
          size="md"
        >
          <div className="space-y-5">
            <div>
              <span className="text-[10px] font-extrabold text-violet-800 bg-violet-100 border border-slate-900 px-2.5 py-1 rounded-md uppercase tracking-wider">
                {selectedService.category}
              </span>
              <h3 className="text-base font-extrabold text-slate-900 mt-2.5 leading-relaxed">
                {selectedService.name}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs">
              <div>
                <span className="text-slate-500 block text-[11px] mb-0.5">ID Layanan</span>
                <span className="font-bold text-slate-900 font-mono">
                  #{selectedService.provider_service_id || selectedService.id}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px] mb-0.5">Harga per 1.000</span>
                <span className="font-black text-violet-600 text-sm">
                  {formatRupiah(selectedService.price_per_1000)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px] mb-0.5">Minimal Order</span>
                <span className="font-semibold text-slate-800 font-mono">
                  {formatNumber(selectedService.min_quantity)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px] mb-0.5">Maksimal Order</span>
                <span className="font-semibold text-slate-800 font-mono">
                  {formatNumber(selectedService.max_quantity)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px] mb-0.5">Garansi Refill</span>
                <span className={`font-bold ${selectedService.refill ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {selectedService.refill ? 'Ya (Didukung)' : 'Tidak Tersedia'}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block text-[11px] mb-0.5">Fitur Cancel</span>
                <span className={`font-bold ${selectedService.cancel ? 'text-emerald-700' : 'text-slate-500'}`}>
                  {selectedService.cancel ? 'Didukung' : 'Tidak Didukung'}
                </span>
              </div>
            </div>

            {selectedService.description && (
              <div>
                <h5 className="text-xs font-bold text-slate-700 mb-1.5">Deskripsi &amp; Catatan Layanan</h5>
                <div className="p-3.5 rounded-xl bg-slate-50 border-2 border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-line">
                  {selectedService.description}
                </div>
              </div>
            )}

            <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white hover:bg-slate-100 rounded-xl"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={() => {
                  const targetItem = selectedService;
                  setSelectedService(null);
                  handleOrderClick(targetItem);
                }}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl flex items-center gap-1.5"
              >
                <ShoppingCart className="w-3.5 h-3.5" />
                <span>Pesan Layanan Ini</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Konfirmasi Sebelum Order */}
      <ConfirmModal
        isOpen={!!orderConfirmItem}
        onClose={() => setOrderConfirmItem(null)}
        onConfirm={handleConfirmOrder}
        title="Konfirmasi Pesan Layanan"
        message={
          orderConfirmItem
            ? `Anda akan memesan layanan "${orderConfirmItem.name}" dengan harga ${formatRupiah(orderConfirmItem.price_per_1000)} / 1.000. ${isAuthenticated ? 'Lanjutkan ke formulir pemesanan?' : 'Silakan masuk ke akun terlebih dahulu untuk melanjutkan.'}`
            : ''
        }
        confirmText={isAuthenticated ? 'Ya, Lanjut Order' : 'Masuk & Order'}
        isDanger={false}
      />

      <Footer />
    </div>
  );
}
