import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { shares, Share } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, Edit2, Trash2, X, Building2, TrendingUp, TrendingDown,
  Calendar, FileText, Users, CheckCircle2, Target,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// ─── Utils ────────────────────────────────────────────────────────────────────

function fmt(n: number | null | undefined, compact = false) {
  if (n == null) return '—';
  if (compact) {
    if (Math.abs(n) >= 1_000_000) return `£${(n/1_000_000).toFixed(1)}M`;
    if (Math.abs(n) >= 1_000) return `£${(n/1_000).toFixed(0)}k`;
    return `£${Math.round(n)}`;
  }
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n);
}

function pct(n: number | null | undefined) {
  if (n == null) return '—';
  return `${n.toFixed(1)}%`;
}

// ─── Progress Bar ─────────────────────────────────────────────────────────────

function OwnershipProgress({ current, target }: { current: number; target: number | null }) {
  const max = Math.max(target ?? 100, 100);
  const progress = Math.min((current / max) * 100, 100);
  const targetPos = target ? Math.min((target / max) * 100, 100) : null;

  return (
    <div className="relative">
      {/* Track */}
      <div className="h-3 bg-white/[0.05] rounded-full overflow-hidden relative">
        {/* Fill */}
        <motion.div
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ duration: 1, ease: [0.22, 1, 0.36, 1] }}
          className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-indigo-400 relative"
        >
          <div className="absolute inset-0 bg-gradient-to-b from-white/20 to-transparent rounded-full" />
        </motion.div>

        {/* Target marker */}
        {targetPos && (
          <div
            className="absolute top-0 bottom-0 w-0.5 bg-white/30"
            style={{ left: `${targetPos}%` }}
          />
        )}
      </div>

      {/* Labels */}
      <div className="flex justify-between mt-2 text-[11px]">
        <span className="font-bold text-indigo-400">{pct(current)}</span>
        {target && <span className="text-zinc-500">Target: {pct(target)}</span>}
      </div>
    </div>
  );
}

// ─── Share Detail ─────────────────────────────────────────────────────────────

type DetailTab = 'overview' | 'meetings' | 'documents' | 'notes';

function ShareDetail({ share, onEdit, onDelete }: {
  share: Share;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [tab, setTab] = useState<DetailTab>('overview');

  const TABS: { id: DetailTab; label: string; icon: React.ElementType }[] = [
    { id: 'overview',   label: 'Overview',  icon: Target },
    { id: 'meetings',   label: 'Meetings',  icon: Users },
    { id: 'documents',  label: 'Documents', icon: FileText },
    { id: 'notes',      label: 'Notes',     icon: FileText },
  ];

  const monthlyEquity = share.company_valuation && share.monthly_payment
    ? (share.monthly_payment / share.company_valuation) * 100 : null;

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-white/[0.04] flex-shrink-0">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center flex-shrink-0">
            <Building2 className="w-5 h-5 text-indigo-400" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">{share.company}</h2>
            <p className="text-xs text-zinc-500 mt-0.5">
              {share.sector && `${share.sector} · `}Ownership Journey
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button onClick={onEdit} className="p-2 rounded-xl text-zinc-500 hover:text-zinc-200 hover:bg-white/[0.05] transition-colors">
            <Edit2 className="w-4 h-4" strokeWidth={1.75} />
          </button>
          <button onClick={onDelete} className="p-2 rounded-xl text-zinc-500 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Ownership Progress */}
      {share.ownership_pct != null && (
        <div className="px-6 py-5 border-b border-white/[0.04] flex-shrink-0">
          <div className="flex items-center justify-between mb-3">
            <span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-zinc-500">Ownership Progress</span>
            {share.target_ownership_pct && (
              <span className="text-[10px] text-zinc-600">
                {((share.ownership_pct / share.target_ownership_pct) * 100).toFixed(0)}% of target achieved
              </span>
            )}
          </div>
          <OwnershipProgress current={share.ownership_pct} target={share.target_ownership_pct} />
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-0.5 px-6 pt-4 pb-0 flex-shrink-0 border-b border-white/[0.04]">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-t-lg text-[12px] font-medium transition-colors
              ${tab === id
                ? 'text-white border-b-2 border-indigo-400 -mb-px'
                : 'text-zinc-500 hover:text-zinc-300'}`}
          >
            <Icon className="w-3.5 h-3.5" strokeWidth={1.75} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="flex-1 overflow-y-auto px-6 py-5 min-h-0">
        {tab === 'overview' && (
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: 'Company Valuation', value: fmt(share.company_valuation), sub: 'Total business value', highlight: true },
              { label: 'Purchase Price', value: fmt(share.purchase_price), sub: 'Total acquisition cost', highlight: false },
              { label: 'Monthly Payment', value: fmt(share.monthly_payment), sub: 'Instalment amount', highlight: false },
              { label: 'Monthly Equity', value: monthlyEquity ? `${monthlyEquity.toFixed(3)}%` : '—', sub: 'Equity per payment', highlight: false },
              { label: 'Timeline', value: share.timeline_months ? `${share.timeline_months}mo` : '—', sub: 'Total duration', highlight: false },
              { label: 'Current Ownership', value: pct(share.ownership_pct), sub: 'Your stake today', highlight: true },
            ].map(({ label, value, sub, highlight }) => (
              <div key={label} className={`rounded-xl p-4 border ${
                highlight ? 'bg-indigo-500/[0.06] border-indigo-500/15' : 'bg-white/[0.025] border-white/[0.06]'
              }`}>
                <div className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-500 mb-2">{label}</div>
                <div className="text-xl font-bold text-white tabular-nums">{value}</div>
                <div className="text-[11px] text-zinc-600 mt-1">{sub}</div>
              </div>
            ))}

            {/* Instalment Plan */}
            {share.installment_plan && (
              <div className="col-span-2 rounded-xl p-4 bg-white/[0.025] border border-white/[0.06]">
                <div className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-500 mb-2">Instalment Plan</div>
                <p className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap">{share.installment_plan}</p>
              </div>
            )}

            {/* Timeline visualization */}
            {share.timeline_months && share.ownership_pct != null && share.target_ownership_pct != null && (
              <div className="col-span-2 rounded-xl p-4 bg-white/[0.025] border border-white/[0.06]">
                <div className="flex items-center justify-between mb-3">
                  <div className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-500">Timeline to Target</div>
                  <div className="flex items-center gap-1.5 text-xs text-emerald-400 font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5" strokeWidth={2} />
                    <span>On track</span>
                  </div>
                </div>
                <div className="flex items-center gap-3 text-xs text-zinc-500">
                  <Calendar className="w-3.5 h-3.5 flex-shrink-0 text-zinc-600" strokeWidth={1.75} />
                  <span>
                    {share.monthly_payment
                      ? `At ${fmt(share.monthly_payment, true)}/month, you'll reach ${pct(share.target_ownership_pct)} in approximately ${share.timeline_months} months`
                      : `${share.timeline_months}-month acquisition plan`}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {tab === 'meetings' && (
          <div>
            {share.meetings ? (
              <pre className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap font-sans">{share.meetings}</pre>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <Users className="w-6 h-6 text-zinc-700 mb-3" strokeWidth={1.5} />
                <p className="text-sm text-zinc-500 font-medium">No meetings recorded</p>
                <p className="text-xs text-zinc-600 mt-1">Edit this entry to add meeting notes</p>
              </div>
            )}
          </div>
        )}

        {tab === 'documents' && (
          <div>
            {share.documents ? (
              <pre className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap font-sans">{share.documents}</pre>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText className="w-6 h-6 text-zinc-700 mb-3" strokeWidth={1.5} />
                <p className="text-sm text-zinc-500 font-medium">No documents linked</p>
                <p className="text-xs text-zinc-600 mt-1">Add document references, links, or notes here</p>
              </div>
            )}
          </div>
        )}

        {tab === 'notes' && (
          <div>
            {share.notes ? (
              <pre className="text-sm text-zinc-300 leading-relaxed whitespace-pre-wrap font-sans">{share.notes}</pre>
            ) : (
              <div className="flex flex-col items-center justify-center py-16 text-center">
                <FileText className="w-6 h-6 text-zinc-700 mb-3" strokeWidth={1.5} />
                <p className="text-sm text-zinc-500 font-medium">No notes yet</p>
                <p className="text-xs text-zinc-600 mt-1">Add your thoughts, thesis, or observations</p>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Share Form ───────────────────────────────────────────────────────────────

function ShareForm({ initial, onSave, onClose, isSaving }: {
  initial: Partial<Share>; onSave: (d: Partial<Share>) => void;
  onClose: () => void; isSaving: boolean;
}) {
  const [form, setForm] = useState<Partial<Share>>(initial);
  const set = (k: keyof Share, v: any) => setForm(p => ({ ...p, [k]: v }));

  const Field = ({ label, name, type = 'text', placeholder }: { label: string; name: keyof Share; type?: string; placeholder?: string }) => (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">{label}</label>
      <Input
        type={type}
        value={(form[name] as string | number | undefined) ?? ''}
        onChange={e => set(name, type === 'number' ? parseFloat(e.target.value) || undefined : e.target.value)}
        placeholder={placeholder}
        className="bg-white/[0.03] border-white/[0.08] text-zinc-200 placeholder:text-zinc-700 h-9 text-sm"
      />
    </div>
  );

  const Textarea = ({ label, name, placeholder, rows = 3 }: { label: string; name: keyof Share; placeholder?: string; rows?: number }) => (
    <div className="space-y-1.5">
      <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">{label}</label>
      <textarea
        value={(form[name] as string | undefined) ?? ''}
        onChange={e => set(name, e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full bg-white/[0.03] border border-white/[0.08] rounded-lg px-3 py-2.5 text-sm text-zinc-200 placeholder:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/30 resize-none"
      />
    </div>
  );

  return (
    <div className="flex flex-col h-full">
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.04] flex-shrink-0">
        <h3 className="text-base font-bold text-white">{form.id ? 'Edit Company' : 'Add Company'}</h3>
        <button onClick={onClose} className="p-2 rounded-xl text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.05] transition-colors">
          <X className="w-5 h-5" strokeWidth={1.75} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 min-h-0">
        <div className="grid grid-cols-2 gap-4">
          <Field label="Company Name" name="company" placeholder="Rafael's Ltd" />
          <Field label="Sector / Industry" name="sector" placeholder="Hospitality" />
        </div>

        <div className="pt-1 pb-1">
          <div className="h-px bg-white/[0.04]" />
          <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-600 mt-3 mb-0">Ownership</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Current Ownership %" name="ownership_pct" type="number" placeholder="15.0" />
          <Field label="Target Ownership %" name="target_ownership_pct" type="number" placeholder="51.0" />
          <Field label="Company Valuation (£)" name="company_valuation" type="number" placeholder="1000000" />
          <Field label="Total Purchase Price (£)" name="purchase_price" type="number" placeholder="150000" />
        </div>

        <div className="pt-1 pb-1">
          <div className="h-px bg-white/[0.04]" />
          <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-600 mt-3 mb-0">Payment Plan</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <Field label="Monthly Payment (£)" name="monthly_payment" type="number" placeholder="2500" />
          <Field label="Timeline (months)" name="timeline_months" type="number" placeholder="60" />
        </div>
        <Textarea label="Instalment Plan Details" name="installment_plan" placeholder="Describe the terms, schedule, and conditions…" />

        <div className="pt-1 pb-1">
          <div className="h-px bg-white/[0.04]" />
          <p className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-600 mt-3 mb-0">Records</p>
        </div>

        <Textarea label="Meetings" name="meetings" placeholder="Date — Who — What was discussed…" rows={4} />
        <Textarea label="Documents" name="documents" placeholder="Document name — link or location…" rows={3} />
        <Textarea label="Notes" name="notes" placeholder="Your thesis, observations, reminders…" rows={4} />
      </div>

      <div className="px-6 py-4 border-t border-white/[0.04] flex gap-3 flex-shrink-0">
        <Button variant="outline" onClick={onClose} className="flex-1 border-white/[0.08] text-zinc-400">Cancel</Button>
        <Button onClick={() => onSave(form)} disabled={isSaving || !form.company} className="flex-1">
          {isSaving ? 'Saving…' : 'Save'}
        </Button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Shares() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [editingShare, setEditingShare] = useState<Partial<Share>>({});

  const { data, isLoading } = useQuery({
    queryKey: ['shares'],
    queryFn: shares.list,
  });

  const createMut = useMutation({
    mutationFn: shares.create,
    onSuccess: (s) => {
      queryClient.invalidateQueries({ queryKey: ['shares'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setFormOpen(false);
      setSelectedId(s.id);
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Share> }) => shares.update(id, data),
    onSuccess: (s) => {
      queryClient.invalidateQueries({ queryKey: ['shares'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setFormOpen(false);
      setSelectedId(s.id);
    },
  });

  const deleteMut = useMutation({
    mutationFn: shares.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['shares'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelectedId(null);
    },
  });

  const handleSave = (form: Partial<Share>) => {
    if (form.id) updateMut.mutate({ id: form.id, data: form });
    else createMut.mutate(form);
  };

  const openAdd = () => { setEditingShare({}); setFormOpen(true); };
  const openEdit = (s: Share) => { setEditingShare(s); setFormOpen(true); };

  const shareList = data?.shares ?? [];
  const selected = shareList.find(s => s.id === selectedId) ?? null;

  return (
    <div className="flex flex-col md:flex-row gap-5 h-[calc(100vh-5rem)] pb-4">

      {/* Left — Company List */}
      <div className="w-full md:w-72 flex flex-col gap-4 flex-shrink-0 min-h-0">
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">Share Tracker</h1>
            <p className="text-xs text-zinc-600 mt-0.5">Your ownership journey</p>
          </div>
          <Button size="sm" onClick={openAdd}
            className="gap-1.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 text-xs h-8 px-3">
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />Add
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 min-h-0">
          {isLoading ? (
            <div className="space-y-2">
              {[1,2].map(i => <div key={i} className="h-24 bg-white/[0.03] rounded-xl animate-pulse" />)}
            </div>
          ) : !shareList.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <Building2 className="w-8 h-8 text-zinc-700 mb-3" strokeWidth={1.5} />
              <p className="text-sm font-medium text-zinc-500">No companies tracked</p>
              <p className="text-xs text-zinc-600 mt-1 max-w-[180px] leading-snug">Add a company to start tracking your ownership journey</p>
            </div>
          ) : (
            shareList.map(s => {
              const active = s.id === selectedId;
              const hasOwnership = s.ownership_pct != null;
              const progress = hasOwnership && s.target_ownership_pct
                ? (s.ownership_pct! / s.target_ownership_pct) * 100 : null;

              return (
                <motion.div
                  key={s.id}
                  layout
                  onClick={() => setSelectedId(s.id)}
                  className={`p-4 rounded-xl border cursor-pointer transition-all duration-150 group
                    ${active
                      ? 'bg-indigo-500/[0.07] border-indigo-500/25'
                      : 'bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.04] hover:border-white/[0.08]'}`}
                >
                  <div className="flex items-start justify-between mb-2">
                    <div>
                      <div className={`text-[13px] font-semibold ${active ? 'text-white' : 'text-zinc-300'}`}>{s.company}</div>
                      {s.sector && <div className="text-[11px] text-zinc-600 mt-0.5">{s.sector}</div>}
                    </div>
                    {hasOwnership && (
                      <span className={`text-sm font-bold tabular-nums ${active ? 'text-indigo-400' : 'text-zinc-400'}`}>
                        {pct(s.ownership_pct)}
                      </span>
                    )}
                  </div>
                  {progress !== null && (
                    <div className="mt-3">
                      <div className="h-1 bg-white/[0.05] rounded-full overflow-hidden">
                        <div
                          className="h-full rounded-full bg-indigo-400/60"
                          style={{ width: `${Math.min(progress, 100)}%` }}
                        />
                      </div>
                      <div className="flex justify-between mt-1">
                        <span className="text-[10px] text-zinc-600">{pct(s.ownership_pct)} now</span>
                        <span className="text-[10px] text-zinc-600">→ {pct(s.target_ownership_pct)}</span>
                      </div>
                    </div>
                  )}
                </motion.div>
              );
            })
          )}
        </div>
      </div>

      {/* Right — Detail / Form */}
      <div className="flex-1 rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden min-h-0">
        <AnimatePresence mode="wait">
          {formOpen ? (
            <motion.div key="form" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="h-full">
              <ShareForm
                initial={editingShare}
                onSave={handleSave}
                onClose={() => setFormOpen(false)}
                isSaving={createMut.isPending || updateMut.isPending}
              />
            </motion.div>
          ) : selected ? (
            <motion.div key={selected.id} initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full">
              <ShareDetail
                share={selected}
                onEdit={() => openEdit(selected)}
                onDelete={() => deleteMut.mutate(selected.id)}
              />
            </motion.div>
          ) : (
            <motion.div key="empty" initial={{ opacity: 0 }} animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full gap-4 text-center px-8">
              <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/[0.05] flex items-center justify-center">
                <Building2 className="w-6 h-6 text-zinc-700" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-400">Select a company</p>
                <p className="text-xs text-zinc-600 mt-1">View your ownership details and progress</p>
              </div>
              <Button size="sm" onClick={openAdd} className="gap-1.5 mt-2">
                <Plus className="w-3.5 h-3.5" strokeWidth={2} />Add your first company
              </Button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
