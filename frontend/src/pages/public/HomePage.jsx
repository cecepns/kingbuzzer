import React, { useState, useEffect, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Navbar from '@/components/common/Navbar';
import Footer from '@/components/common/Footer';
import FloatingWhatsApp from '@/components/common/FloatingWhatsApp';
import Modal from '@/components/common/Modal';
import ServiceShowcaseCard from '@/components/public/ServiceShowcaseCard';
import { getPlatformTheme } from '@/utils/platformTheme';
import { useAuth } from '@/context/AuthContext';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatNumber, formatRupiah } from '@/utils/formatters';
import {
  Zap,
  ShieldCheck,
  CheckCircle2,
  ArrowRight,
  ChevronDown,
  Star,
  Layers,
  Users,
  Package,
  Activity,
  Flame,
  LayoutGrid,
  Globe,
} from 'lucide-react';

const FALLBACK_SERVICES = [
  {
    id: 1,
    category: 'Instagram Followers',
    name: 'Instagram Followers Indonesia [Real Aktif - Garansi 30 Hari]',
    price_per_1000: 25000,
    refill: true,
  },
  {
    id: 2,
    category: 'Instagram Likes',
    name: 'Instagram Likes Real HQ [Proses Kilat 1-5 Menit]',
    price_per_1000: 3600,
    refill: false,
  },
  {
    id: 3,
    category: 'TikTok Views',
    name: 'TikTok Video Views [FYP Booster - Sangat Cepat]',
    price_per_1000: 400,
    refill: false,
  },
  {
    id: 4,
    category: 'TikTok Followers',
    name: 'TikTok Followers Aktif [High Quality - Garansi 30 Hari]',
    price_per_1000: 42000,
    refill: true,
  },
  {
    id: 5,
    category: 'YouTube Subscribers',
    name: 'YouTube Subscribers [Non Drop - Aman Monetisasi]',
    price_per_1000: 170000,
    refill: true,
  },
  {
    id: 6,
    category: 'YouTube Views',
    name: 'YouTube Video Views [High Retention - Jam Tayang]',
    price_per_1000: 36000,
    refill: true,
  },
];

export default function HomePage() {
  const [stats, setStats] = useState({
    total_users: 3200,
    total_orders: 54100,
    total_services: 120,
    uptime_percent: 99.9,
  });
  const [services, setServices] = useState([]);
  const [loadingServices, setLoadingServices] = useState(true);
  const [activeTab, setActiveTab] = useState('all');
  const [faqOpen, setFaqOpen] = useState(0);
  const [selectedService, setSelectedService] = useState(null);

  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    request.get(API_ENDPOINTS.PUBLIC.STATS)
      .then((res) => {
        if (res.success && res.data) setStats(res.data);
      })
      .catch(() => {});

    request.get(API_ENDPOINTS.PUBLIC.SERVICES, { page: 1, limit: 24, home: 1 })
      .then((res) => {
        if (res.success && Array.isArray(res.data)) {
          setServices(res.data);
        } else {
          setServices(FALLBACK_SERVICES);
        }
      })
      .catch(() => {
        setServices(FALLBACK_SERVICES);
      })
      .finally(() => setLoadingServices(false));
  }, []);

  const displayServices = services;

  const filterTabs = useMemo(() => {
    const counts = {
      all: displayServices.length,
      popular: displayServices.filter((s) => s.refill).length,
      instagram: displayServices.filter((s) => getPlatformTheme(s.category, s.name).key === 'instagram').length,
      tiktok: displayServices.filter((s) => getPlatformTheme(s.category, s.name).key === 'tiktok').length,
      youtube: displayServices.filter((s) => getPlatformTheme(s.category, s.name).key === 'youtube').length,
      other: displayServices.filter((s) => ['twitter', 'telegram', 'other'].includes(getPlatformTheme(s.category, s.name).key)).length,
    };

    return [
      { id: 'all', label: 'All', count: counts.all, icon: LayoutGrid },
      { id: 'popular', label: 'Populer', count: counts.popular, icon: Flame },
      { id: 'instagram', label: 'Instagram', count: counts.instagram, imageSrc: '/assets/socmed/instagram.svg' },
      { id: 'tiktok', label: 'TikTok', count: counts.tiktok, imageSrc: '/assets/socmed/tiktok.svg' },
      { id: 'youtube', label: 'YouTube', count: counts.youtube, imageSrc: '/assets/socmed/youtube.svg' },
      ...(counts.other > 0 ? [{ id: 'other', label: 'Lainnya', count: counts.other, icon: Globe }] : []),
    ];
  }, [displayServices]);

  const filteredServices = useMemo(() => {
    if (activeTab === 'all') return displayServices;
    if (activeTab === 'popular') return displayServices.filter((s) => s.refill);
    if (activeTab === 'other') {
      return displayServices.filter((s) => ['twitter', 'telegram', 'other'].includes(getPlatformTheme(s.category, s.name).key));
    }
    return displayServices.filter((s) => getPlatformTheme(s.category, s.name).key === activeTab);
  }, [displayServices, activeTab]);

  const handleSelectService = (service) => {
    setSelectedService(service);
  };

  const handleConfirmOrderService = () => {
    if (!selectedService) return;
    const sId = selectedService.id;
    setSelectedService(null);
    if (isAuthenticated) {
      navigate(`/dashboard/order?service_id=${sId}`);
    } else {
      navigate(`/login?redirect=/dashboard/order?service_id=${sId}`);
    }
  };

  const faqs = [
    {
      q: 'Bagaimana cara memesan followers atau likes?',
      a: 'Sangat mudah: 1) Daftar akun gratis, 2) Deposit saldo mulai Rp 10.000, 3) Pilih layanan dan masukkan link target, 4) Pesanan diproses otomatis dalam hitungan detik.',
    },
    {
      q: 'Apakah membutuhkan password akun media sosial saya?',
      a: 'Tidak sama sekali. Kami hanya memerlukan username atau link postingan Anda. Pastikan akun tidak di-private saat order berlangsung.',
    },
    {
      q: 'Apakah ada garansi jika followers berkurang?',
      a: 'Ya, layanan bertanda "Garansi Refill" mendapat isi ulang gratis selama 30-60 hari jika terjadi penurunan.',
    },
    {
      q: 'Berapa lama proses pengerjaan pesanan?',
      a: 'Mayoritas layanan berstatus instan (0-10 menit). Kecepatan bervariasi tergantung jenis layanan dan antrian server.',
    },
    {
      q: 'Metode pembayaran apa saja yang tersedia?',
      a: 'Kami menerima QRIS All Payment, Transfer Bank (BCA, Mandiri, BRI, BNI), serta dompet digital DANA, OVO, dan GoPay.',
    },
  ];

  const steps = [
    { num: '01', title: 'Daftar Akun', desc: 'Buat akun gratis hanya dalam 30 detik.', bg: 'bg-amber-300' },
    { num: '02', title: 'Isi Saldo', desc: 'Top up mulai Rp 10.000 via QRIS atau transfer.', bg: 'bg-violet-300' },
    { num: '03', title: 'Buat Pesanan', desc: 'Pilih layanan, masukkan link, tentukan jumlah.', bg: 'bg-cyan-300' },
    { num: '04', title: 'Selesai!', desc: 'Sistem otomatis mengirim pesanan ke akun Anda.', bg: 'bg-emerald-300' },
  ];

  return (
    <div className="min-h-screen flex flex-col bg-dot-grid text-slate-900">
      <Navbar />

      {/* ═══════════════ HERO SECTION ═══════════════ */}
      <section className="pt-10 pb-12 sm:pt-14 sm:pb-16">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="animate-fade-in-up inline-flex items-center gap-2.5 px-4 py-1.5 rounded-full bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] mb-6">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 border border-slate-900" />
            <span className="text-xs font-extrabold text-slate-900 tracking-wide uppercase">
              SMM Panel Terpercaya #1 di Indonesia
            </span>
          </div>

          <h1
            className="animate-fade-in-up text-3xl sm:text-5xl lg:text-6xl font-black text-slate-900 leading-[1.12] max-w-4xl mx-auto"
            style={{ animationDelay: '80ms' }}
          >
            Tingkatkan Popularitas{' '}
            <span className="inline-block bg-amber-300 text-slate-900 px-3.5 py-1 rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] -rotate-1 mt-1 sm:mt-0">
              Media Sosial Anda
            </span>
          </h1>

          <p
            className="animate-fade-in-up mt-5 text-sm sm:text-lg text-slate-600 max-w-2xl mx-auto leading-relaxed font-medium"
            style={{ animationDelay: '160ms' }}
          >
            Beli followers, likes, dan views untuk Instagram, TikTok &amp; YouTube dengan proses otomatis 24 jam, instan, dan harga termurah.
          </p>

          <div
            className="animate-fade-in-up mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5"
            style={{ animationDelay: '240ms' }}
          >
            <Link
              to="/register"
              className="neo-btn w-full sm:w-auto px-7 py-3.5 rounded-xl font-extrabold text-sm sm:text-base bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center gap-2"
            >
              Mulai Sekarang Gratis
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/catalog"
              className="neo-btn w-full sm:w-auto px-7 py-3.5 rounded-xl font-extrabold text-sm sm:text-base bg-white hover:bg-amber-100 text-slate-900 flex items-center justify-center gap-2"
            >
              Lihat Katalog Lengkap
            </Link>
          </div>

          <div
            className="animate-fade-in-up mt-7 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3 text-xs font-bold text-slate-800"
            style={{ animationDelay: '320ms' }}
          >
            {['Tanpa Password', 'Mulai Rp 400 / 1K', 'Garansi Refill'].map((badge) => (
              <span
                key={badge}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]"
              >
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
                {badge}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ SHOWCASE LAYANAN ALA ALPINE / BOTAK STORE ═══════════════ */}
      <section className="py-6 sm:py-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header with yellow icon box */}
          <div className="flex items-start sm:items-center gap-3.5 mb-6">
            <div className="w-11 h-11 rounded-xl bg-amber-300 border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex items-center justify-center text-slate-900 shrink-0">
              <Zap className="w-5 h-5 stroke-[2.5]" />
            </div>
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-tight">
                Pilih platform atau layanan
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 font-medium mt-0.5">
                Pilih layanan dan nominal terbaik yang ingin kamu pesan.
              </p>
            </div>
          </div>

          {/* Filter Capsule Bar + Total Count */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-7">
            <div className="inline-flex flex-wrap items-center gap-1.5 p-1.5 rounded-2xl sm:rounded-full bg-white border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a]">
              {filterTabs.map((tab) => {
                const active = activeTab === tab.id;
                const TabIcon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-extrabold transition-all cursor-pointer ${
                      active
                        ? 'bg-violet-600 text-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                        : 'text-slate-700 hover:bg-amber-100/80 border-2 border-transparent'
                    }`}
                  >
                    {tab.imageSrc ? (
                      <span className="w-4 h-4 rounded-full bg-white flex items-center justify-center p-0.5 border border-slate-900/20 shrink-0">
                        <img src={tab.imageSrc} alt="" className="w-full h-full object-contain" />
                      </span>
                    ) : (
                      TabIcon && <TabIcon className="w-3.5 h-3.5" />
                    )}
                    <span>{tab.label}</span>
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-black leading-none ${
                        active
                          ? 'bg-white text-violet-700'
                          : 'bg-slate-100 text-slate-700 border border-slate-300'
                      }`}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>

            <span className="text-xs sm:text-sm font-bold text-slate-600 shrink-0">
              {filteredServices.length} pilihan
            </span>
          </div>

          {/* Cards Grid */}
          {loadingServices ? (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 sm:gap-5">
              {Array.from({ length: 6 }).map((_, idx) => (
                <div key={idx} className="neo-card-static p-3 animate-pulse">
                  <div className="aspect-[4/3] rounded-xl bg-slate-200 border-2 border-slate-900" />
                  <div className="h-4 bg-slate-200 rounded mt-3 w-4/5" />
                  <div className="h-3 bg-slate-100 rounded mt-2 w-1/2" />
                  <div className="h-4 bg-violet-100 rounded mt-4 w-2/3" />
                </div>
              ))}
            </div>
          ) : filteredServices.length === 0 ? (
            <div className="neo-card-static p-8 text-center">
              <p className="text-sm font-extrabold text-slate-900">
                Belum ada layanan yang ditampilkan di pilihan ini.
              </p>
              <p className="text-xs text-slate-600 mt-1">
                Silakan cek katalog lengkap untuk melihat seluruh layanan aktif.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-4 sm:gap-5">
              {filteredServices.slice(0, 12).map((service) => (
                <ServiceShowcaseCard
                  key={service.id}
                  service={service}
                  onSelect={handleSelectService}
                />
              ))}
            </div>
          )}

          <div className="text-center mt-9">
            <Link
              to="/catalog"
              className="neo-btn inline-flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-extrabold text-slate-900 bg-amber-300 hover:bg-amber-400"
            >
              Jelajahi Semua Layanan &amp; Harga
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>

      {/* ═══════════════ STATS STRIP ═══════════════ */}
      <section className="py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-5">
            {[
              { value: `${formatNumber(stats.total_orders)}+`, label: 'Pesanan Sukses', icon: Package, bg: 'bg-amber-300' },
              { value: `${formatNumber(stats.total_users)}+`, label: 'Pelanggan Aktif', icon: Users, bg: 'bg-violet-300' },
              { value: `${formatNumber(stats.total_services)}+`, label: 'Layanan Tersedia', icon: Layers, bg: 'bg-cyan-300' },
              { value: `${stats.uptime_percent}%`, label: 'Server Uptime', icon: Activity, bg: 'bg-emerald-300' },
            ].map((stat) => (
              <div key={stat.label} className="neo-card-static p-5 text-center">
                <div className={`w-11 h-11 rounded-xl ${stat.bg} border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] text-slate-900 flex items-center justify-center mx-auto mb-3`}>
                  <stat.icon className="w-5 h-5" />
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900">
                  {stat.value}
                </div>
                <div className="text-xs sm:text-sm text-slate-600 mt-1 font-semibold">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ HOW IT WORKS ═══════════════ */}
      <section className="py-14">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="inline-block px-3 py-1 rounded-full bg-violet-100 border-2 border-slate-900 text-xs font-extrabold text-violet-800 uppercase tracking-wider mb-3">
              Cara Pemesanan
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              4 Langkah Mudah Mulai Order
            </h2>
            <p className="text-sm text-slate-600 font-medium mt-2">
              Proses cepat, otomatis 24 jam, dan tanpa ribet.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {steps.map((s) => (
              <div key={s.num} className="neo-card p-6">
                <div className={`w-11 h-11 rounded-xl ${s.bg} border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] text-slate-900 font-black text-sm flex items-center justify-center mb-4`}>
                  {s.num}
                </div>
                <h4 className="text-base font-extrabold text-slate-900">{s.title}</h4>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ WHY CHOOSE US ═══════════════ */}
      <section className="py-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-xl mx-auto mb-10">
            <span className="inline-block px-3 py-1 rounded-full bg-amber-200 border-2 border-slate-900 text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-3">
              Mengapa Kami
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Keunggulan KingBuzzer
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
            {[
              { icon: Zap, title: 'Proses Kilat', desc: 'Pesanan diproses otomatis dalam hitungan detik oleh server API 24/7.', bg: 'bg-violet-600 text-white' },
              { icon: ShieldCheck, title: 'Garansi Refill', desc: 'Layanan bergaransi pengisian ulang gratis jika terjadi penurunan.', bg: 'bg-cyan-400 text-slate-900' },
              { icon: Star, title: 'Harga Terbaik', desc: 'Harga grosir termurah langsung dari provider dengan markup transparan.', bg: 'bg-amber-300 text-slate-900' },
            ].map((item) => (
              <div key={item.title} className="neo-card text-center p-7">
                <div className={`w-12 h-12 rounded-xl ${item.bg} border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex items-center justify-center mx-auto mb-4`}>
                  <item.icon className="w-6 h-6" />
                </div>
                <h4 className="text-base font-extrabold text-slate-900">{item.title}</h4>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ═══════════════ FAQ ═══════════════ */}
      <section className="py-14">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <span className="inline-block px-3 py-1 rounded-full bg-white border-2 border-slate-900 text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-3 shadow-[2px_2px_0px_0px_#0f172a]">
              FAQ
            </span>
            <h2 className="text-2xl sm:text-3xl font-black text-slate-900">
              Pertanyaan yang Sering Diajukan
            </h2>
          </div>

          <div className="space-y-3.5">
            {faqs.map((faq, index) => {
              const isOpen = faqOpen === index;
              return (
                <div
                  key={index}
                  className={`rounded-2xl border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] overflow-hidden transition-colors ${
                    isOpen ? 'bg-amber-50' : 'bg-white'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setFaqOpen(isOpen ? null : index)}
                    className="w-full px-5 py-4 text-left flex items-center justify-between gap-4 text-sm sm:text-base font-extrabold text-slate-900 cursor-pointer"
                  >
                    <span>{faq.q}</span>
                    <span
                      className={`w-7 h-7 rounded-lg border-2 border-slate-900 flex items-center justify-center shrink-0 transition-transform duration-200 ${
                        isOpen ? 'bg-violet-600 text-white rotate-180' : 'bg-white text-slate-900'
                      }`}
                    >
                      <ChevronDown className="w-4 h-4" />
                    </span>
                  </button>
                  {isOpen && (
                    <div className="px-5 pb-4 pt-3 text-sm text-slate-700 leading-relaxed border-t-2 border-slate-900/15 bg-white">
                      {faq.a}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* ═══════════════ CTA BOTTOM ═══════════════ */}
      <section className="py-14 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="rounded-3xl bg-amber-300 border-2 border-slate-900 shadow-[8px_8px_0px_0px_#0f172a] p-8 sm:p-12 text-center">
            <h2 className="text-2xl sm:text-4xl font-black text-slate-900">
              Siap Melejitkan Akun Anda?
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-800 font-medium max-w-lg mx-auto leading-relaxed">
              Daftar sekarang dan nikmati kemudahan menambah followers, likes, dan views secara otomatis 24 jam.
            </p>
            <div className="mt-8 flex flex-col sm:flex-row items-center justify-center gap-3.5">
              <Link
                to="/register"
                className="neo-btn w-full sm:w-auto px-7 py-3.5 rounded-xl font-extrabold text-sm sm:text-base bg-violet-600 hover:bg-violet-700 text-white flex items-center justify-center gap-2"
              >
                Daftar Akun Gratis
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to="/track-order"
                className="neo-btn w-full sm:w-auto px-7 py-3.5 rounded-xl font-extrabold text-sm sm:text-base bg-white hover:bg-slate-50 text-slate-900 flex items-center justify-center gap-2"
              >
                Lacak Status Order
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Modal Konfirmasi & Detail Order dari Beranda */}
      {selectedService && (
        <Modal
          isOpen={!!selectedService}
          onClose={() => setSelectedService(null)}
          title="Konfirmasi Pemesanan Layanan"
          size="md"
        >
          <div className="space-y-4 text-xs sm:text-sm">
            <div>
              <span className="text-[10px] font-extrabold text-violet-800 bg-violet-100 border border-slate-900 px-2.5 py-1 rounded-md uppercase tracking-wider">
                {selectedService.category}
              </span>
              <h3 className="text-base font-black text-slate-900 mt-2.5 leading-snug">
                {selectedService.name}
              </h3>
            </div>

            <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-amber-50 border-2 border-slate-900 text-xs">
              <div>
                <span className="text-slate-500 font-semibold block">Harga per 1.000</span>
                <span className="font-black text-violet-700 text-sm">
                  {formatRupiah(selectedService.price_per_1000)}
                </span>
              </div>
              <div>
                <span className="text-slate-500 font-semibold block">Garansi Refill</span>
                <span className="font-extrabold text-slate-900">
                  {selectedService.refill ? 'Tersedia (Refill)' : 'Non-Refill'}
                </span>
              </div>
              {selectedService.min_quantity && (
                <div>
                  <span className="text-slate-500 font-semibold block">Min / Max Order</span>
                  <span className="font-mono font-bold text-slate-800">
                    {formatNumber(selectedService.min_quantity)} - {formatNumber(selectedService.max_quantity)}
                  </span>
                </div>
              )}
            </div>

            <p className="text-xs text-slate-600 font-medium leading-relaxed">
              {isAuthenticated
                ? 'Lanjutkan ke halaman pemesanan untuk mengisi link target dan jumlah order?'
                : 'Untuk memesan layanan ini, Anda perlu masuk ke akun terlebih dahulu. Lanjutkan ke halaman login?'}
            </p>

            <div className="flex justify-end gap-2.5 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedService(null)}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmOrderService}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <span>{isAuthenticated ? 'Lanjut Pesan Sekarang' : 'Masuk & Pesan'}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </Modal>
      )}

      <Footer />
      <FloatingWhatsApp message="Halo Admin KingBuzzer, saya ingin bertanya tentang layanan SMM." />
    </div>
  );
}
