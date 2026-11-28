import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { UserPlus, User, Mail, Lock, Phone, AlertCircle, Eye, EyeOff } from 'lucide-react';

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    name: '',
    username: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  const { register } = useAuth();
  const navigate = useNavigate();

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.username || !formData.email || !formData.password || !formData.confirmPassword) {
      setError('Mohon lengkapi seluruh formulir pendaftaran.');
      return;
    }
    if (formData.password.length < 6 || formData.password.length > 72) {
      setError('Kata sandi harus antara 6 hingga 72 karakter.');
      return;
    }
    if (formData.password !== formData.confirmPassword) {
      setError('Konfirmasi kata sandi tidak cocok.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const { confirmPassword: _confirm, ...payload } = formData;
      await register(payload);
      navigate('/dashboard');
    } catch (err) {
      setError(err.message || 'Pendaftaran gagal. Silakan coba kembali.');
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full bg-white border-2 border-slate-900 text-slate-900 rounded-xl pl-10 pr-4 py-2.5 text-sm font-medium focus:ring-2 focus:ring-violet-500 focus:outline-none placeholder:text-slate-400';

  return (
    <div className="min-h-screen bg-dot-grid flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8">
      <div className="sm:mx-auto sm:w-full sm:max-w-md">
        <div className="text-center">
          <Link to="/" className="inline-block bg-white px-4 py-2 rounded-2xl border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a]">
            <img src="/logo.png" alt="KingBuzzer" className="h-10 w-auto mx-auto object-contain" />
          </Link>
          <h2 className="mt-5 text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            Buat Akun Baru
          </h2>
          <p className="mt-1 text-sm text-slate-600 font-medium">
            Daftar gratis dan nikmati akses ke ratusan layanan medsos termurah.
          </p>
        </div>

        <div className="mt-8 neo-card-static px-6 py-8 sm:px-8 space-y-5 animate-fade-in-up">
          {error && (
            <div className="p-3 rounded-xl bg-rose-50 border-2 border-rose-600 text-rose-700 text-xs font-semibold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">Nama Lengkap</label>
              <div className="relative">
                <User className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="text" name="name" value={formData.name} onChange={handleChange} placeholder="Contoh: Budi Santoso" className={inputClass} required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">Username</label>
              <div className="relative">
                <span className="text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-mono font-bold">@</span>
                <input type="text" name="username" value={formData.username} onChange={handleChange} placeholder="budisantoso" className={`${inputClass} font-mono`} required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">Email</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="email" name="email" value={formData.email} onChange={handleChange} placeholder="budi@gmail.com" className={inputClass} required />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">Nomor WhatsApp</label>
              <div className="relative">
                <Phone className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input type="tel" name="phone" value={formData.phone} onChange={handleChange} placeholder="081234567890" className={inputClass} />
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Minimal 6 karakter"
                  className={`${inputClass} pr-10`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Lihat kata sandi'}
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-sm font-bold text-slate-900 mb-1.5">Konfirmasi Kata Sandi</label>
              <div className="relative">
                <Lock className="w-4 h-4 text-slate-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  name="confirmPassword"
                  value={formData.confirmPassword}
                  onChange={handleChange}
                  placeholder="Ulangi kata sandi Anda"
                  className={`${inputClass} pr-10`}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-900 cursor-pointer"
                  aria-label={showConfirmPassword ? 'Sembunyikan konfirmasi kata sandi' : 'Lihat konfirmasi kata sandi'}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="neo-btn w-full mt-2 py-3 rounded-xl font-extrabold text-sm bg-violet-600 hover:bg-violet-700 text-white disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer"
            >
              {loading ? (
                <span className="flex items-center gap-2">
                  <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Mendaftarkan...
                </span>
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  Daftar Sekarang
                </>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-slate-600 pt-3 border-t-2 border-slate-100 font-medium">
            Sudah memiliki akun?{' '}
            <Link to="/login" className="text-violet-700 hover:underline font-extrabold">
              Masuk di Sini
            </Link>
          </p>
        </div>

        <div className="mt-6 text-center">
          <Link to="/" className="text-xs font-bold text-slate-600 hover:text-slate-900 transition-colors">
            ← Kembali ke Beranda
          </Link>
        </div>
      </div>
    </div>
  );
}
