import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { finance, Transaction } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Edit2, Trash2, ArrowUpRight, ArrowDownRight, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';

export default function Finance() {
  const queryClient = useQueryClient();
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Partial<Transaction> | null>(null);

  const { data: summary, isLoading: loadingSummary } = useQuery({
    queryKey: ['finance', 'summary'],
    queryFn: () => finance.summary(),
  });

  const { data: transactions, isLoading: loadingTx } = useQuery({
    queryKey: ['finance', 'transactions'],
    queryFn: () => finance.transactions(),
  });

  const createMut = useMutation({
    mutationFn: finance.create,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setIsFormOpen(false);
      setEditingTx(null);
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Transaction> }) => finance.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setIsFormOpen(false);
      setEditingTx(null);
    },
  });

  const deleteMut = useMutation({
    mutationFn: finance.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['finance'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const handleSave = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const data: Partial<Transaction> = {
      date: fd.get('date') as string,
      description: fd.get('description') as string,
      amount: parseFloat(fd.get('amount') as string),
      category: fd.get('category') as string,
      type: fd.get('type') as 'income' | 'expense',
      notes: fd.get('notes') as string || null,
    };
    if (editingTx?.id) {
      updateMut.mutate({ id: editingTx.id, data });
    } else {
      createMut.mutate(data);
    }
  };

  const openEdit = (tx: Transaction) => { setEditingTx(tx); setIsFormOpen(true); };

  if (loadingSummary || loadingTx) {
    return (
      <div className="space-y-5 pb-12 animate-pulse">
        <div className="h-8 w-32 bg-white/[0.04] rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1,2,3].map(i => <div key={i} className="h-24 bg-white/[0.04] rounded-2xl" />)}
        </div>
        <div className="h-[360px] bg-white/[0.04] rounded-2xl" />
      </div>
    );
  }
  if (!summary || !transactions) return null;

  const chartData = summary.monthly.map(m => {
    const [y, mo] = m.month.split('-');
    return {
      ...m,
      label: new Date(Number(y), Number(mo)-1, 1).toLocaleDateString('en-GB', { month: 'short' }),
    };
  });

  return (
    <div className="space-y-6 pb-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Financials</h1>
          <p className="text-xs text-zinc-600 mt-0.5">Income, expenses, and cashflow</p>
        </div>
        <Button onClick={() => { setEditingTx(null); setIsFormOpen(true); }} className="gap-1.5 h-9 text-sm">
          <Plus className="w-4 h-4" strokeWidth={2} />New Transaction
        </Button>
      </div>

      {/* Summary cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { label: 'Total Income', value: summary.totals.total_income, accent: 'emerald' },
          { label: 'Total Expenses', value: summary.totals.total_expenses, accent: 'rose' },
          { label: 'Net Cashflow', value: summary.totals.net, accent: summary.totals.net >= 0 ? 'emerald' : 'rose' },
        ].map(({ label, value, accent }) => (
          <div key={label} className={`rounded-2xl p-5 border ${
            accent === 'emerald' ? 'bg-emerald-500/[0.04] border-emerald-500/15'
            : accent === 'rose' ? 'bg-rose-500/[0.04] border-rose-500/15'
            : 'bg-white/[0.025] border-white/[0.06]'
          }`}>
            <div className="text-[10px] font-semibold tracking-[0.13em] uppercase text-zinc-500 mb-3">{label}</div>
            <div className="flex items-end gap-2">
              <span className="text-2xl font-bold text-white tabular-nums">
                £{Math.abs(value).toLocaleString()}
              </span>
              {label === 'Net Cashflow' && (
                value >= 0
                  ? <ArrowUpRight className="w-5 h-5 text-emerald-400 mb-0.5" strokeWidth={2} />
                  : <ArrowDownRight className="w-5 h-5 text-rose-400 mb-0.5" strokeWidth={2} />
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Chart */}
      <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-5">
        <h2 className="text-sm font-semibold text-zinc-300 mb-1">Cashflow Overview</h2>
        <p className="text-xs text-zinc-600 mb-5">Monthly income vs expenses</p>
        <ResponsiveContainer width="100%" height={260}>
          <BarChart data={chartData} margin={{ top: 0, right: 0, left: -10, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#52525b' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: '#52525b' }} axisLine={false} tickLine={false} tickFormatter={v => `£${(v/1000).toFixed(0)}k`} />
            <Tooltip
              cursor={{ fill: 'rgba(255,255,255,0.03)' }}
              contentStyle={{ backgroundColor: 'hsl(240,5%,8%)', border: '1px solid rgba(255,255,255,0.08)', borderRadius: '12px', fontSize: 12 }}
            />
            <Bar dataKey="income" name="Income" fill="#818cf8" radius={[4,4,0,0]} maxBarSize={36} />
            <Bar dataKey="expenses" name="Expenses" fill="rgba(251,113,133,0.5)" radius={[4,4,0,0]} maxBarSize={36} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Transactions table */}
      <div>
        <h2 className="text-sm font-semibold text-zinc-300 mb-3">All Transactions</h2>
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-white/[0.04]">
                  {['Date','Description','Category','Amount',''].map(h => (
                    <th key={h} className={`px-5 py-3.5 text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-600 ${h === 'Amount' ? 'text-right' : h === '' ? 'text-right' : 'text-left'}`}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-white/[0.03]">
                {transactions.map(tx => (
                  <tr key={tx.id} className="hover:bg-white/[0.02] transition-colors group">
                    <td className="px-5 py-3.5 text-zinc-500 text-[13px] whitespace-nowrap">
                      {new Date(tx.date + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}
                    </td>
                    <td className="px-5 py-3.5 font-medium text-zinc-200 text-[13px]">{tx.description}</td>
                    <td className="px-5 py-3.5">
                      <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-1 rounded-lg bg-white/[0.04] text-zinc-500 border border-white/[0.06]">
                        {tx.category}
                      </span>
                    </td>
                    <td className={`px-5 py-3.5 text-right font-semibold tabular-nums text-[13px] ${tx.type === 'income' ? 'text-emerald-400' : 'text-zinc-400'}`}>
                      {tx.type === 'income' ? '+' : '−'}£{tx.amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </td>
                    <td className="px-5 py-3.5 text-right">
                      <div className="flex items-center justify-end gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button onClick={() => openEdit(tx)} className="p-1.5 text-zinc-600 hover:text-indigo-400 hover:bg-indigo-500/10 rounded-lg transition-colors">
                          <Edit2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                        <button onClick={() => deleteMut.mutate(tx.id)} className="p-1.5 text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 rounded-lg transition-colors">
                          <Trash2 className="w-3.5 h-3.5" strokeWidth={1.75} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {transactions.length === 0 && (
            <div className="py-16 text-center text-zinc-600 text-sm">No transactions yet. Add your first entry above.</div>
          )}
        </div>
      </div>

      {/* Slide-out form */}
      <AnimatePresence>
        {isFormOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm"
              onClick={() => setIsFormOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, x: '100%' }} animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: '100%' }}
              transition={{ type: 'spring', damping: 30, stiffness: 250 }}
              className="fixed inset-y-0 right-0 z-50 w-full max-w-sm bg-[hsl(240,5%,5%)] border-l border-white/[0.06] shadow-2xl flex flex-col"
            >
              <div className="flex items-center justify-between px-6 py-5 border-b border-white/[0.04] flex-shrink-0">
                <h2 className="text-base font-bold text-white">{editingTx ? 'Edit Transaction' : 'New Transaction'}</h2>
                <button onClick={() => setIsFormOpen(false)} className="p-2 rounded-xl text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.05] transition-colors">
                  <X className="w-5 h-5" strokeWidth={1.75} />
                </button>
              </div>

              <form onSubmit={handleSave} className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Type</label>
                  <select name="type" defaultValue={editingTx?.type || 'expense'}
                    className="w-full h-9 bg-white/[0.03] border border-white/[0.08] rounded-xl px-3 text-sm text-zinc-200 focus:outline-none focus:ring-2 focus:ring-indigo-500/25">
                    <option value="expense" className="bg-zinc-900">Expense</option>
                    <option value="income" className="bg-zinc-900">Income</option>
                  </select>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Date</label>
                  <Input name="date" type="date" required defaultValue={editingTx?.date?.split('T')[0] || new Date().toISOString().split('T')[0]}
                    className="bg-white/[0.03] border-white/[0.08] text-zinc-200 h-9" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Description</label>
                  <Input name="description" required placeholder="e.g. Table booking — Rafael's" defaultValue={editingTx?.description}
                    className="bg-white/[0.03] border-white/[0.08] text-zinc-200 placeholder:text-zinc-700 h-9" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Amount (£)</label>
                  <Input name="amount" type="number" step="0.01" min="0" required placeholder="0.00" defaultValue={editingTx?.amount}
                    className="bg-white/[0.03] border-white/[0.08] text-zinc-200 placeholder:text-zinc-700 h-9" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Category</label>
                  <Input name="category" required placeholder="e.g. Food & Beverage" defaultValue={editingTx?.category}
                    className="bg-white/[0.03] border-white/[0.08] text-zinc-200 placeholder:text-zinc-700 h-9" />
                </div>
                <div className="space-y-1.5">
                  <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Notes</label>
                  <textarea name="notes" rows={3}
                    className="w-full bg-white/[0.03] border border-white/[0.08] rounded-xl px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 resize-none"
                    placeholder="Optional notes…" defaultValue={editingTx?.notes ?? ''} />
                </div>

                <div className="flex gap-3 pt-2">
                  <Button type="button" variant="outline" className="flex-1 border-white/[0.08] text-zinc-400" onClick={() => setIsFormOpen(false)}>Cancel</Button>
                  <Button type="submit" className="flex-1" disabled={createMut.isPending || updateMut.isPending}>
                    {createMut.isPending || updateMut.isPending ? 'Saving…' : 'Save'}
                  </Button>
                </div>
              </form>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
