import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import ConfirmModal from '@/components/common/ConfirmModal';
import FloatingWhatsApp from '@/components/common/FloatingWhatsApp';
import { formatRupiah } from '@/utils/formatters';
import {
  LayoutDashboard,
  ShoppingCart,
  History,
  Wallet,
  Receipt,
  User,
  LogOut,
  Menu,
  X,
  ExternalLink,
  PlusCircle,
} from 'lucide-react';

export default function UserLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    { name: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, exact: true },
    { name: 'Pesan Baru', path: '/dashboard/order', icon: ShoppingCart, highlight: true },
    { name: 'Riwayat Pesanan', path: '/dashboard/orders', icon: History },
    { name: 'Top Up / Deposit', path: '/dashboard/deposit', icon: Wallet },
    { name: 'Mutasi Saldo', path: '/dashboard/mutations', icon: Receipt },
    { name: 'Edit Profil', path: '/dashboard/profile', icon: User },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (item) => {
    if (item.exact) return location.pathname === item.path;
    return location.pathname === item.path || location.pathname.startsWith(`${item.path}/`);
  };

  return (
    <div className="min-h-screen bg-dot-grid text-slate-900 flex flex-col md:flex-row">
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs md:hidden transition-opacity"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      {/* Sidebar Navigation */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r-2 border-slate-900 flex flex-col transition-transform duration-300 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header — only logo image */}
        <div className="h-16 flex items-center justify-between px-5 border-b-2 border-slate-900 bg-white">
          <Link to="/" className="flex items-center gap-2">
            <img src="/logo.png" alt="KingBuzzer" className="h-8 w-auto object-contain" />
            <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-amber-300 text-slate-900 border-2 border-slate-900 rounded-md -rotate-2">
              PANEL
            </span>
          </Link>
          <button
            type="button"
            onClick={() => setSidebarOpen(false)}
            className="md:hidden p-1.5 text-slate-900 bg-amber-200 border-2 border-slate-900 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Saldo widget in sidebar */}
        <div className="p-4 mx-3.5 my-4 rounded-2xl bg-amber-100 border-2 border-slate-900 shadow-[3px_3px_0px_0px_#0f172a]">
          <div className="flex items-center justify-between text-xs text-slate-700 font-bold mb-1">
            <span>Saldo Tersedia</span>
            <Link
              to="/dashboard/deposit"
              onClick={() => setSidebarOpen(false)}
              className="text-violet-700 hover:underline flex items-center gap-0.5 text-[11px] font-extrabold"
            >
              <PlusCircle className="w-3 h-3" /> Top Up
            </Link>
          </div>
          <div className="text-xl font-black text-slate-900 tracking-tight">
            {formatRupiah(user?.balance || 0)}
          </div>
        </div>

        {/* Navigation items */}
        <div className="flex-1 px-3 py-1 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border-2 transition-all ${
                  active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[3px_3px_0px_0px_#0f172a]'
                    : 'text-slate-700 border-transparent hover:text-slate-900 hover:bg-amber-100/80 hover:border-slate-900'
                }`}
              >
                <div className="flex items-center gap-3">
                  <item.icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-600'}`} />
                  <span>{item.name}</span>
                </div>
                {item.highlight && !active && (
                  <span className="px-1.5 py-0.5 text-[10px] font-black rounded-md bg-amber-300 text-slate-900 border border-slate-900">
                    Order
                  </span>
                )}
              </Link>
            );
          })}
        </div>

        {/* Bottom links */}
        <div className="p-3 border-t-2 border-slate-900 space-y-1.5 bg-[#FFFDF7]">
          <Link
            to="/catalog"
            target="_blank"
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-amber-100 border-2 border-transparent hover:border-slate-900 transition-all"
          >
            <ExternalLink className="w-4 h-4 text-slate-600" />
            <span>Katalog Layanan</span>
          </Link>
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-100 border-2 border-transparent hover:border-slate-900 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Akun</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col md:pl-64 min-w-0">
        {/* Top Header Bar */}
        <header className="sticky top-0 z-30 h-16 bg-white border-b-2 border-slate-900 px-4 sm:px-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSidebarOpen(true)}
              className="md:hidden p-2 text-slate-900 bg-amber-300 border-2 border-slate-900 rounded-xl shadow-[2px_2px_0px_0px_#0f172a]"
            >
              <Menu className="w-5 h-5" />
            </button>
            <span className="text-xs sm:text-sm font-bold text-slate-600 hidden sm:inline">
              Halo, <span className="text-slate-900 font-black">{user?.name || user?.username}</span>!
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Quick Topup Button */}
            <Link
              to="/dashboard/deposit"
              className="neo-btn flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-amber-300 hover:bg-amber-400 text-slate-900 text-xs font-extrabold"
            >
              <Wallet className="w-3.5 h-3.5 text-slate-900" />
              <span>{formatRupiah(user?.balance || 0)}</span>
            </Link>

            {/* Profile Avatar */}
            <Link
              to="/dashboard/profile"
              className="w-9 h-9 rounded-xl bg-violet-600 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] flex items-center justify-center font-black text-xs text-white hover:bg-violet-700 transition-all"
              title="Edit Profil"
            >
              {(user?.name || user?.username || 'U').charAt(0).toUpperCase()}
            </Link>
          </div>
        </header>

        {/* Dynamic Nested Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 sm:pb-24 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <FloatingWhatsApp
        message={`Halo Admin KingBuzzer, saya butuh bantuan terkait akun saya (${user?.username || 'customer'}).`}
      />

      <ConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={() => {
          setLogoutModalOpen(false);
          handleLogout();
        }}
        title="Konfirmasi Keluar Akun"
        message="Apakah Anda yakin ingin keluar dari akun KingBuzzer Anda?"
        confirmText="Ya, Keluar"
        isDanger={true}
      />
    </div>
  );
}
