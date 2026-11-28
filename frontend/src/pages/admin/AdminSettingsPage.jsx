import React, { useState, useEffect } from 'react';
import ConfirmModal from '@/components/common/ConfirmModal';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import toast from 'react-hot-toast';
import {
  Key,
  Globe,
  DollarSign,
  Percent,
  CheckCircle2,
  AlertCircle,
  Plus,
  Trash2,
  Zap,
} from 'lucide-react';

export default function AdminSettingsPage() {
  const [form, setForm] = useState({
    jap_api_url: 'https://justanotherpanel.com/api/v2',
    jap_api_key: '',
    usd_to_idr_rate: '16000',
    global_markup_percent: '25',
    site_name: 'KingBuzzer',
    site_tagline: 'Pusat Layanan Social Media Panel Termurah & Tercepat #1 di Indonesia',
    site_announcement: '',
    contact_whatsapp: '082214094779',
    contact_telegram: '@kingbuzzersupport',
    contact_email: 'support@kingbuzzer.id',
    min_deposit: '10000',
    bank_accounts: [],
  });
  const [hasJapKey, setHasJapKey] = useState(false);
  const [maskedJapKey, setMaskedJapKey] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testingJap, setTestingJap] = useState(false);
  const [testResult, setTestResult] = useState(null);
  const [confirmSaveOpen, setConfirmSaveOpen] = useState(false);
  const [deleteBankIndex, setDeleteBankIndex] = useState(null);

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.ADMIN.SETTINGS.GET);
      if (res.success && res.data) {
        setHasJapKey(Boolean(res.data.has_jap_api_key));
        setMaskedJapKey(res.data.jap_api_key_masked || '');
        setForm({
          jap_api_url: res.data.jap_api_url || 'https://justanotherpanel.com/api/v2',
          jap_api_key: '',
          usd_to_idr_rate: res.data.usd_to_idr_rate || '16000',
          global_markup_percent: res.data.global_markup_percent || '25',
          site_name: res.data.site_name || 'KingBuzzer',
          site_tagline: res.data.site_tagline || '',
          site_announcement: res.data.site_announcement || '',
          contact_whatsapp: res.data.contact_whatsapp || '082214094779',
          contact_telegram: res.data.contact_telegram || '',
          contact_email: res.data.contact_email || '',
          min_deposit: res.data.min_deposit || '10000',
          bank_accounts: res.data.bank_accounts || [],
        });
      }
    } catch (err) {
      console.error('Fetch settings error:', err);
      toast.error('Gagal memuat pengaturan');
    } finally {
      setLoading(false);
    }
  };

  const handleOpenConfirmSave = (e) => {
    e.preventDefault();
    setConfirmSaveOpen(true);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await request.put(API_ENDPOINTS.ADMIN.SETTINGS.UPDATE, form);
      if (res.success) {
        toast.success(res.message || 'Pengaturan website berhasil disimpan!');
        setConfirmSaveOpen(false);
        fetchSettings();
      } else {
        toast.error(res.message || 'Gagal menyimpan pengaturan');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setSaving(false);
    }
  };

  const handleTestJap = async () => {
    setTestingJap(true);
    setTestResult(null);
    try {
      const res = await request.post(API_ENDPOINTS.ADMIN.SETTINGS.TEST_JAP, {
        api_url: form.jap_api_url,
        api_key: form.jap_api_key,
      });

      if (res.success) {
        setTestResult({
          success: true,
          message: res.message,
          balance: res.balance,
          currency: res.currency,
        });
        toast.success(`Koneksi Sukses! Saldo JAP: $ ${res.balance} USD`);
      } else {
        setTestResult({
          success: false,
          message: res.message || 'Gagal menghubungkan ke provider JAP',
        });
        toast.error(res.message || 'Gagal menghubungkan ke JAP');
      }
    } catch (err) {
      setTestResult({
        success: false,
        message: err.message || 'Gagal terhubung ke API JAP.',
      });
      toast.error(err.message || 'Gagal terhubung ke API JAP.');
    } finally {
      setTestingJap(false);
    }
  };

  const addBankAccount = () => {
    setForm({
      ...form,
      bank_accounts: [
        ...form.bank_accounts,
        { bank: 'BCA', account_number: '', account_name: '', type: 'Bank Transfer' },
      ],
    });
  };

  const updateBankAccount = (index, field, value) => {
    const updated = [...form.bank_accounts];
    updated[index][field] = value;
    setForm({ ...form, bank_accounts: updated });
  };

  const confirmRemoveBankAccount = () => {
    if (deleteBankIndex === null) return;
    const updated = form.bank_accounts.filter((_, i) => i !== deleteBankIndex);
    setForm({ ...form, bank_accounts: updated });
    setDeleteBankIndex(null);
    toast.success('Rekening dihapus dari daftar. Klik Simpan Semua Pengaturan untuk menerapkan.');
  };

  const inputClass =
    'w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl px-4 py-2.5 text-xs sm:text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400';

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto neo-card-static p-8 animate-pulse space-y-4">
        <div className="h-6 bg-slate-200 rounded w-1/3" />
        <div className="h-10 bg-slate-100 rounded" />
        <div className="h-10 bg-slate-100 rounded" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-fade-in-up">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Pengaturan Panel &amp; Provider JAP
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
          Konfigurasi koneksi API Just Another Panel (JAP), kurs mata uang USD/IDR, serta margin keuntungan.
        </p>
      </div>

      <form onSubmit={handleOpenConfirmSave} className="space-y-8">
        {/* 1. JAP API Configuration Card */}
        <div className="neo-card-static p-6 sm:p-8 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b-2 border-slate-900">
            <div className="flex items-center gap-2.5">
              <div className="p-2 rounded-xl bg-amber-300 border-2 border-slate-900 text-slate-900">
                <Key className="w-4 h-4" />
              </div>
              <h3 className="text-base font-black text-slate-900">Konfigurasi API Just Another Panel (JAP)</h3>
            </div>
            <a
              href="https://justanotherpanel.com/api"
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs font-extrabold text-violet-700 hover:underline inline-flex items-center gap-1"
            >
              <span>Dokumentasi JAP</span>
              <Globe className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1">
                JAP API URL Endpoint:
              </label>
              <input
                type="text"
                value={form.jap_api_url}
                onChange={(e) => setForm({ ...form, jap_api_url: e.target.value })}
                className={`${inputClass} font-mono`}
                required
              />
              <span className="text-[11px] text-slate-500 font-medium mt-1 block">Default: https://justanotherpanel.com/api/v2</span>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                  JAP API Key:
                </label>
                {hasJapKey && (
                  <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-100 border border-slate-900 px-2 py-0.5 rounded-md font-mono">
                    Tersimpan: {maskedJapKey}
                  </span>
                )}
              </div>
              <input
                type="password"
                value={form.jap_api_key}
                onChange={(e) => setForm({ ...form, jap_api_key: e.target.value })}
                placeholder={
                  hasJapKey
                    ? 'Biarkan kosong jika tidak ingin mengganti API Key yang tersimpan'
                    : 'Masukkan API Key dari akun Just Another Panel Anda'
                }
                className={`${inputClass} font-mono`}
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={handleTestJap}
                disabled={testingJap}
                className="neo-btn px-4 py-2 rounded-xl bg-amber-300 hover:bg-amber-400 text-slate-900 text-xs font-extrabold flex items-center gap-2 cursor-pointer"
              >
                <Zap className={`w-3.5 h-3.5 ${testingJap ? 'animate-pulse' : ''}`} />
                <span>{testingJap ? 'Menguji Koneksi...' : 'Uji Koneksi & Cek Saldo Provider'}</span>
              </button>

              {testResult && (
                <div
                  className={`text-xs font-extrabold px-3 py-1.5 rounded-xl border-2 border-slate-900 flex items-center gap-1.5 ${
                    testResult.success
                      ? 'bg-emerald-200 text-emerald-950'
                      : 'bg-rose-200 text-rose-950'
                  }`}
                >
                  {testResult.success ? <CheckCircle2 className="w-4 h-4" /> : <AlertCircle className="w-4 h-4" />}
                  <span>
                    {testResult.success
                      ? `Koneksi Berhasil! Saldo: $ ${testResult.balance} ${testResult.currency}`
                      : testResult.message}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* 2. Kurs & Markup Calculation Card */}
        <div className="neo-card-static p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-900">
            <div className="p-2 rounded-xl bg-emerald-300 border-2 border-slate-900 text-slate-900">
              <DollarSign className="w-4 h-4" />
            </div>
            <h3 className="text-base font-black text-slate-900">Kurs Mata Uang &amp; Margin Keuntungan</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1">
                Kurs 1 USD ke Rupiah (IDR):
              </label>
              <div className="relative">
                <span className="text-slate-600 font-black absolute left-3.5 top-1/2 -translate-y-1/2 text-xs">
                  Rp
                </span>
                <input
                  type="number"
                  value={form.usd_to_idr_rate}
                  onChange={(e) => setForm({ ...form, usd_to_idr_rate: e.target.value })}
                  placeholder="16000"
                  className={`${inputClass} pl-10 font-bold`}
                  required
                />
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Digunakan untuk konversi otomatis rate USD dari JAP ke Rupiah pelanggan.
              </span>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1">
                Global Markup Keuntungan (%):
              </label>
              <div className="relative">
                <input
                  type="number"
                  step="0.5"
                  value={form.global_markup_percent}
                  onChange={(e) => setForm({ ...form, global_markup_percent: e.target.value })}
                  placeholder="25"
                  className={`${inputClass} pr-10 font-bold`}
                  required
                />
                <Percent className="w-4 h-4 text-slate-600 absolute right-3.5 top-1/2 -translate-y-1/2" />
              </div>
              <span className="text-[11px] text-slate-500 mt-1 block">
                Persentase profit default jika layanan tidak diatur secara custom.
              </span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50 border-2 border-slate-900 text-xs text-slate-700 space-y-1.5">
            <span className="font-extrabold text-slate-900">Rumus Penentuan Harga Jual ke Pelanggan:</span>
            <p className="font-mono font-bold text-violet-700 text-[11px]">
              Harga IDR = (Rate JAP USD × Kurs USD) × (1 + Margin% / 100)
            </p>
            <p className="text-[11px] text-slate-600">
              Contoh: JAP $1.00 USD × Rp 16.000 × (+25% Profit) = <strong>Rp 20.000 per 1.000</strong> ke customer.
            </p>
          </div>
        </div>

        {/* 3. Website Info & Rekening Pembayaran */}
        <div className="neo-card-static p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2.5 pb-3 border-b-2 border-slate-900">
            <div className="p-2 rounded-xl bg-cyan-300 border-2 border-slate-900 text-slate-900">
              <Globe className="w-4 h-4" />
            </div>
            <h3 className="text-base font-black text-slate-900">Informasi Website &amp; Rekening Deposit</h3>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1">
                Nama Website:
              </label>
              <input
                type="text"
                value={form.site_name}
                onChange={(e) => setForm({ ...form, site_name: e.target.value })}
                className={inputClass}
              />
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1">
                WhatsApp Admin / Customer Service:
              </label>
              <input
                type="text"
                value={form.contact_whatsapp}
                onChange={(e) => setForm({ ...form, contact_whatsapp: e.target.value })}
                placeholder="082214094779"
                className={inputClass}
              />
              <span className="text-[11px] text-slate-500 font-medium mt-1 block">
                Tujuan tombol floating WhatsApp di Landing Page &amp; Dashboard Customer (Default: 082214094779).
              </span>
            </div>
          </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1">
                Minimal Deposit (IDR):
              </label>
              <input
                type="number"
                value={form.min_deposit}
                onChange={(e) => setForm({ ...form, min_deposit: e.target.value })}
                min="1000"
                step="1000"
                className={inputClass}
              />
            </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1">
              Pengumuman / Running Text Dashboard:
            </label>
            <textarea
              rows={2}
              value={form.site_announcement}
              onChange={(e) => setForm({ ...form, site_announcement: e.target.value })}
              className={inputClass}
            />
          </div>

          {/* Daftar Rekening Bank */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-extrabold text-slate-900 uppercase tracking-wider">
                Daftar Rekening Pembayaran Deposit:
              </label>
              <button
                type="button"
                onClick={addBankAccount}
                className="neo-btn px-3 py-1.5 text-xs font-extrabold text-slate-900 bg-amber-300 hover:bg-amber-400 rounded-xl flex items-center gap-1 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tambah Rekening</span>
              </button>
            </div>

            {form.bank_accounts.map((b, idx) => (
              <div key={idx} className="p-3.5 rounded-2xl bg-slate-50 border-2 border-slate-900 flex flex-wrap sm:flex-nowrap items-center gap-2.5">
                <input
                  type="text"
                  placeholder="Nama Bank/E-Wallet (Contoh: BCA)"
                  value={b.bank}
                  onChange={(e) => updateBankAccount(idx, 'bank', e.target.value)}
                  className="w-full sm:w-36 bg-white border-2 border-slate-900 rounded-lg px-3 py-1.5 text-xs font-bold text-slate-900"
                />
                <select
                  value={b.type || 'Bank Transfer'}
                  onChange={(e) => updateBankAccount(idx, 'type', e.target.value)}
                  className="w-full sm:w-32 bg-white border-2 border-slate-900 rounded-lg px-2.5 py-1.5 text-xs font-bold text-slate-900 cursor-pointer"
                >
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Instant QRIS">Instant QRIS</option>
                  <option value="E-Wallet">E-Wallet</option>
                </select>
                <input
                  type="text"
                  placeholder="Nomor Rekening / HP"
                  value={b.account_number}
                  onChange={(e) => updateBankAccount(idx, 'account_number', e.target.value)}
                  className="w-full sm:w-44 bg-white border-2 border-slate-900 rounded-lg px-3 py-1.5 text-xs text-slate-900 font-mono font-bold"
                />
                <input
                  type="text"
                  placeholder="Atas Nama"
                  value={b.account_name}
                  onChange={(e) => updateBankAccount(idx, 'account_name', e.target.value)}
                  className="w-full sm:flex-1 bg-white border-2 border-slate-900 rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-900"
                />
                <button
                  type="button"
                  onClick={() => setDeleteBankIndex(idx)}
                  className="p-1.5 text-rose-700 bg-white border-2 border-slate-900 rounded-lg hover:bg-rose-100 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Save Changes Button */}
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="neo-btn py-3.5 px-8 rounded-xl font-extrabold text-sm bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50 flex items-center gap-2 cursor-pointer"
          >
            <CheckCircle2 className="w-4 h-4" />
            <span>{saving ? 'Menyimpan...' : 'Simpan Semua Pengaturan'}</span>
          </button>
        </div>
      </form>

      {/* Konfirmasi Simpan Pengaturan */}
      <ConfirmModal
        isOpen={confirmSaveOpen}
        onClose={() => !saving && setConfirmSaveOpen(false)}
        onConfirm={handleSave}
        title="Konfirmasi Simpan Pengaturan"
        message="Simpan perubahan konfigurasi API JAP, kurs USD/IDR, markup global, dan daftar rekening pembayaran?"
        confirmText="Ya, Simpan Pengaturan"
        isDanger={false}
        isLoading={saving}
      />

      {/* Konfirmasi Hapus Rekening */}
      <ConfirmModal
        isOpen={deleteBankIndex !== null}
        onClose={() => setDeleteBankIndex(null)}
        onConfirm={confirmRemoveBankAccount}
        title="Hapus Rekening Pembayaran"
        message="Apakah Anda yakin ingin menghapus rekening pembayaran ini dari daftar?"
        confirmText="Ya, Hapus"
        isDanger={true}
      />
    </div>
  );
}
