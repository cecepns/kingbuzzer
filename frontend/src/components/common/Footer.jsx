import React from 'react';
import { Link } from 'react-router-dom';
import { Zap, ShieldCheck, Headphones, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="w-full bg-slate-900 text-slate-300 text-sm border-t-2 border-slate-900">
      {/* Top features banner */}
      <div className="border-b border-slate-800">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-amber-300 border-2 border-slate-950 shadow-[3px_3px_0px_0px_#7c3aed] flex items-center justify-center text-slate-900 shrink-0">
                <Zap className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Proses Kilat 24/7</h4>
                <p className="text-xs text-slate-400 mt-0.5">Pesanan otomatis dalam hitungan detik.</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-violet-500 border-2 border-slate-950 shadow-[3px_3px_0px_0px_#fcd34d] flex items-center justify-center text-white shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Garansi Refill 100%</h4>
                <p className="text-xs text-slate-400 mt-0.5">Isi ulang gratis jika terjadi penurunan.</p>
              </div>
            </div>

            <div className="flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-400 border-2 border-slate-950 shadow-[3px_3px_0px_0px_#ffffff] flex items-center justify-center text-slate-900 shrink-0">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h4 className="text-white font-bold text-sm">Support Ramah</h4>
                <p className="text-xs text-slate-400 mt-0.5">WhatsApp & Telegram siap membantu.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Main footer content */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Col 1: Brand */}
          <div className="space-y-4 md:col-span-1">
            <div className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border-2 border-slate-950 shadow-[3px_3px_0px_0px_#fcd34d]">
              <img src="/logo.png" alt="KingBuzzer" className="h-7 w-auto object-contain" />
            </div>
            <p className="text-xs text-slate-400 leading-relaxed">
              Social Media Marketing Panel #1 di Indonesia. Solusi terpercaya untuk menaikkan engagement akun media sosial Anda.
            </p>
          </div>

          {/* Col 2: Navigasi */}
          <div>
            <h5 className="text-amber-300 font-bold text-xs tracking-wider uppercase mb-4">Navigasi</h5>
            <ul className="space-y-2.5 text-xs">
              <li><Link to="/" className="hover:text-white transition-colors">Beranda</Link></li>
              <li><Link to="/catalog" className="hover:text-white transition-colors">Katalog Layanan</Link></li>
              <li><Link to="/track-order" className="hover:text-white transition-colors">Lacak Pesanan</Link></li>
              <li><Link to="/login" className="hover:text-white transition-colors">Masuk</Link></li>
              <li><Link to="/register" className="hover:text-white transition-colors">Daftar Akun</Link></li>
            </ul>
          </div>

          {/* Col 3: Layanan */}
          <div>
            <h5 className="text-amber-300 font-bold text-xs tracking-wider uppercase mb-4">Layanan</h5>
            <ul className="space-y-2.5 text-xs">
              <li><span className="text-slate-400">Instagram Followers &amp; Likes</span></li>
              <li><span className="text-slate-400">TikTok Views &amp; Followers</span></li>
              <li><span className="text-slate-400">YouTube Subscribers &amp; Watch Time</span></li>
              <li><span className="text-slate-400">Twitter (X) Followers</span></li>
              <li><span className="text-slate-400">Telegram Members</span></li>
            </ul>
          </div>

          {/* Col 4: Pembayaran */}
          <div className="space-y-3">
            <h5 className="text-amber-300 font-bold text-xs tracking-wider uppercase mb-4">Pembayaran</h5>
            <p className="text-xs text-slate-400">Deposit via Bank, QRIS, &amp; E-Wallet:</p>
            <div className="flex flex-wrap gap-1.5 pt-1">
              {['BCA', 'Mandiri', 'BRI', 'QRIS', 'DANA', 'GoPay'].map((m) => (
                <span key={m} className="px-2.5 py-1 rounded-lg bg-slate-800 border border-slate-700 text-[11px] font-bold text-slate-200">
                  {m}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom bar */}
        <div className="pt-8 mt-8 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400">
          <p>© {new Date().getFullYear()} KingBuzzer. Hak Cipta Dilindungi.</p>
          <div className="flex items-center gap-1">
            <span>Dibuat dengan</span>
            <Heart className="w-3.5 h-3.5 text-rose-500 fill-rose-500" />
            <span>untuk creator Indonesia</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
