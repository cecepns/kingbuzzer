import React, { useState, useEffect, useCallback } from 'react';
import Pagination from '@/components/common/Pagination';
import TableSkeleton from '@/components/common/TableSkeleton';
import EmptyState from '@/components/common/EmptyState';
import { request } from '@/utils/request';
import { API_ENDPOINTS } from '@/utils/endpoints';
import { formatRupiah, formatDate } from '@/utils/formatters';
import { Receipt, ArrowUpRight, ArrowDownLeft, Filter } from 'lucide-react';

export default function MutationsPage() {
  const [mutations, setMutations] = useState([]);
  const [typeFilter, setTypeFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const [totalItems, setTotalItems] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);

  const fetchMutations = useCallback(async () => {
    setLoading(true);
    try {
      const res = await request.get(API_ENDPOINTS.USER.BALANCE.MUTATIONS, {
        page: currentPage,
        limit,
        type: typeFilter,
      });

      if (res.success) {
        setMutations(res.data);
        setTotalItems(res.pagination.total);
        setTotalPages(res.pagination.totalPages);
      }
    } catch (err) {
      console.error('Fetch mutations error:', err);
    } finally {
      setLoading(false);
    }
  }, [typeFilter, currentPage, limit]);

  useEffect(() => {
    fetchMutations();
  }, [fetchMutations]);

  return (
    <div className="space-y-6 animate-fade-in-up">
      {/* Title */}
      <div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
          Mutasi Saldo
        </h1>
        <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
          Laporan pencatatan arus masuk dan keluar saldo pada akun Anda secara transparan.
        </p>
      </div>

      {/* Filter tabs */}
      <div className="neo-card-static p-4 flex flex-wrap items-center gap-2.5">
        <Filter className="w-4 h-4 text-slate-800 shrink-0" />
        <span className="text-xs font-extrabold text-slate-700 mr-1">Filter Jenis:</span>
        <div className="flex flex-wrap items-center gap-2">
          {[
            { label: 'Semua Mutasi', val: '' },
            { label: 'Pemasukan (+)', val: 'credit' },
            { label: 'Pengeluaran (-)', val: 'debit' },
          ].map((t) => {
            const active = typeFilter === t.val;
            return (
              <button
                key={t.val}
                type="button"
                onClick={() => {
                  setTypeFilter(t.val);
                  setCurrentPage(1);
                }}
                className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border-2 transition-all cursor-pointer ${
                  active
                    ? 'bg-violet-600 text-white border-slate-900 shadow-[2px_2px_0px_0px_#0f172a]'
                    : 'bg-white text-slate-700 border-slate-900 hover:bg-amber-100'
                }`}
              >
                {t.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mutations Table */}
      <div className="neo-card-static overflow-hidden">
        {loading ? (
          <TableSkeleton rows={8} cols={6} />
        ) : mutations.length === 0 ? (
          <EmptyState
            icon={Receipt}
            title="Belum Ada Catatan Mutasi"
            description="Riwayat penambahan atau pengurangan saldo akan tercatat di sini."
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm text-slate-700">
                <thead className="bg-amber-100 text-[11px] font-extrabold text-slate-900 uppercase tracking-wider border-b-2 border-slate-900">
                  <tr>
                    <th className="py-3.5 px-4 w-36">Waktu</th>
                    <th className="py-3.5 px-4 w-28">Tipe</th>
                    <th className="py-3.5 px-4 w-28">Saldo Awal</th>
                    <th className="py-3.5 px-4 w-28">Nominal</th>
                    <th className="py-3.5 px-4 w-28">Saldo Akhir</th>
                    <th className="py-3.5 px-4">Deskripsi / Keterangan</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-xs">
                  {mutations.map((m) => {
                    const isCredit = m.type === 'credit';
                    return (
                      <tr key={m.id} className="hover:bg-amber-50/50 transition-colors">
                        <td className="py-3.5 px-4 text-slate-500 font-medium whitespace-nowrap">
                          {formatDate(m.created_at)}
                        </td>
                        <td className="py-3.5 px-4 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-extrabold border-2 border-slate-900 ${
                              isCredit
                                ? 'bg-emerald-200 text-emerald-950'
                                : 'bg-rose-200 text-rose-950'
                            }`}
                          >
                            {isCredit ? <ArrowDownLeft className="w-3 h-3" /> : <ArrowUpRight className="w-3 h-3" />}
                            <span>{isCredit ? 'Pemasukan' : 'Pengeluaran'}</span>
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-medium text-slate-600 whitespace-nowrap">
                          {formatRupiah(m.balance_before)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-black whitespace-nowrap">
                          <span className={isCredit ? 'text-emerald-700' : 'text-rose-700'}>
                            {isCredit ? '+' : '-'} {formatRupiah(m.amount)}
                          </span>
                        </td>
                        <td className="py-3.5 px-4 font-mono font-black text-slate-900 whitespace-nowrap">
                          {formatRupiah(m.balance_after)}
                        </td>
                        <td className="py-3.5 px-4 font-medium text-slate-900">
                          {m.description}
                        </td>
                      </tr>
                    );
                  })}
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
    </div>
  );
}
