import { useState, useEffect, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { reviews, WeeklyReview } from '@/lib/api';
import { motion, AnimatePresence } from 'framer-motion';
import { Plus, Trash2, Save, ChevronRight, Star, AlertCircle, BookOpen, Lightbulb, Shield, Target, FileText, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';

// ─── Section config ────────────────────────────────────────────────────────────

const SECTIONS = [
  { key: 'biggest_win',         label: 'Biggest Win',           icon: Star,         color: 'text-emerald-400',  glow: 'focus:ring-emerald-500/20', placeholder: 'What was your single biggest win this week? Be specific.' },
  { key: 'biggest_mistake',     label: 'Biggest Mistake',       icon: AlertCircle,  color: 'text-rose-400',     glow: 'focus:ring-rose-500/20',    placeholder: 'What mistake did you make? What happened?' },
  { key: 'biggest_lesson',      label: 'Biggest Lesson',        icon: BookOpen,     color: 'text-amber-400',    glow: 'focus:ring-amber-500/20',   placeholder: 'What is the one thing you learned this week?' },
  { key: 'biggest_opportunity', label: 'Biggest Opportunity',   icon: Lightbulb,    color: 'text-indigo-400',   glow: 'focus:ring-indigo-500/20',  placeholder: 'What opportunity are you most excited about right now?' },
  { key: 'biggest_risk',        label: 'Biggest Risk',          icon: Shield,       color: 'text-violet-400',   glow: 'focus:ring-violet-500/20',  placeholder: 'What could derail you? What are you most worried about?' },
  { key: 'one_priority',        label: 'One Priority Next Week',icon: Target,       color: 'text-sky-400',      glow: 'focus:ring-sky-500/20',     placeholder: 'If you could only do ONE thing next week, what would it be?' },
  { key: 'ceo_notes',           label: 'CEO Notes',             icon: FileText,     color: 'text-zinc-400',     glow: 'focus:ring-zinc-500/20',    placeholder: 'Anything else on your mind? Thoughts, reflections, ideas…' },
] as const;

// ─── Utils ────────────────────────────────────────────────────────────────────

function fmtWeek(s: string) {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function completionScore(r: WeeklyReview): number {
  const fields: (keyof WeeklyReview)[] = ['biggest_win', 'biggest_mistake', 'biggest_lesson', 'biggest_opportunity', 'biggest_risk', 'one_priority'];
  return fields.filter(f => r[f] && String(r[f]).trim().length > 0).length;
}

// ─── Review Card (Timeline Item) ─────────────────────────────────────────────

function ReviewCard({ review, active, onClick }: { review: WeeklyReview; active: boolean; onClick: () => void }) {
  const score = completionScore(review);
  const pct = (score / 6) * 100;

  return (
    <motion.div
      layout
      initial={{ opacity: 0, x: -8 }}
      animate={{ opacity: 1, x: 0 }}
      onClick={onClick}
      className={`relative p-4 rounded-xl border cursor-pointer transition-all duration-150 group
        ${active
          ? 'bg-indigo-500/[0.07] border-indigo-500/25 shadow-[0_0_20px_rgba(99,102,241,0.08)]'
          : 'bg-white/[0.02] border-white/[0.05] hover:bg-white/[0.04] hover:border-white/[0.08]'}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className={`text-[11px] font-semibold ${active ? 'text-indigo-300' : 'text-zinc-400'}`}>
          {fmtWeek(review.week_of)}
        </span>
        {review.overall_score && (
          <span className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
            review.overall_score >= 8 ? 'bg-emerald-500/10 text-emerald-400'
            : review.overall_score >= 5 ? 'bg-amber-500/10 text-amber-400'
            : 'bg-rose-500/10 text-rose-400'
          }`}>{review.overall_score}/10</span>
        )}
      </div>
      {review.one_priority && (
        <p className="text-xs text-zinc-500 line-clamp-2 mb-3 leading-snug">{review.one_priority}</p>
      )}
      <div className="flex items-center gap-2">
        <div className="flex-1 h-1 rounded-full bg-white/[0.06] overflow-hidden">
          <div className="h-full rounded-full bg-indigo-400/60 transition-all duration-500" style={{ width: `${pct}%` }} />
        </div>
        <span className="text-[10px] text-zinc-700">{score}/6</span>
        <ChevronRight className={`w-3 h-3 transition-colors ${active ? 'text-indigo-400' : 'text-zinc-700 group-hover:text-zinc-500'}`} />
      </div>
    </motion.div>
  );
}

// ─── Review Editor ────────────────────────────────────────────────────────────

function ReviewEditor({ review, onSave, onDelete }: {
  review: WeeklyReview;
  onSave: (d: Partial<WeeklyReview>) => void;
  onDelete: () => void;
}) {
  const [form, setForm] = useState<WeeklyReview>(review);
  const timerRef = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  useEffect(() => { setForm(review); }, [review]);

  const change = (field: keyof WeeklyReview, value: any) => {
    const updated = { ...form, [field]: value };
    setForm(updated);
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      setSaving(true);
      onSave({ [field]: value });
      setTimeout(() => setSaving(false), 800);
    }, 800);
  };

  return (
    <div className="h-full flex flex-col min-h-0">
      {/* Top bar */}
      <div className="flex items-center justify-between px-6 py-4 border-b border-white/[0.04] flex-shrink-0">
        <div className="flex items-center gap-3">
          <input
            type="date"
            value={form.week_of?.split('T')[0] ?? ''}
            onChange={e => change('week_of', e.target.value)}
            className="bg-transparent text-base font-bold text-white focus:outline-none w-40"
          />
          <span className="text-xs text-zinc-600">Week of</span>
        </div>
        <div className="flex items-center gap-3">
          <div className={`flex items-center gap-1.5 text-[11px] font-medium transition-opacity ${saving ? 'opacity-100 text-zinc-500' : 'opacity-0'}`}>
            <Save className="w-3 h-3" strokeWidth={2} />
            Saving…
          </div>
          <button
            onClick={onDelete}
            className="p-2 rounded-lg text-zinc-600 hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
          >
            <Trash2 className="w-4 h-4" strokeWidth={1.75} />
          </button>
        </div>
      </div>

      {/* Score + Energy */}
      <div className="grid grid-cols-2 gap-4 px-6 py-4 border-b border-white/[0.04] flex-shrink-0">
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-500">
              Energy Level
            </label>
            <div className="flex gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  onClick={() => change('energy_level', i + 1)}
                  className={`w-3 h-3 rounded-sm cursor-pointer transition-all hover:scale-110 ${
                    i < (form.energy_level ?? 0)
                      ? i < 4 ? 'bg-rose-500/70' : i < 7 ? 'bg-amber-400/70' : 'bg-emerald-400/70'
                      : 'bg-white/[0.06] hover:bg-white/[0.12]'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="text-xs text-zinc-600 h-4">
            {form.energy_level ? `${form.energy_level}/10` : 'Click to set'}
          </div>
        </div>
        <div>
          <div className="flex items-center justify-between mb-2">
            <label className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-500">
              Overall Score
            </label>
            <div className="flex gap-0.5">
              {Array.from({ length: 10 }).map((_, i) => (
                <div
                  key={i}
                  onClick={() => change('overall_score', i + 1)}
                  className={`w-3 h-3 rounded-sm cursor-pointer transition-all hover:scale-110 ${
                    i < (form.overall_score ?? 0)
                      ? 'bg-indigo-400/70'
                      : 'bg-white/[0.06] hover:bg-white/[0.12]'
                  }`}
                />
              ))}
            </div>
          </div>
          <div className="text-xs text-zinc-600 h-4">
            {form.overall_score ? `${form.overall_score}/10` : 'Click to set'}
          </div>
        </div>
      </div>

      {/* Sections */}
      <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6 min-h-0">
        {SECTIONS.map(({ key, label, icon: Icon, color, glow, placeholder }) => (
          <div key={key}>
            <div className="flex items-center gap-2 mb-2.5">
              <Icon className={`w-4 h-4 ${color}`} strokeWidth={1.75} />
              <label className={`text-[11px] font-semibold tracking-[0.1em] uppercase ${color}`}>{label}</label>
            </div>
            <textarea
              value={(form[key as keyof WeeklyReview] as string) ?? ''}
              onChange={e => change(key as keyof WeeklyReview, e.target.value)}
              placeholder={placeholder}
              rows={key === 'ceo_notes' ? 4 : 3}
              className={`w-full bg-white/[0.025] border border-white/[0.07] rounded-xl px-4 py-3 text-sm
                text-zinc-200 placeholder:text-zinc-700 resize-none
                focus:outline-none focus:ring-2 focus:border-transparent transition-all
                leading-relaxed ${glow}`}
            />
          </div>
        ))}
        <div className="h-4" />
      </div>
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function Reviews() {
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<number | null>(null);

  const { data: reviewList, isLoading } = useQuery({
    queryKey: ['reviews'],
    queryFn: reviews.list,
  });

  const createMut = useMutation({
    mutationFn: reviews.create,
    onSuccess: (r) => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
      setSelectedId(r.id);
    },
  });

  const updateMut = useMutation({
    mutationFn: ({ id, data }: { id: number; data: Partial<WeeklyReview> }) => reviews.update(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      queryClient.invalidateQueries({ queryKey: ['dashboard'] });
    },
  });

  const deleteMut = useMutation({
    mutationFn: reviews.remove,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['reviews'] });
      setSelectedId(null);
    },
  });

  const handleNew = () => {
    const d = new Date();
    const diff = d.getDate() - d.getDay() + (d.getDay() === 0 ? -6 : 1);
    const monday = new Date(new Date(d).setDate(diff)).toISOString().split('T')[0];
    createMut.mutate({ week_of: monday, energy_level: 5, overall_score: 5 });
  };

  const selected = reviewList?.find(r => r.id === selectedId) ?? null;

  return (
    <div className="flex flex-col md:flex-row gap-5 h-[calc(100vh-5rem)] pb-4">

      {/* Left — Timeline */}
      <div className="w-full md:w-72 flex flex-col gap-4 flex-shrink-0 min-h-0">
        <div className="flex items-center justify-between flex-shrink-0">
          <div>
            <h1 className="text-xl font-bold text-white tracking-tight">CEO Review</h1>
            <p className="text-xs text-zinc-600 mt-0.5">Weekly reflection ritual</p>
          </div>
          <Button size="sm" onClick={handleNew} disabled={createMut.isPending}
            className="gap-1.5 bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 text-xs h-8 px-3">
            <Plus className="w-3.5 h-3.5" strokeWidth={2} />New
          </Button>
        </div>

        <div className="flex-1 overflow-y-auto space-y-2 min-h-0 pr-0.5">
          {isLoading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <div key={i} className="h-[88px] bg-white/[0.03] rounded-xl animate-pulse" />)}
            </div>
          ) : !reviewList?.length ? (
            <div className="flex flex-col items-center justify-center py-16 text-center px-4">
              <div className="w-12 h-12 rounded-2xl bg-white/[0.03] border border-white/[0.05] flex items-center justify-center mb-4">
                <Zap className="w-5 h-5 text-zinc-700" strokeWidth={1.5} />
              </div>
              <p className="text-sm font-medium text-zinc-500">No reviews yet</p>
              <p className="text-xs text-zinc-600 mt-1 max-w-[180px] leading-snug">Start your first weekly reflection to build the habit</p>
            </div>
          ) : (
            <AnimatePresence>
              {reviewList.map(r => (
                <ReviewCard
                  key={r.id}
                  review={r}
                  active={r.id === selectedId}
                  onClick={() => setSelectedId(r.id)}
                />
              ))}
            </AnimatePresence>
          )}
        </div>
      </div>

      {/* Right — Editor */}
      <div className="flex-1 rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden min-h-0">
        {selected ? (
          <ReviewEditor
            key={selected.id}
            review={selected}
            onSave={(data) => updateMut.mutate({ id: selected.id, data })}
            onDelete={() => deleteMut.mutate(selected.id)}
          />
        ) : (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-center px-8">
            <div className="w-14 h-14 rounded-2xl bg-white/[0.03] border border-white/[0.05] flex items-center justify-center">
              <Target className="w-6 h-6 text-zinc-700" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm font-semibold text-zinc-400">Select a review to edit</p>
              <p className="text-xs text-zinc-600 mt-1">Or create a new one to capture this week's reflection</p>
            </div>
            <Button size="sm" onClick={handleNew} disabled={createMut.isPending}
              className="gap-1.5 mt-2">
              <Plus className="w-3.5 h-3.5" strokeWidth={2} />
              Start this week's review
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
