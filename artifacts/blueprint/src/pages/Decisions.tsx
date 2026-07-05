import { useState, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { decisions, Decision } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus, X, Trash2, Search, Clock, CheckCircle2, RotateCcw,
  ChevronDown, Tag, BookOpen,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

// ─── Config ───────────────────────────────────────────────────────────────────

const STATUS_CONFIG = {
  pending:   { label: 'Pending',   color: 'text-amber-400',   bg: 'bg-amber-500/10 border-amber-500/20',   icon: Clock },
  decided:   { label: 'Decided',   color: 'text-emerald-400', bg: 'bg-emerald-500/10 border-emerald-500/20', icon: CheckCircle2 },
  revisited: { label: 'Revisited', color: 'text-violet-400',  bg: 'bg-violet-500/10 border-violet-500/20',  icon: RotateCcw },
} as const;

// ─── Utils ────────────────────────────────────────────────────────────────────

function fmtDate(s: string) {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// ─── Decision Card ────────────────────────────────────────────────────────────

function DecisionCard({ decision, onClick }: { decision: Decision; onClick: () => void }) {
  const cfg = STATUS_CONFIG[decision.status];
  const Icon = cfg.icon;
  return (
    <motion.div
      layout
      initial={{ opacity: 0, scale: 0.98 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.98 }}
      whileHover={{ y: -1, transition: { duration: 0.12 } }}
      onClick={onClick}
      className="group p-5 rounded-2xl border border-white/[0.06] bg-white/[0.025] hover:bg-white/[0.04] hover:border-white/[0.09] cursor-pointer transition-all duration-150 flex flex-col gap-3"
    >
      <div className="flex items-start gap-3">
        <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 border ${cfg.bg}`}>
          <Icon className={`w-3 h-3 ${cfg.color}`} strokeWidth={2} />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[14px] font-semibold text-zinc-100 leading-snug">{decision.title}</h3>
          {decision.context && (
            <p className="text-xs text-zinc-500 mt-1.5 line-clamp-2 leading-relaxed">{decision.context}</p>
          )}
        </div>
      </div>

      {decision.chosen_option && (
        <div className="flex items-start gap-2">
          <div className="w-1 h-1 rounded-full bg-indigo-400 mt-1.5 flex-shrink-0" />
          <p className="text-xs text-zinc-400 leading-snug">
            <span className="text-zinc-500">Chose: </span>{decision.chosen_option}
          </p>
        </div>
      )}

      <div className="flex items-center justify-between pt-1 border-t border-white/[0.04]">
        <span className="text-[11px] text-zinc-600">{fmtDate(decision.date)}</span>
        <div className="flex items-center gap-2">
          {decision.tags?.slice(0, 2).map(t => (
            <span key={t} className="text-[10px] font-medium text-zinc-600 bg-white/[0.04] px-2 py-0.5 rounded-full border border-white/[0.06]">{t}</span>
          ))}
          {(decision.tags?.length ?? 0) > 2 && (
            <span className="text-[10px] text-zinc-700">+{decision.tags.length - 2}</span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

// ─── Decision Editor ──────────────────────────────────────────────────────────

function DecisionEditor({ decision, onClose, onSave, onDelete, isSaving }: {
  decision: Decision | null;
  onClose: () => void;
  onSave: (d: Partial<Decision>) => void;
  onDelete?: () => void;
  isSaving: boolean;
}) {
  const [form, setForm] = useState<Partial<Decision>>(decision ?? {
    title: '', context: '', options: [''], chosen_option: '', rationale: '',
    expected_outcome: '', actual_outcome: '', lessons_learned: '',
    tags: [], status: 'pending',
    date: new Date().toISOString().split('T')[0],
  });

  const set = (k: keyof Decision, v: any) => setForm(p => ({ ...p, [k]: v }));

  const handleTagKey = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      const val = e.currentTarget.value.trim().replace(/,$/, '');
      if (val && !form.tags?.includes(val)) {
        set('tags', [...(form.tags ?? []), val]);
        e.currentTarget.value = '';
      }
    }
  };

  const TA = ({ label, field, placeholder, rows = 3, accent }: {
    label: string; field: keyof Decision; placeholder: string; rows?: number; accent?: string;
  }) => (
    <div className="space-y-2">
      <label className={`text-[11px] font-semibold tracking-[0.1em] uppercase ${accent ?? 'text-zinc-500'}`}>{label}</label>
      <textarea
        value={(form[field] as string) ?? ''}
        onChange={e => set(field, e.target.value)}
        placeholder={placeholder}
        rows={rows}
        className="w-full bg-white/[0.025] border border-white/[0.07] rounded-xl px-4 py-3 text-sm text-zinc-200
          placeholder:text-zinc-700 resize-none focus:outline-none focus:ring-2 focus:ring-indigo-500/25 leading-relaxed"
      />
    </div>
  );

  return (
    <div className="flex flex-col h-full bg-[hsl(240,5%,4.5%)]">
      {/* Header */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.05] flex-shrink-0">
        <h2 className="text-base font-bold text-white">{decision ? 'Edit Decision' : 'New Decision'}</h2>
        <div className="flex items-center gap-2">
          {onDelete && (
            <button onClick={onDelete}
              className="p-2 rounded-xl text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors">
              <Trash2 className="w-4 h-4" strokeWidth={1.75} />
            </button>
          )}
          <button onClick={onClose}
            className="p-2 rounded-xl text-zinc-600 hover:text-zinc-300 hover:bg-white/[0.05] transition-colors">
            <X className="w-5 h-5" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto min-h-0">
        {/* Title */}
        <div className="px-6 pt-5 pb-4 border-b border-white/[0.04]">
          <input
            type="text"
            value={form.title ?? ''}
            onChange={e => set('title', e.target.value)}
            placeholder="What was the decision?"
            className="w-full bg-transparent text-[22px] font-bold text-white placeholder:text-zinc-700 focus:outline-none"
            autoFocus
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-0 divide-y lg:divide-y-0 lg:divide-x divide-white/[0.04]">
          {/* Left — Main content */}
          <div className="lg:col-span-2 px-6 py-5 space-y-6">
            <TA label="Context & Background" field="context"
              placeholder="What was the situation? Why did this decision need to be made?" rows={3} />
            <TA label="Reason / Rationale" field="rationale"
              placeholder="Why did you choose this direction? What was the thinking?" rows={3} />
            <TA label="Expected Outcome" field="expected_outcome"
              placeholder="What result were you expecting? How will you measure success?" rows={2} />
            <TA label="Actual Outcome" field="actual_outcome"
              placeholder="What actually happened? Fill this in once you have results." rows={2} />
            <TA label="Lessons Learned" field="lessons_learned"
              placeholder="What would you do differently? What will you carry forward?"
              rows={3} accent="text-emerald-400" />
          </div>

          {/* Right — Meta */}
          <div className="px-6 py-5 space-y-5">
            <div className="space-y-2">
              <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Status</label>
              <div className="grid grid-cols-1 gap-1.5">
                {(Object.entries(STATUS_CONFIG) as [string, typeof STATUS_CONFIG[keyof typeof STATUS_CONFIG]][]).map(([key, cfg]) => {
                  const Icon = cfg.icon;
                  return (
                    <button
                      key={key}
                      onClick={() => set('status', key as Decision['status'])}
                      className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl border text-[12px] font-medium transition-all duration-150 text-left
                        ${form.status === key
                          ? `${cfg.bg} ${cfg.color}`
                          : 'bg-white/[0.02] border-white/[0.05] text-zinc-500 hover:bg-white/[0.04]'}`}
                    >
                      <Icon className="w-3.5 h-3.5 flex-shrink-0" strokeWidth={1.75} />
                      {cfg.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500">Date</label>
              <Input
                type="date"
                value={form.date?.split('T')[0] ?? ''}
                onChange={e => set('date', e.target.value)}
                className="bg-white/[0.03] border-white/[0.08] text-zinc-200 h-9 text-sm"
              />
            </div>

            <div className="space-y-2">
              <label className="text-[11px] font-semibold tracking-[0.1em] uppercase text-zinc-500 flex items-center gap-1.5">
                <Tag className="w-3 h-3" strokeWidth={2} />Tags
              </label>
              <div className="flex flex-wrap gap-1.5 mb-2">
                {form.tags?.map(t => (
                  <span key={t} className="flex items-center gap-1 text-[11px] text-zinc-400 bg-white/[0.04] px-2 py-1 rounded-lg border border-white/[0.06]">
                    {t}
                    <button onClick={() => set('tags', form.tags?.filter(x => x !== t))}>
                      <X className="w-3 h-3 hover:text-white transition-colors" strokeWidth={2} />
                    </button>
                  </span>
                ))}
              </div>
              <Input
                onKeyDown={handleTagKey}
                placeholder="Type tag + Enter…"
                className="bg-white/[0.03] border-white/[0.08] text-zinc-200 placeholder:text-zinc-700 h-9 text-sm"
              />
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 border-t border-white/[0.05] flex gap-3 flex-shrink-0">
        <Button variant="outline" onClick={onClose} className="border-white/[0.08] text-zinc-400">Cancel</Button>
        <Button onClick={() => onSave(form)} disabled={isSaving || !form.title} className="flex-1">
          {isSaving ? 'Saving…' : 'Save Decision'}
        </Button>
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

type FilterStatus = 'all' | 'pending' | 'decided' | 'revisited';

export default function Decisions() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<FilterStatus>('all');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<Decision | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);

  const { data: decisionList, isLoading } = useQuery({
    queryKey: ['decisions'],
    queryFn: () => decisions.list(),
  });

  const createMut = useMutation({
    mutationFn: decisions.create,
    onSuccess: (d) => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelected(d);
      setEditorOpen(true);
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<Decision> }) => decisions.update(id, data),
    onSuccess: (d) => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelected(d);
    },
  });

  const deleteMut = useMutation({
    mutationFn: decisions.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['decisions'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setEditorOpen(false);
      setSelected(null);
    },
  });

  const filtered = useMemo(() => {
    let list = decisionList ?? [];
    if (filter !== 'all') list = list.filter(d => d.status === filter);
    if (search.trim()) {
      const q = search.toLowerCase();
      list = list.filter(d =>
        d.title.toLowerCase().includes(q) ||
        d.context?.toLowerCase().includes(q) ||
        d.rationale?.toLowerCase().includes(q) ||
        d.lessons_learned?.toLowerCase().includes(q) ||
        d.tags.some(t => t.toLowerCase().includes(q)),
      );
    }
    return list;
  }, [decisionList, filter, search]);

  const counts = useMemo(() => {
    const all = decisionList ?? [];
    return {
      all: all.length,
      pending: all.filter(d => d.status === 'pending').length,
      decided: all.filter(d => d.status === 'decided').length,
      revisited: all.filter(d => d.status === 'revisited').length,
    };
  }, [decisionList]);

  return (
    <div className="space-y-5 pb-12">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-xl font-bold text-white tracking-tight">Decision Journal</h1>
          <p className="text-xs text-zinc-600 mt-0.5">{counts.all} decisions · {counts.pending} pending</p>
        </div>
        <Button
          onClick={() => { setSelected(null); setEditorOpen(true); }}
          className="gap-1.5 h-9 text-sm"
        >
          <Plus className="w-4 h-4" strokeWidth={2} />
          New Decision
        </Button>
      </div>

      {/* Search + Filters */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-600" strokeWidth={1.75} />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search decisions, context, tags…"
            className="w-full h-9 pl-9 pr-4 bg-white/[0.03] border border-white/[0.08] rounded-xl text-sm text-zinc-200
              placeholder:text-zinc-700 focus:outline-none focus:ring-2 focus:ring-indigo-500/25 focus:border-transparent"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400">
              <X className="w-3.5 h-3.5" strokeWidth={2} />
            </button>
          )}
        </div>
        <div className="flex gap-1.5">
          {(['all', 'pending', 'decided', 'revisited'] as FilterStatus[]).map(f => {
            const count = counts[f];
            const cfg = f !== 'all' ? STATUS_CONFIG[f] : null;
            return (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 h-9 rounded-xl text-[12px] font-semibold transition-all capitalize flex items-center gap-1.5
                  ${filter === f
                    ? f === 'all' ? 'bg-white/[0.1] text-white border border-white/[0.12]'
                      : `${cfg!.bg} ${cfg!.color} border`
                    : 'text-zinc-500 hover:text-zinc-300 hover:bg-white/[0.04] border border-transparent'}`}
              >
                {f}
                <span className={`text-[10px] ${filter === f ? '' : 'text-zinc-700'}`}>{count}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Grid */}
      {isLoading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {[1,2,3,4,5,6].map(i => <div key={i} className="h-[150px] bg-white/[0.03] rounded-2xl animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 text-center">
          <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/[0.05] flex items-center justify-center mb-4">
            <BookOpen className="w-6 h-6 text-zinc-700" strokeWidth={1.5} />
          </div>
          <p className="text-sm font-semibold text-zinc-500">
            {search ? `No results for "${search}"` : 'No decisions yet'}
          </p>
          <p className="text-xs text-zinc-600 mt-1">
            {search ? 'Try a different search term' : 'Record your first decision to build your journal'}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <AnimatePresence>
            {filtered.map(d => (
              <DecisionCard
                key={d.id}
                decision={d}
                onClick={() => { setSelected(d); setEditorOpen(true); }}
              />
            ))}
          </AnimatePresence>
        </div>
      )}

      {/* Editor Modal */}
      <AnimatePresence>
        {editorOpen && (
          <>
            <motion.div
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm"
              onClick={() => setEditorOpen(false)}
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.97, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.97, y: 8 }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              className="fixed inset-x-4 inset-y-4 md:inset-x-8 md:inset-y-8 lg:inset-x-16 lg:inset-y-8 z-50 rounded-2xl border border-white/[0.08] shadow-2xl overflow-hidden"
            >
              <DecisionEditor
                decision={selected}
                onClose={() => setEditorOpen(false)}
                onSave={(data) => {
                  if (selected?.id) updateMut.mutate({ id: selected.id, data });
                  else createMut.mutate(data);
                }}
                onDelete={selected ? () => deleteMut.mutate(selected.id) : undefined}
                isSaving={createMut.isPending || updateMut.isPending}
              />
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </div>
  );
}
