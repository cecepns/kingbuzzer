import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { formatRupiah } from '@/utils/formatters';
import {
  Menu,
  X,
  Search,
  Wallet,
  LayoutDashboard,
  ShieldCheck,
  LogIn,
  UserPlus,
} from 'lucide-react';

export default function Navbar() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user, isAuthenticated, isAdmin } = useAuth();
  const location = useLocation();

  const navLinks = [
    { name: 'Beranda', path: '/' },
    { name: 'Katalog Layanan', path: '/catalog', badge: 'HOT' },
    { name: 'Lacak Order', path: '/track-order' },
  ];

  const isActive = (path) => location.pathname === path;

  return (
    <header className="sticky top-0 z-40 w-full bg-white border-b-2 border-slate-900">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Logo — matching Footer badge style */}
        <Link to="/" className="flex items-center shrink-0 gap-2.5 group">
          <div className="inline-flex items-center gap-2 bg-white px-3 py-1.5 rounded-xl border-2 border-slate-950 shadow-[3px_3px_0px_0px_#fcd34d] transition-transform group-hover:-translate-y-0.5">
            <img src="/logo.png" alt="KingBuzzer" className="h-7 w-auto object-contain" />
          </div>
          <span className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider bg-amber-300 text-slate-900 border-2 border-slate-900 rounded-md -rotate-2 shadow-[2px_2px_0px_0px_#0f172a]">
            SMM
          </span>
        </Link>

        {/* Desktop Navigation Links */}
        <nav className="hidden md:flex items-center gap-2 ml-4">
          {navLinks.map((link) => {
            const active = isActive(link.path);
            return (
              <Link
                key={link.path}
                to={link.path}
                className={`relative px-4 py-1.5 rounded-xl text-sm font-bold transition-all ${
                  active
                    ? 'bg-slate-900 text-white shadow-[2px_2px_0px_0px_#7c3aed]'
                    : 'text-slate-700 hover:text-slate-900 hover:bg-amber-100/80'
                }`}
              >
                {link.name}
                {link.badge && (
                  <span className="absolute -top-2 -right-2 px-1.5 py-0.5 text-[9px] font-black uppercase bg-rose-500 text-white border border-slate-900 rounded-full rotate-6 leading-none">
                    {link.badge}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="flex-1" />

        {/* Right CTA Actions */}
        <div className="hidden md:flex items-center gap-3">
          <Link
            to="/catalog"
            aria-label="Cari Layanan"
            title="Cari Layanan"
            className="w-10 h-10 rounded-full bg-white border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] hover:-translate-y-0.5 hover:bg-amber-100 transition-all flex items-center justify-center text-slate-900"
          >
            <Search className="w-4 h-4 stroke-[2.5]" />
          </Link>

          {isAuthenticated ? (
            <div className="flex items-center gap-2.5">
              <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-amber-100 border-2 border-slate-900 text-xs shadow-[2px_2px_0px_0px_#0f172a]">
                <Wallet className="w-3.5 h-3.5 text-slate-900" />
                <span className="font-extrabold text-slate-900">{formatRupiah(user?.balance || 0)}</span>
              </div>

              <Link
                to={isAdmin ? '/admin' : '/dashboard'}
                className="neo-btn flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-bold bg-violet-600 hover:bg-violet-700 text-white"
              >
                {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <LayoutDashboard className="w-4 h-4" />}
                {isAdmin ? 'Admin Panel' : 'Dashboard'}
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <Link
                to="/register"
                className="neo-btn px-4 py-2 rounded-xl text-sm font-bold bg-white hover:bg-amber-100 text-slate-900"
              >
                Daftar
              </Link>
              <Link
                to="/login"
                className="neo-btn px-5 py-2 rounded-xl text-sm font-bold bg-violet-600 hover:bg-violet-700 text-white flex items-center gap-1.5"
              >
                <LogIn className="w-4 h-4" />
                Masuk
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Menu Toggle Button */}
        <button
          type="button"
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 text-slate-900 bg-amber-300 border-2 border-slate-900 rounded-xl shadow-[2px_2px_0px_0px_#0f172a]"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileOpen && (
        <div className="md:hidden border-t-2 border-slate-900 bg-[#FFFDF7] px-4 pt-3 pb-5 space-y-3">
          <div className="space-y-1.5">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.path}
                  to={link.path}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-bold border-2 transition-all ${
                    active
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-800 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                  }`}
                >
                  <span>{link.name}</span>
                  {link.badge && (
                    <span className="px-2 py-0.5 text-[10px] font-black bg-rose-500 text-white rounded-full border border-slate-900">
                      {link.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>

          <div className="pt-3 border-t-2 border-slate-200">
            {isAuthenticated ? (
              <div className="space-y-2.5">
                <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-amber-100 border-2 border-slate-900 text-xs">
                  <div className="flex items-center gap-2">
                    <Wallet className="w-4 h-4 text-slate-900" />
                    <span className="font-semibold text-slate-700">Saldo Akun</span>
                  </div>
                  <span className="font-extrabold text-slate-900">{formatRupiah(user?.balance || 0)}</span>
                </div>
                <Link
                  to={isAdmin ? '/admin' : '/dashboard'}
                  onClick={() => setMobileOpen(false)}
                  className="neo-btn w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold bg-violet-600 text-white"
                >
                  {isAdmin ? <ShieldCheck className="w-4 h-4" /> : <LayoutDashboard className="w-4 h-4" />}
                  {isAdmin ? 'Masuk Admin Panel' : 'Masuk Dashboard'}
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  to="/login"
                  onClick={() => setMobileOpen(false)}
                  className="neo-btn flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold text-slate-900 bg-white"
                >
                  <LogIn className="w-4 h-4" />
                  Masuk
                </Link>
                <Link
                  to="/register"
                  onClick={() => setMobileOpen(false)}
                  className="neo-btn flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-bold bg-violet-600 text-white"
                >
                  <UserPlus className="w-4 h-4" />
                  Daftar
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
