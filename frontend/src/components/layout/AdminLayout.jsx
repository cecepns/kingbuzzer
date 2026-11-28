import React, { useState } from 'react';
import { Link, useLocation, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import ConfirmModal from '@/components/common/ConfirmModal';
import {
  ShieldAlert,
  Layers,
  ShoppingBag,
  CreditCard,
  Users,
  Settings,
  LogOut,
  Menu,
  X,
  ExternalLink,
} from 'lucide-react';

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const menuItems = [
    { name: 'Dashboard Admin', path: '/admin', icon: ShieldAlert, exact: true },
    { name: 'Kelola Layanan', path: '/admin/services', icon: Layers },
    { name: 'Kelola Pesanan', path: '/admin/orders', icon: ShoppingBag },
    { name: 'Kelola Deposit', path: '/admin/deposits', icon: CreditCard },
    { name: 'Kelola Pengguna', path: '/admin/users', icon: Users },
    { name: 'Pengaturan & API', path: '/admin/settings', icon: Settings },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const isActive = (item) => {
    if (item.exact) return location.pathname === item.path;
    return location.pathname.startsWith(item.path);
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

      {/* Admin Sidebar Navigation */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-white border-r-2 border-slate-900 flex flex-col transition-transform duration-300 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Admin Brand header — only logo */}
        <div className="h-16 flex items-center justify-between px-5 border-b-2 border-slate-900 bg-white">
          <Link to="/admin" className="flex items-center gap-2">
            <img src="/logo.png" alt="KingBuzzer" className="h-8 w-auto object-contain" />
            <span className="px-2 py-0.5 text-[10px] font-black uppercase bg-amber-300 text-slate-900 border-2 border-slate-900 rounded-md -rotate-2">
              ADMIN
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

        {/* Admin Badge */}
        <div className="px-4 py-3.5 border-b-2 border-slate-900 bg-amber-50">
          <div className="flex items-center justify-between text-xs">
            <span className="text-slate-600 font-bold">Mode:</span>
            <span className="px-2 py-0.5 rounded-md font-black bg-violet-600 text-white border border-slate-900 uppercase text-[10px]">
              SUPER ADMIN
            </span>
          </div>
          <p className="text-xs font-extrabold text-slate-900 mt-1.5 truncate">
            {user?.username} ({user?.name})
          </p>
        </div>

        {/* Navigation items */}
        <div className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto">
          {menuItems.map((item) => {
            const active = isActive(item);
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => setSidebarOpen(false)}
                className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold border-2 transition-all ${
                  active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[3px_3px_0px_0px_#0f172a]'
                    : 'text-slate-700 border-transparent hover:text-slate-900 hover:bg-amber-100/80 hover:border-slate-900'
                }`}
              >
                <item.icon className={`w-4 h-4 ${active ? 'text-white' : 'text-slate-600'}`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </div>

        {/* Bottom links */}
        <div className="p-3 border-t-2 border-slate-900 space-y-1.5 bg-[#FFFDF7]">
          <Link
            to="/"
            target="_blank"
            className="flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-bold text-slate-700 hover:text-slate-900 hover:bg-amber-100 border-2 border-transparent hover:border-slate-900 transition-all"
          >
            <ExternalLink className="w-4 h-4 text-slate-600" />
            <span>Lihat Website Publik</span>
          </Link>
          <button
            type="button"
            onClick={() => setLogoutModalOpen(true)}
            className="w-full flex items-center gap-3 px-3.5 py-2 rounded-xl text-xs font-bold text-rose-700 hover:bg-rose-100 border-2 border-transparent hover:border-slate-900 transition-all cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Keluar Admin</span>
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
            <span className="text-xs sm:text-sm font-black text-slate-900 tracking-tight">
              Admin Control Center
            </span>
          </div>

          <div className="flex items-center gap-3">
            <span className="px-2.5 py-1 rounded-lg bg-amber-100 border-2 border-slate-900 text-xs font-extrabold text-slate-900 hidden sm:inline-block">
              @{user?.username}
            </span>
          </div>
        </header>

        {/* Nested Page Content */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>

      <ConfirmModal
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={() => {
          setLogoutModalOpen(false);
          handleLogout();
        }}
        title="Konfirmasi Keluar Admin"
        message="Apakah Anda yakin ingin keluar dari sesi Admin Control Center?"
        confirmText="Ya, Keluar"
        isDanger={true}
      />
    </div>
  );
}
