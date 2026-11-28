import React, { useEffect, useState } from 'react';
import { useAuth } from '@/context/AuthContext';
import Modal from '@/components/common/Modal';
import ConfirmModal from '@/components/common/ConfirmModal';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatDate, formatNumber, formatRupiah } from '@/utils/formatters';
import toast from 'react-hot-toast';
import {
  User,
  Lock,
  Phone,
  Mail,
  AtSign,
  CheckCircle2,
  Pencil,
  ShieldCheck,
  Eye,
  EyeOff,
  Calendar,
} from 'lucide-react';

export default function ProfilePage() {
  const { user, refreshProfile } = useAuth();

  // Edit profile modal state
  const [editModalOpen, setEditModalOpen] = useState(false);
  const [profileForm, setProfileForm] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
  });
  const [confirmProfileOpen, setConfirmProfileOpen] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);

  // Change password modal state
  const [passwordModalOpen, setPasswordModalOpen] = useState(false);
  const [passwordForm, setPasswordForm] = useState({
    oldPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [showPasswords, setShowPasswords] = useState({
    old: false,
    next: false,
    confirm: false,
  });
  const [confirmPasswordOpen, setConfirmPasswordOpen] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  const openEditProfileModal = () => {
    setProfileForm({
      name: user?.name || '',
      username: user?.username || '',
      email: user?.email || '',
      phone: user?.phone || '',
    });
    setEditModalOpen(true);
  };

  const openPasswordModal = () => {
    setPasswordForm({
      oldPassword: '',
      newPassword: '',
      confirmPassword: '',
    });
    setShowPasswords({ old: false, next: false, confirm: false });
    setPasswordModalOpen(true);
  };

  const validateProfileAndConfirm = (e) => {
    e.preventDefault();
    const cleanName = profileForm.name.trim();
    const cleanUsername = profileForm.username.trim();
    const cleanEmail = profileForm.email.trim();
    const cleanPhone = profileForm.phone.trim();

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

    setConfirmProfileOpen(true);
  };

  const handleSaveProfile = async () => {
    setSavingProfile(true);
    try {
      const res = await request.put(API_ENDPOINTS.AUTH.PROFILE, {
        name: profileForm.name.trim(),
        username: profileForm.username.trim(),
        email: profileForm.email.trim(),
        phone: profileForm.phone.trim(),
      });

      if (res.success) {
        toast.success(res.message || 'Profil berhasil diperbarui!');
        setConfirmProfileOpen(false);
        setEditModalOpen(false);
        await refreshProfile();
      } else {
        toast.error(res.message || 'Gagal memperbarui profil.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat menyimpan profil.');
    } finally {
      setSavingProfile(false);
    }
  };

  const validatePasswordAndConfirm = (e) => {
    e.preventDefault();
    if (!passwordForm.oldPassword) {
      toast.error('Masukkan kata sandi lama Anda.');
      return;
    }
    if (passwordForm.newPassword.length < 6 || passwordForm.newPassword.length > 72) {
      toast.error('Kata sandi baru harus antara 6 hingga 72 karakter.');
      return;
    }
    if (passwordForm.newPassword !== passwordForm.confirmPassword) {
      toast.error('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }

    setConfirmPasswordOpen(true);
  };

  const handleSavePassword = async () => {
    setSavingPassword(true);
    try {
      const res = await request.put(API_ENDPOINTS.AUTH.PROFILE, {
        oldPassword: passwordForm.oldPassword,
        newPassword: passwordForm.newPassword,
      });

      if (res.success) {
        toast.success('Kata sandi akun berhasil diperbarui!');
        setConfirmPasswordOpen(false);
        setPasswordModalOpen(false);
        setPasswordForm({ oldPassword: '', newPassword: '', confirmPassword: '' });
      } else {
        toast.error(res.message || 'Gagal memperbarui kata sandi.');
      }
    } catch (err) {
      toast.error(err.message || 'Terjadi kesalahan saat mengganti kata sandi.');
    } finally {
      setSavingPassword(false);
    }
  };

  const inputClass =
    'w-full bg-white border-2 border-slate-900 text-slate-900 font-medium rounded-xl pl-10 pr-4 py-2.5 text-sm focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400';

  return (
    <div className="max-w-4xl mx-auto space-y-6 animate-fade-in-up">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Profil &amp; Keamanan Akun
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
            Lihat dan perbarui informasi data diri serta kata sandi akun Anda.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={openEditProfileModal}
            className="neo-btn px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm bg-violet-600 hover:bg-violet-700 text-white flex items-center gap-2 cursor-pointer"
          >
            <Pencil className="w-4 h-4" />
            <span>Edit Profil</span>
          </button>
          <button
            type="button"
            onClick={openPasswordModal}
            className="neo-btn px-4 py-2.5 rounded-xl font-extrabold text-xs sm:text-sm bg-amber-300 hover:bg-amber-400 text-slate-900 flex items-center gap-2 cursor-pointer"
          >
            <Lock className="w-4 h-4" />
            <span>Ubah Kata Sandi</span>
          </button>
        </div>
      </div>

      {/* Main Profile Summary Card */}
      <div className="neo-card-static p-6 sm:p-8 space-y-6">
        {/* Top Banner */}
        <div className="p-5 rounded-2xl bg-amber-100 border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-violet-600 border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a] text-white flex items-center justify-center font-black text-xl shrink-0">
              {(user?.name || user?.username || 'U').charAt(0).toUpperCase()}
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900 leading-tight">
                {user?.name || '-'}
              </h2>
              <p className="text-xs sm:text-sm text-slate-700 font-mono font-bold mt-0.5">
                @{user?.username || '-'}
              </p>
            </div>
          </div>

          <div className="flex flex-col sm:items-end gap-1.5">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-black bg-emerald-300 text-slate-900 border-2 border-slate-900 uppercase text-[10px]">
              <ShieldCheck className="w-3.5 h-3.5" />
              {user?.role === 'admin' ? 'Super Admin' : 'Customer Aktif'}
            </span>
            <span className="inline-flex items-center gap-1 text-xs text-slate-600 font-semibold">
              <Calendar className="w-3.5 h-3.5" />
              Terdaftar: {formatDate(user?.created_at)}
            </span>
          </div>
        </div>

        {/* Account Details Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-1">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-violet-700" /> Nama Lengkap
            </span>
            <p className="text-sm font-black text-slate-900">{user?.name || '-'}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-1">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <AtSign className="w-3.5 h-3.5 text-violet-700" /> Username
            </span>
            <p className="text-sm font-black text-slate-900 font-mono">@{user?.username || '-'}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-1">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-violet-700" /> Alamat Email
            </span>
            <p className="text-sm font-black text-slate-900 break-all">{user?.email || '-'}</p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border-2 border-slate-900 space-y-1">
            <span className="text-[11px] font-extrabold text-slate-500 uppercase tracking-wider flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-violet-700" /> Nomor WhatsApp
            </span>
            <p className="text-sm font-black text-slate-900 font-mono">{user?.phone || 'Belum diisi'}</p>
          </div>
        </div>

        {/* Quick Stats Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t-2 border-slate-900/10">
          <div className="p-4 rounded-xl bg-violet-50 border-2 border-slate-900">
            <span className="text-[11px] font-extrabold text-violet-800 uppercase">Saldo Akun</span>
            <p className="text-lg font-black text-slate-900 mt-0.5">{formatRupiah(user?.balance || 0)}</p>
          </div>
          <div className="p-4 rounded-xl bg-cyan-50 border-2 border-slate-900">
            <span className="text-[11px] font-extrabold text-cyan-900 uppercase">Total Pesanan</span>
            <p className="text-lg font-black text-slate-900 mt-0.5">{formatNumber(user?.total_orders || 0)}x Order</p>
          </div>
          <div className="p-4 rounded-xl bg-emerald-50 border-2 border-slate-900">
            <span className="text-[11px] font-extrabold text-emerald-900 uppercase">Total Belanja</span>
            <p className="text-lg font-black text-slate-900 mt-0.5">{formatRupiah(user?.total_spent || 0)}</p>
          </div>
        </div>
      </div>

      {/* Modal Edit Profil */}
      <Modal
        isOpen={editModalOpen}
        onClose={() => !savingProfile && setEditModalOpen(false)}
        title="Edit Informasi Profil"
        size="md"
      >
        <form onSubmit={validateProfileAndConfirm} className="space-y-4">
          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
              Nama Lengkap
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={profileForm.name}
                onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                placeholder="Nama lengkap Anda"
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
              Username
            </label>
            <div className="relative">
              <AtSign className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={profileForm.username}
                onChange={(e) => setProfileForm({ ...profileForm, username: e.target.value })}
                placeholder="username_anda"
                className={`${inputClass} font-mono`}
                required
              />
            </div>
            <span className="text-[11px] text-slate-500 mt-1 block">
              3–30 karakter (hanya huruf, angka, dan underscore).
            </span>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
              Alamat Email
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                value={profileForm.email}
                onChange={(e) => setProfileForm({ ...profileForm, email: e.target.value })}
                placeholder="nama@email.com"
                className={inputClass}
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
              Nomor WhatsApp
            </label>
            <div className="relative">
              <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="tel"
                value={profileForm.phone}
                onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                placeholder="082214094779"
                className={`${inputClass} font-mono`}
              />
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t-2 border-slate-100">
            <button
              type="button"
              onClick={() => setEditModalOpen(false)}
              disabled={savingProfile}
              className="neo-btn px-4 py-2 text-xs sm:text-sm font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingProfile}
              className="neo-btn px-5 py-2 text-xs sm:text-sm font-extrabold text-white bg-violet-600 hover:bg-violet-700 rounded-xl flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simpan Perubahan</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Modal Ubah Kata Sandi */}
      <Modal
        isOpen={passwordModalOpen}
        onClose={() => !savingPassword && setPasswordModalOpen(false)}
        title="Ubah Kata Sandi Akun"
        size="sm"
      >
        <form onSubmit={validatePasswordAndConfirm} className="space-y-4">
          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
              Kata Sandi Lama
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPasswords.old ? 'text' : 'password'}
                value={passwordForm.oldPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, oldPassword: e.target.value })}
                placeholder="Masukkan kata sandi saat ini"
                className={`${inputClass} pr-10`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, old: !showPasswords.old })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {showPasswords.old ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
              Kata Sandi Baru
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPasswords.next ? 'text' : 'password'}
                value={passwordForm.newPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, newPassword: e.target.value })}
                placeholder="Minimal 6 karakter"
                className={`${inputClass} pr-10`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, next: !showPasswords.next })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {showPasswords.next ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-extrabold text-slate-900 uppercase tracking-wider mb-1.5">
              Konfirmasi Kata Sandi Baru
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type={showPasswords.confirm ? 'text' : 'password'}
                value={passwordForm.confirmPassword}
                onChange={(e) => setPasswordForm({ ...passwordForm, confirmPassword: e.target.value })}
                placeholder="Ulangi kata sandi baru"
                className={`${inputClass} pr-10`}
                required
              />
              <button
                type="button"
                onClick={() => setShowPasswords({ ...showPasswords, confirm: !showPasswords.confirm })}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                {showPasswords.confirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <div className="flex justify-end gap-2.5 pt-4 border-t-2 border-slate-100">
            <button
              type="button"
              onClick={() => setPasswordModalOpen(false)}
              disabled={savingPassword}
              className="neo-btn px-4 py-2 text-xs sm:text-sm font-bold text-slate-800 bg-white rounded-xl cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={savingPassword}
              className="neo-btn px-5 py-2 text-xs sm:text-sm font-extrabold text-slate-900 bg-amber-300 hover:bg-amber-400 rounded-xl flex items-center gap-2 cursor-pointer"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>Simpan Kata Sandi</span>
            </button>
          </div>
        </form>
      </Modal>

      {/* Konfirmasi Simpan Profil */}
      <ConfirmModal
        isOpen={confirmProfileOpen}
        onClose={() => !savingProfile && setConfirmProfileOpen(false)}
        onConfirm={handleSaveProfile}
        title="Konfirmasi Simpan Profil"
        message="Simpan perubahan nama, username, email, dan nomor WhatsApp pada akun Anda?"
        confirmText="Ya, Simpan Profil"
        isDanger={false}
        isLoading={savingProfile}
      />

      {/* Konfirmasi Ubah Kata Sandi */}
      <ConfirmModal
        isOpen={confirmPasswordOpen}
        onClose={() => !savingPassword && setConfirmPasswordOpen(false)}
        onConfirm={handleSavePassword}
        title="Konfirmasi Ubah Kata Sandi"
        message="Apakah Anda yakin ingin mengganti kata sandi akun Anda?"
        confirmText="Ya, Ubah Kata Sandi"
        isDanger={false}
        isLoading={savingPassword}
      />
    </div>
  );
}
