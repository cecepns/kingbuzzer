import React from 'react';
import Modal from './Modal';
import { AlertTriangle } from 'lucide-react';

export default function ConfirmModal({
  isOpen,
  onClose,
  onConfirm,
  title = 'Konfirmasi Tindakan',
  message = 'Apakah Anda yakin ingin melanjutkan tindakan ini?',
  confirmText = 'Ya, Lanjutkan',
  cancelText = 'Batal',
  isDanger = true,
  isLoading = false,
}) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} title={title} size="sm">
      <div className="flex items-start gap-4">
        <div
          className={`p-3 rounded-xl flex-shrink-0 border-2 border-slate-900 shadow-[2px_2px_0px_0px_#0f172a] ${
            isDanger ? 'bg-rose-200 text-rose-800' : 'bg-amber-300 text-slate-900'
          }`}
        >
          <AlertTriangle className="w-6 h-6" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-medium text-slate-700 leading-relaxed">{message}</p>
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 pt-4 border-t-2 border-slate-100 mt-6">
        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="neo-btn px-4 py-2 text-sm font-bold text-slate-800 bg-white hover:bg-slate-100 rounded-xl disabled:opacity-50 cursor-pointer"
        >
          {cancelText}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={isLoading}
          className={`neo-btn px-4 py-2 text-sm font-extrabold rounded-xl text-white disabled:opacity-50 cursor-pointer ${
            isDanger
              ? 'bg-rose-600 hover:bg-rose-700'
              : 'bg-violet-600 hover:bg-violet-700'
          }`}
        >
          {isLoading ? 'Memproses...' : confirmText}
        </button>
      </div>
    </Modal>
  );
}
