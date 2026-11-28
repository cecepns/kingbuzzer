import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from '@/context/AuthContext';
import StatusBadge from '@/components/common/StatusBadge';
import Pagination from '@/components/common/Pagination';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import Modal from '@/components/common/Modal';
import ConfirmModal from '@/components/common/ConfirmModal';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatNumber, formatDate } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  Wallet,
  CreditCard,
  QrCode,
  Copy,
  Check,
  Upload,
  Sparkles,
  FileImage,
} from 'lucide-react';

const UPLOAD_BASE_URL = (import.meta.env.VITE_API_URL || 'http://localhost:5000/api').replace(/\/api\/?$/, '');

export default function DepositPage() {
  const { user, refreshProfile } = useAuth();
  const [amount, setAmount] = useState('50000');
  const [selectedMethod, setSelectedMethod] = useState('');
  const [bankAccounts, setBankAccounts] = useState([]);
  const [minDeposit, setMinDeposit] = useState(10000);
  const [settingsLoading, setSettingsLoading] = useState(true);
  const [deposits, setDeposits] = useState([]);
  const [loading, setLoading] = useState(false);
  const [tableLoading, setTableLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);

  // Modals
  const [confirmDepositOpen, setConfirmDepositOpen] = useState(false);
  const [activeDepositTicket, setActiveDepositTicket] = useState(null);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [uploadingDepositId, setUploadingDepositId] = useState(null);
  const [proofFile, setProofFile] = useState(null);
  const [uploadLoading, setUploadLoading] = useState(false);
  const [copiedField, setCopiedField] = useState(null);

  const quickAmounts = [25000, 50000, 100000, 250000, 500000, 1000000];

  const loadSettings = useCallback(async () => {
    setSettingsLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.PUBLIC.SETTINGS);
      if (res.success && res.data) {
        const accounts = Array.isArray(res.data.bank_accounts) ? res.data.bank_accounts : [];
        setBankAccounts(accounts);
        if (res.data.min_deposit) {
          setMinDeposit(Number(res.data.min_deposit) || 10000);
        }
        if (accounts.length > 0) {
          setSelectedMethod((prev) => {
            const exists = accounts.some((b) => b.bank === prev);
            return exists ? prev : accounts[0].bank;
          });
        } else {
          setSelectedMethod('');
        }
      }
    } catch (err) {
      console.error('Settings error:', err);
    } finally {
      setSettingsLoading(false);
    }
  }, []);

  const fetchDeposits = useCallback(async () => {
    setTableLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.USER.DEPOSITS.LIST, {
        page: currentPage,
        limit,
      });
      if (res.success) {
        setDeposits(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      console.error('Fetch deposits error:', err);
    } finally {
      setTableLoading(false);
    }
  }, [currentPage, limit]);

  useEffect(() => {
    refreshProfile();
    loadSettings();
  }, [refreshProfile, loadSettings]);

  useEffect(() => {
    fetchDeposits();
  }, [fetchDeposits]);

  const handleOpenConfirmDeposit = (e) => {
    e.preventDefault();
    const num = parseInt(amount);
    if (isNaN(num) || num < minDeposit) {
      toast.error(`Minimal deposit saldo adalah ${formatRupiah(minDeposit)}`);
      return;
    }
    if (!selectedMethod) {
      toast.error('Silakan pilih metode pembayaran yang tersedia.');
      return;
    }
    setConfirmDepositOpen(true);
  };

  const handleCreateDeposit = async () => {
    const num = parseInt(amount);
    if (isNaN(num) || num < minDeposit) {
      toast.error(`Minimal deposit saldo adalah ${formatRupiah(minDeposit)}`);
      return;
    }
    if (!selectedMethod) {
      toast.error('Silakan pilih metode pembayaran yang tersedia.');
      return;
    }

    setLoading(true);
    try {
      const res = await request.post(API_ENDPOINTS.USER.DEPOSITS.CREATE, {
        amount: num,
        payment_method: selectedMethod,
      });

      if (res.success && res.data) {
        toast.success('Tiket deposit berhasil dibuat!');
        setConfirmDepositOpen(false);
        setActiveDepositTicket(res.data);
        fetchDeposits();
      } else {
        toast.error(res.message || 'Gagal membuat tiket deposit');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan sistem.');
    } finally {
      setLoading(false);
    }
  };

  const handleUploadProof = async (e) => {
    e.preventDefault();
    if (!proofFile || !uploadingDepositId) {
      toast.error('Pilih file bukti pembayaran!');
      return;
    }

    setUploadLoading(true);
    const formData = new FormData();
    formData.append('proof', proofFile);

    try {
      const res = await request.post(API_ENDPOINTS.USER.DEPOSITS.PROOF(uploadingDepositId), formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });

      if (res.success) {
        toast.success(res.message || 'Bukti pembayaran berhasil diunggah!');
        setUploadModalOpen(false);
        setProofFile(null);
        fetchDeposits();
      } else {
        toast.error(res.message || 'Gagal mengunggah bukti');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan unggah.');
    } finally {
      setUploadLoading(false);
    }
  };

  const copyToClipboard = (text, fieldName) => {
    navigator.clipboard.writeText(String(text));
    setCopiedField(fieldName);
    toast.success(`${fieldName} disalin!`);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const targetMethod = activeDepositTicket?.payment_method || selectedMethod;
  const selectedBankInfo =
    bankAccounts.find((b) => b.bank === targetMethod) ||
    bankAccounts.find(
      (b) =>
        targetMethod &&
        (b.bank.toLowerCase().includes(targetMethod.toLowerCase()) ||
          targetMethod.toLowerCase().includes(b.bank.toLowerCase()))
    ) ||
    bankAccounts[0];

  const getMethodIcon = (bank = '', type = '') => {
    const combined = `${bank} ${type}`.toLowerCase();
    if (combined.includes('qris')) return QrCode;
    if (combined.includes('wallet') || combined.includes('dana') || combined.includes('gopay') || combined.includes('ovo') || combined.includes('shopeepay')) {
      return Wallet;
    }
    return CreditCard;
  };

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Top Up / Deposit Saldo
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
          Isi saldo akun Anda via Transfer Bank &amp; QRIS otomatis untuk memulai pemesanan.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Deposit Form */}
        <div className="lg:col-span-2 neo-card-static p-6 sm:p-8 space-y-6">
          <form onSubmit={handleOpenConfirmDeposit} className="space-y-6">
            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-2">
                Nominal Cepat:
              </label>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                {quickAmounts.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => setAmount(String(q))}
                    className={`py-2 px-1 text-center text-xs font-extrabold rounded-xl transition-all border-2 border-slate-900 cursor-pointer ${
                      amount === String(q)
                        ? 'bg-violet-600 text-white shadow-[2px_2px_0px_0px_#0f172a]'
                        : 'bg-white text-slate-800 hover:bg-amber-100'
                    }`}
                  >
                    {formatNumber(q)}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
                Nominal Deposit (Rp):
              </label>
              <div className="relative">
                <span className="text-slate-600 font-black absolute left-4 top-1/2 -translate-y-1/2 text-sm">
                  Rp
                </span>
                <input
                  type="number"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  placeholder={`Minimal ${formatNumber(minDeposit)}`}
                  min={minDeposit}
                  step="1000"
                  className="w-full bg-white border-2 border-slate-900 text-slate-900 rounded-xl pl-12 pr-4 py-3 text-base font-black focus:ring-2 focus:ring-violet-500 focus:outline-none"
                  required
                />
              </div>
              <p className="text-[11px] text-slate-500 font-medium mt-1">
                Minimal deposit: {formatRupiah(minDeposit)} (Sistem akan menambahkan kode unik 3 digit untuk verifikasi instan).
              </p>
            </div>

            <div>
              <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-2">
                Pilih Metode Pembayaran:
              </label>
              {settingsLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 animate-pulse">
                  {[1, 2].map((i) => (
                    <div key={i} className="h-24 rounded-xl bg-slate-100 border-2 border-slate-900" />
                  ))}
                </div>
              ) : bankAccounts.length === 0 ? (
                <div className="p-4 rounded-xl bg-rose-50 border-2 border-slate-900 text-xs font-bold text-rose-800">
                  Belum ada rekening pembayaran yang diatur oleh admin. Silakan hubungi Customer Support.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {bankAccounts.map((b, idx) => {
                    const active = selectedMethod === b.bank;
                    const MethodIcon = getMethodIcon(b.bank, b.type);
                    return (
                      <button
                        key={`${b.bank}-${idx}`}
                        type="button"
                        onClick={() => setSelectedMethod(b.bank)}
                        className={`p-3.5 rounded-xl border-2 border-slate-900 transition-all cursor-pointer flex flex-col justify-between text-left ${
                          active
                            ? 'bg-amber-300 shadow-[3px_3px_0px_0px_#0f172a]'
                            : 'bg-white hover:bg-amber-50'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full mb-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <MethodIcon className="w-5 h-5 text-slate-900 shrink-0" />
                            <span className="text-xs sm:text-sm font-black text-slate-900 truncate">
                              {b.bank}
                            </span>
                          </div>
                          <span
                            className={`text-[10px] font-black px-2 py-0.5 rounded border border-slate-900 shrink-0 ${
                              active ? 'bg-violet-600 text-white' : 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {b.type || 'Transfer'}
                          </span>
                        </div>
                        <div className="text-[11px] font-mono font-bold text-slate-800 truncate w-full">
                          {b.account_number || '-'}
                        </div>
                        {b.account_name && (
                          <div className="text-[10px] font-semibold text-slate-600 truncate w-full mt-0.5">
                            a.n. {b.account_name}
                          </div>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={loading || bankAccounts.length === 0 || !selectedMethod}
              className="neo-btn w-full py-3.5 px-6 rounded-xl font-extrabold text-sm bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              <Wallet className="w-4 h-4" />
              <span>{loading ? 'Membuat Tiket...' : 'Lanjutkan Deposit Saldo'}</span>
            </button>
          </form>
        </div>

        {/* Right Info Widget */}
        <div className="space-y-5">
          <div className="rounded-2xl bg-violet-600 text-white border-2 border-slate-900 shadow-[4px_4px_0px_0px_#0f172a] p-6 space-y-2">
            <span className="text-xs font-extrabold text-amber-300 uppercase tracking-wider">
              Saldo Saat Ini
            </span>
            <div className="text-2xl sm:text-3xl font-black text-white tracking-tight">
              {formatRupiah(user?.balance || 0)}
            </div>
          </div>

          <div className="neo-card-static p-5 text-xs text-slate-700 space-y-3 bg-amber-50">
            <h4 className="font-black text-slate-900 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-violet-700" />
              <span>Petunjuk Deposit:</span>
            </h4>
            <ol className="space-y-2 list-decimal list-inside text-[11px] font-medium text-slate-700 leading-relaxed">
              <li>Masukkan nominal yang diinginkan lalu klik <strong>Lanjutkan Deposit Saldo</strong>.</li>
              <li>Transfer <strong>Tepat Hingga 3 Digit Terakhir</strong> (kode unik) agar saldo otomatis bertambah.</li>
              <li>Jika saldo belum masuk dalam 5 menit, unggah foto bukti transfer di tabel riwayat.</li>
            </ol>
          </div>
        </div>
      </div>

      {/* Deposit History Table */}
      <div className="neo-card-static overflow-hidden">
        <div className="px-6 py-4 border-b-2 border-slate-900 bg-amber-100">
          <h3 className="text-sm font-black text-slate-900 tracking-wide">Riwayat Tiket Deposit Anda</h3>
        </div>

        {tableLoading ? (
          <TableSkeleton rows={5} cols={6} />
        ) : deposits.length === 0 ? (
          <EmptyState
            icon={Wallet}
            title="Belum Ada Riwayat Deposit"
            description="Silakan lakukan pengisian saldo pertama Anda menggunakan formulir di atas."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm text-slate-700">
                <thead className="bg-[#FFFDF7] text-[11px] font-extrabold text-slate-900 uppercase tracking-wider border-b-2 border-slate-900">
                  <tr>
                    <th className="py-3.5 px-4 w-28">Kode Tiket</th>
                    <th className="py-3.5 px-4 w-28">Nominal</th>
                    <th className="py-3.5 px-4 w-32">Total Transfer</th>
                    <th className="py-3.5 px-4 w-28">Metode</th>
                    <th className="py-3.5 px-4 w-28">Status</th>
                    <th className="py-3.5 px-4 w-36">Tanggal</th>
                    <th className="py-3.5 px-4 w-28 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {deposits.map((dep) => (
                    <tr key={dep.id} className="hover:bg-amber-50/50 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-extrabold text-violet-700">
                        {dep.deposit_code}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-medium text-slate-700">
                        {formatRupiah(dep.amount)}
                      </td>
                      <td className="py-3.5 px-4 font-mono font-black text-slate-900">
                        {formatRupiah(dep.total_transfer)}
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">
                        {dep.payment_method}
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <StatusBadge status={dep.status} />
                      </td>
                      <td className="py-3.5 px-4 text-slate-500 font-medium whitespace-nowrap">
                        {formatDate(dep.created_at)}
                      </td>
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        {dep.status === 'pending' && (
                          <button
                            type="button"
                            onClick={() => {
                              setUploadingDepositId(dep.id);
                              setUploadModalOpen(true);
                            }}
                            className="neo-btn px-2.5 py-1 text-xs font-extrabold rounded-lg bg-amber-300 hover:bg-amber-400 text-slate-900 cursor-pointer"
                          >
                            Upload Bukti
                          </button>
                        )}
                        {dep.proof_image && (
                          <a
                            href={`${UPLOAD_BASE_URL}/uploads/${dep.proof_image}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-xs font-extrabold text-violet-700 hover:underline ml-2"
                          >
                            Lihat Bukti
                          </a>
                        )}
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

      {/* Modal Instruksi Pembayaran */}
      {activeDepositTicket && (
        <Modal
          isOpen={!!activeDepositTicket}
          onClose={() => setActiveDepositTicket(null)}
          title="Instruksi Pembayaran Deposit"
          size="md"
        >
          <div className="space-y-4 text-xs sm:text-sm">
            <div className="p-4 rounded-xl bg-amber-100 border-2 border-slate-900 text-slate-900 text-xs font-semibold">
              ⚠️ <strong>PENTING:</strong> Mohon transfer <strong>PERSIS SESUAI NOMINAL TOTAL</strong> hingga digit terakhir untuk kemudahan verifikasi otomatis.
            </div>

            <div className="p-4 rounded-xl bg-amber-50 border-2 border-slate-900 text-center space-y-1">
              <span className="text-xs text-slate-600 uppercase tracking-wider font-extrabold">Total yang Harus Ditransfer:</span>
              <div className="text-2xl sm:text-3xl font-black text-violet-700 font-mono">
                {formatRupiah(activeDepositTicket.total_transfer)}
              </div>
              <button
                type="button"
                onClick={() => copyToClipboard(activeDepositTicket.total_transfer, 'Nominal')}
                className="inline-flex items-center gap-1 text-xs font-extrabold text-slate-800 hover:text-violet-700 mt-1 underline cursor-pointer"
              >
                {copiedField === 'Nominal' ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
                <span>Salin Nominal Tepat</span>
              </button>
            </div>

            {selectedBankInfo && (
              <div className="p-4 rounded-xl bg-white border-2 border-slate-900 space-y-2">
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">Metode / Bank:</span>
                  <span className="font-extrabold text-slate-900">{selectedBankInfo.bank}</span>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">Nomor Rekening / Akun:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-black text-violet-700 text-sm">
                      {selectedBankInfo.account_number}
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(selectedBankInfo.account_number, 'Nomor Rekening')}
                      className="p-1 text-slate-800 bg-amber-100 border border-slate-900 rounded cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
                <div className="flex justify-between items-center text-xs">
                  <span className="text-slate-600 font-semibold">Atas Nama:</span>
                  <span className="font-extrabold text-slate-900">{selectedBankInfo.account_name}</span>
                </div>
              </div>
            )}

            <div className="pt-3 border-t-2 border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setActiveDepositTicket(null)}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Tutup Instruksi
              </button>
              <button
                type="button"
                onClick={() => {
                  setUploadingDepositId(activeDepositTicket.id);
                  setActiveDepositTicket(null);
                  setUploadModalOpen(true);
                }}
                className="neo-btn px-4 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl flex items-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>Unggah Bukti Transfer</span>
              </button>
            </div>
          </div>
        </Modal>
      )}

      {/* Modal Upload Bukti Transfer */}
      {uploadModalOpen && (
        <Modal
          isOpen={uploadModalOpen}
          onClose={() => setUploadModalOpen(false)}
          title="Unggah Bukti Transfer"
          size="sm"
        >
          <form onSubmit={handleUploadProof} className="space-y-4 text-xs sm:text-sm">
            <p className="text-slate-600 font-medium">
              Silakan unggah struk/screenshot transfer Anda (format: JPG, PNG, WEBP, atau PDF max 5MB).
            </p>

            <div className="p-4 border-2 border-dashed border-slate-900 hover:border-violet-600 rounded-2xl bg-amber-50 text-center transition-colors">
              <input
                type="file"
                id="proof-upload"
                accept="image/*,.pdf"
                onChange={(e) => setProofFile(e.target.files[0] || null)}
                className="hidden"
                required
              />
              <label htmlFor="proof-upload" className="cursor-pointer flex flex-col items-center">
                <FileImage className="w-8 h-8 text-violet-700 mb-2" />
                <span className="text-xs font-extrabold text-slate-900">
                  {proofFile ? proofFile.name : 'Klik untuk memilih file foto bukti'}
                </span>
                <span className="text-[10px] text-slate-500 font-medium mt-1">PNG, JPG, PDF hingga 5MB</span>
              </label>
            </div>

            <div className="flex items-center justify-end gap-2 pt-3 border-t-2 border-slate-100">
              <button
                type="button"
                onClick={() => setUploadModalOpen(false)}
                disabled={uploadLoading}
                className="neo-btn px-4 py-2 text-xs font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={uploadLoading || !proofFile}
                className="neo-btn px-5 py-2 text-xs font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {uploadLoading ? 'Mengunggah...' : 'Kirim Bukti'}
              </button>
            </div>
          </form>
        </Modal>
      )}

      {/* Konfirmasi Buat Tiket Deposit */}
      <ConfirmModal
        isOpen={confirmDepositOpen}
        onClose={() => !loading && setConfirmDepositOpen(false)}
        onConfirm={handleCreateDeposit}
        title="Konfirmasi Buat Tiket Deposit"
        message={`Buat tiket deposit sebesar ${formatRupiah(parseInt(amount) || 0)} menggunakan metode pembayaran ${selectedMethod}?`}
        confirmText="Ya, Buat Tiket Deposit"
        isDanger={false}
        isLoading={loading}
      />
    </div>
  );
}
