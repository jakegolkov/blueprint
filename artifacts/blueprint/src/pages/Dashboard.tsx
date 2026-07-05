import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { dashboard } from '@/lib/api';
import { motion } from 'framer-motion';
import {
  AreaChart, Area, XAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from 'recharts';
import {
  TrendingUp, TrendingDown, DollarSign, Zap, Building2,
  Landmark, CalendarCheck, Flame, Target, Minus,
  AlertTriangle, CheckCircle2, Lightbulb, Bell,
} from 'lucide-react';

// ─── Utils ────────────────────────────────────────────────────────────────────

function fmt(n: number, compact = false) {
  if (compact) {
    if (Math.abs(n) >= 1_000_000) return `£${(n/1_000_000).toFixed(1)}M`;
    if (Math.abs(n) >= 1_000) return `£${(n/1_000).toFixed(0)}k`;
    return `£${Math.round(n)}`;
  }
  return new Intl.NumberFormat('en-GB', { style: 'currency', currency: 'GBP', maximumFractionDigits: 0 }).format(n);
}

function fmtPct(n: number | null) {
  if (n === null) return '—';
  return `${n > 0 ? '+' : ''}${n.toFixed(1)}%`;
}

function monthLabel(ym: string) {
  const [y, m] = ym.split('-');
  return new Date(Number(y), Number(m)-1, 1).toLocaleDateString('en-GB', { month: 'short' });
}

function fmtDate(s: string) {
  return new Date(s + 'T00:00:00').toLocaleDateString('en-GB', { month: 'short', day: 'numeric' });
}

// ─── Animation ───────────────────────────────────────────────────────────────

const stagger = { hidden: {}, show: { transition: { staggerChildren: 0.05, delayChildren: 0.04 } } };
const up = { hidden: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.22,1,0.36,1] as [number,number,number,number] } } };

// ─── KPI Card ─────────────────────────────────────────────────────────────────

interface KPIProps {
  label: string; value: string; sub?: string;
  trend?: number | null; trendLabel?: string;
  icon: React.ElementType; accent?: boolean; dim?: boolean;
}

function KPICard({ label, value, sub, trend, trendLabel, icon: Icon, accent, dim }: KPIProps) {
  const pos = trend != null && trend > 0;
  const neg = trend != null && trend < 0;
  return (
    <motion.div
      variants={up}
      whileHover={{ y: -1, transition: { duration: 0.15 } }}
      className={`relative group overflow-hidden rounded-2xl p-4 border cursor-default transition-colors duration-200
        ${accent ? 'bg-indigo-500/[0.07] border-indigo-500/20 hover:bg-indigo-500/[0.10]'
          : dim ? 'bg-white/[0.015] border-white/[0.04] hover:bg-white/[0.03]'
          : 'bg-white/[0.025] border-white/[0.06] hover:bg-white/[0.04]'}`}
    >
      <div className="flex items-start justify-between mb-3">
        <span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-zinc-500 leading-none">{label}</span>
        <div className={`w-6 h-6 rounded-lg flex items-center justify-center flex-shrink-0
          ${accent ? 'bg-indigo-500/20' : 'bg-white/[0.04]'}`}>
          <Icon className={`w-3.5 h-3.5 ${accent ? 'text-indigo-400' : 'text-zinc-500'}`} strokeWidth={1.75} />
        </div>
      </div>
      <div className="text-[24px] font-bold tracking-tight tabular-nums leading-none text-white mb-2">
        {value}
      </div>
      {sub && <p className="text-[11px] text-zinc-600 mb-1.5 leading-snug">{sub}</p>}
      {(trendLabel || trend != null) && (
        <div className={`flex items-center gap-1 text-[11px] font-semibold leading-none
          ${pos ? 'text-emerald-400' : neg ? 'text-rose-400' : 'text-zinc-600'}`}>
          {pos ? <TrendingUp className="w-3 h-3" strokeWidth={2.5} />
            : neg ? <TrendingDown className="w-3 h-3" strokeWidth={2.5} />
            : <Minus className="w-3 h-3" strokeWidth={2} />}
          <span>{trendLabel ?? fmtPct(trend ?? null)}</span>
        </div>
      )}
    </motion.div>
  );
}

// ─── Chart Tooltip ────────────────────────────────────────────────────────────

function ChartTip({ active, payload, label }: any) {
  if (!active || !payload?.length) return null;
  return (
    <div className="bg-zinc-950/95 backdrop-blur border border-white/10 rounded-xl px-3 py-2.5 text-xs shadow-2xl">
      <div className="text-zinc-400 font-medium mb-1.5">{label}</div>
      {payload.map((p: any) => (
        <div key={p.dataKey} className="flex items-center gap-2 mb-1 last:mb-0">
          <span className="w-1.5 h-1.5 rounded-full" style={{ background: p.color }} />
          <span className="text-zinc-500 flex-1">{p.dataKey === 'income' ? 'Revenue' : 'Expenses'}</span>
          <span className="font-semibold text-white tabular-nums ml-3">{fmt(p.value, true)}</span>
        </div>
      ))}
    </div>
  );
}

// ─── CEO Brief ────────────────────────────────────────────────────────────────

function CEOBrief({ data }: { data: any }) {
  const { finance, ownership, weekly_priority, upcoming_events, decisions } = data;
  const pendingDecisions = decisions.stats.find((s: any) => s.status === 'pending')?.count ?? 0;
  const profitMargin = finance.month_income > 0
    ? ((finance.net / finance.month_income) * 100).toFixed(0) : null;

  const sections = [
    {
      icon: TrendingUp,
      iconColor: 'text-emerald-400',
      iconBg: 'bg-emerald-400/10',
      label: 'Performance',
      content: finance.month_income > 0
        ? `Revenue is ${fmt(finance.month_income, true)} MTD${finance.yoy_growth_pct !== null ? ` — ${finance.yoy_growth_pct > 0 ? 'up' : 'down'} ${Math.abs(finance.yoy_growth_pct).toFixed(1)}% vs last year` : ''}. ${profitMargin !== null ? `Operating margin is ${profitMargin}%.` : ''} Cash position stands at ${fmt(finance.cash_position, true)}.`
        : 'No financial data yet. Add your first transaction in Financials to see performance here.',
    },
    {
      icon: Lightbulb,
      iconColor: 'text-amber-400',
      iconBg: 'bg-amber-400/10',
      label: 'Biggest Opportunity',
      content: ownership
        ? `You are ${ownership.current_pct?.toFixed(1) ?? '—'}% into your ownership of ${ownership.company}${ownership.target_pct ? ` — targeting ${ownership.target_pct}%` : ''}. Keep executing on the plan.`
        : 'Define your ownership goals in Share Tracker to surface opportunities here.',
    },
    {
      icon: AlertTriangle,
      iconColor: 'text-rose-400',
      iconBg: 'bg-rose-400/10',
      label: 'Watch Out For',
      content: pendingDecisions > 0
        ? `You have ${pendingDecisions} pending decision${pendingDecisions > 1 ? 's' : ''} waiting for resolution. Unresolved decisions slow momentum — open the Decision Journal and close them out.`
        : 'No active risks identified. Stay ahead by logging decisions and reviews regularly.',
    },
    {
      icon: Target,
      iconColor: 'text-indigo-400',
      iconBg: 'bg-indigo-500/10',
      label: "Today's Focus",
      content: weekly_priority
        ? weekly_priority
        : 'No weekly priority set. Complete a CEO Review to define your single most important focus.',
    },
    {
      icon: Bell,
      iconColor: 'text-violet-400',
      iconBg: 'bg-violet-500/10',
      label: 'Reminders',
      content: upcoming_events?.length > 0
        ? `${upcoming_events.length} upcoming event${upcoming_events.length > 1 ? 's' : ''}: ${upcoming_events.slice(0,2).map((e: any) => `${e.title} on ${fmtDate(e.date)}`).join(', ')}${upcoming_events.length > 2 ? ` and ${upcoming_events.length-2} more` : ''}.`
        : 'No upcoming events. Add key dates and meetings to stay on top of your schedule.',
    },
  ];

  return (
    <motion.div variants={up} className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
      {/* Header */}
      <div className="flex items-center gap-3 px-6 py-5 border-b border-white/[0.04]">
        <div className="w-8 h-8 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center flex-shrink-0">
          <span className="text-base leading-none">🧠</span>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-white">CEO Brief</h2>
          <p className="text-[11px] text-zinc-600 mt-0.5">Your daily operating intelligence</p>
        </div>
        <div className="ml-auto flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
          <span className="text-[10px] font-medium text-zinc-600">Live</span>
        </div>
      </div>

      {/* Sections */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 divide-y sm:divide-y-0 sm:divide-x divide-white/[0.04]">
        {sections.map(({ icon: Icon, iconColor, iconBg, label, content }) => (
          <div key={label} className="px-5 py-4 flex flex-col gap-2.5 group hover:bg-white/[0.02] transition-colors">
            <div className="flex items-center gap-2">
              <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 ${iconBg}`}>
                <Icon className={`w-3 h-3 ${iconColor}`} strokeWidth={2} />
              </div>
              <span className="text-[10px] font-semibold tracking-[0.12em] uppercase text-zinc-500">{label}</span>
            </div>
            <p className="text-[12.5px] text-zinc-400 leading-relaxed">{content}</p>
          </div>
        ))}
      </div>
    </motion.div>
  );
}

// ─── Skeleton ─────────────────────────────────────────────────────────────────

function Skel({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-white/[0.04] rounded-2xl ${className ?? ''}`} />;
}

// ─── Dashboard ────────────────────────────────────────────────────────────────

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard'],
    queryFn: dashboard.summary,
  });

  const chartData = useMemo(() => {
    if (!data?.finance?.monthly_trend) return [];
    return data.finance.monthly_trend.map((m: any) => ({
      ...m,
      label: monthLabel(m.month),
    }));
  }, [data]);

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
  });

  if (isLoading) {
    return (
      <div className="space-y-6 pb-16">
        <Skel className="h-14 w-64" />
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[1,2,3,4,5,6,7,8].map(i => <Skel key={i} className="h-[108px]" />)}
        </div>
        <Skel className="h-32" />
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <Skel className="lg:col-span-2 h-[240px]" />
          <Skel className="h-[240px]" />
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { finance, ownership, portfolio, decisions, upcoming_events, weekly_priority } = data;
  const profit = finance.net ?? 0;
  const profitMargin = finance.month_income > 0 ? (profit / finance.month_income) * 100 : null;

  return (
    <motion.div variants={stagger} initial="hidden" animate="show" className="space-y-5 pb-16">

      {/* ── Header ── */}
      <motion.div variants={up} className="flex items-end justify-between">
        <div>
          <h1 className="text-[26px] font-bold text-white tracking-tight leading-tight">
            Good morning, Jake
          </h1>
          <p className="text-sm text-zinc-500 mt-0.5">Here's where Rafael's stands today.</p>
        </div>
        <p className="text-xs text-zinc-700 hidden md:block">{today}</p>
      </motion.div>

      {/* ── 8 KPIs ── */}
      <motion.div variants={stagger} className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <KPICard
          label="Today's Turnover"
          value={fmt(finance.today_income, true)}
          trend={null}
          trendLabel={finance.today_income > 0 ? 'Earned today' : 'Nothing recorded yet'}
          icon={Flame}
          accent={finance.today_income > 0}
        />
        <KPICard
          label="Month to Date"
          value={fmt(finance.month_income, true)}
          sub={finance.last_year_month_income > 0
            ? `vs ${fmt(finance.last_year_month_income, true)} last year`
            : undefined}
          trend={finance.yoy_growth_pct}
          trendLabel={finance.yoy_growth_pct !== null
            ? `${fmtPct(finance.yoy_growth_pct)} vs last year`
            : 'No prior year data'}
          icon={DollarSign}
        />
        <KPICard
          label="Growth vs Last Year"
          value={fmtPct(finance.yoy_growth_pct)}
          sub={finance.yoy_growth_pct !== null ? 'Same month, prior year' : 'Insufficient history'}
          trend={finance.yoy_growth_pct}
          icon={TrendingUp}
        />
        <KPICard
          label="Est. Operating Profit"
          value={fmt(profit, true)}
          sub={profitMargin !== null ? `${profitMargin.toFixed(0)}% margin` : undefined}
          trend={profit}
          trendLabel={profit >= 0 ? 'Profitable' : 'Loss this month'}
          icon={Zap}
        />
        <KPICard
          label="Current Ownership"
          value={ownership ? `${ownership.current_pct?.toFixed(1) ?? '—'}%` : '—'}
          sub={ownership ? ownership.company : 'Not set up'}
          trend={null}
          trendLabel={ownership?.target_pct ? `Target ${ownership.target_pct}%` : 'Set target in Share Tracker'}
          icon={Building2}
          dim={!ownership}
        />
        <KPICard
          label="Cash Position"
          value={fmt(finance.cash_position, true)}
          sub="All-time net balance"
          trend={finance.cash_position}
          trendLabel={finance.cash_position >= 0 ? 'Positive' : 'Negative'}
          icon={Landmark}
        />
        <KPICard
          label="Bookings Today"
          value={String(finance.bookings_today)}
          sub="Income entries recorded"
          trend={null}
          trendLabel={finance.bookings_today > 0 ? 'Active day' : 'None yet today'}
          icon={CalendarCheck}
          accent={finance.bookings_today > 0}
        />
        <KPICard
          label="Weekly Priority"
          value={weekly_priority ? '1 set' : 'None'}
          sub={weekly_priority
            ? weekly_priority.length > 40
              ? weekly_priority.substring(0, 40) + '…'
              : weekly_priority
            : 'Complete a CEO Review'}
          trend={null}
          trendLabel={weekly_priority ? 'From your last review' : 'Go to CEO Review →'}
          icon={Target}
          dim={!weekly_priority}
        />
      </motion.div>

      {/* ── CEO Brief ── */}
      <CEOBrief data={data} />

      {/* ── Chart + Events ── */}
      <motion.div variants={up} className="grid grid-cols-1 lg:grid-cols-3 gap-4">

        {/* Revenue chart */}
        <div className="lg:col-span-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
          <div className="flex items-start justify-between px-5 pt-5 pb-2">
            <div>
              <h2 className="text-sm font-semibold text-zinc-200">Revenue vs Expenses</h2>
              <p className="text-xs text-zinc-600 mt-0.5">Trailing 12 months</p>
            </div>
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium">
                <span className="w-2 h-2 rounded-full bg-indigo-400" />Revenue
              </span>
              <span className="flex items-center gap-1.5 text-[11px] text-zinc-500 font-medium">
                <span className="w-2 h-2 rounded-full bg-rose-400" />Expenses
              </span>
            </div>
          </div>
          {chartData.length > 0 ? (
            <ResponsiveContainer width="100%" height={185}>
              <AreaChart data={chartData} margin={{ top: 4, right: 20, left: 0, bottom: 0 }}>
                <defs>
                  <linearGradient id="dInc" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#818cf8" stopOpacity={0.35} />
                    <stop offset="100%" stopColor="#818cf8" stopOpacity={0.01} />
                  </linearGradient>
                  <linearGradient id="dExp" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#fb7185" stopOpacity={0.25} />
                    <stop offset="100%" stopColor="#fb7185" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="4 4" stroke="rgba(255,255,255,0.04)" vertical={false} />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#52525b' }} axisLine={false} tickLine={false} dy={6} />
                <Tooltip content={<ChartTip />} cursor={{ stroke: 'rgba(255,255,255,0.06)', strokeWidth: 1 }} />
                <Area type="monotone" dataKey="income" stroke="#818cf8" strokeWidth={2} fill="url(#dInc)" dot={false} activeDot={{ r: 3, fill: '#818cf8', strokeWidth: 0 }} />
                <Area type="monotone" dataKey="expenses" stroke="#fb7185" strokeWidth={1.5} fill="url(#dExp)" dot={false} activeDot={{ r: 3, fill: '#fb7185', strokeWidth: 0 }} />
              </AreaChart>
            </ResponsiveContainer>
          ) : (
            <div className="flex flex-col items-center justify-center h-48">
              <TrendingUp className="w-6 h-6 text-zinc-700 mb-2" strokeWidth={1.5} />
              <p className="text-sm text-zinc-600">Add transactions to see your revenue trend</p>
            </div>
          )}
        </div>

        {/* Recent transactions */}
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden flex flex-col">
          <div className="flex items-center gap-2 px-5 pt-5 pb-2">
            <span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-zinc-500">Recent Transactions</span>
            <div className="flex-1 h-px bg-white/[0.04]" />
          </div>
          {!finance.recent_transactions?.length ? (
            <div className="flex flex-col items-center justify-center flex-1 py-10">
              <DollarSign className="w-5 h-5 text-zinc-700 mb-2" strokeWidth={1.5} />
              <p className="text-xs text-zinc-600">No transactions yet</p>
            </div>
          ) : (
            <div className="flex-1 divide-y divide-white/[0.04] overflow-y-auto">
              {finance.recent_transactions.map((t: any) => (
                <div key={t.id} className="flex items-center gap-3 px-5 py-3 hover:bg-white/[0.02] transition-colors">
                  <div className={`w-1 h-1 rounded-full flex-shrink-0 ${t.type === 'income' ? 'bg-emerald-400' : 'bg-rose-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-zinc-200 truncate">{t.description}</div>
                    <div className="text-[11px] text-zinc-600">{fmtDate(t.date)}</div>
                  </div>
                  <div className={`text-[13px] font-semibold tabular-nums ${t.type === 'income' ? 'text-emerald-400' : 'text-zinc-400'}`}>
                    {t.type === 'income' ? '+' : '−'}{fmt(t.amount, true)}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </motion.div>

      {/* ── Bottom: Decisions + Events ── */}
      <motion.div variants={up} className="grid grid-cols-1 lg:grid-cols-2 gap-4">

        {/* Recent Decisions */}
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-5 pb-1">
            <span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-zinc-500">Recent Decisions</span>
            <div className="flex-1 h-px bg-white/[0.04]" />
            {(decisions.stats.find((s: any) => s.status === 'pending')?.count ?? 0) > 0 && (
              <span className="text-[10px] font-bold text-amber-400">
                {decisions.stats.find((s: any) => s.status === 'pending')?.count} pending
              </span>
            )}
          </div>
          {!decisions.recent?.length ? (
            <div className="flex items-center justify-center py-10">
              <p className="text-xs text-zinc-600">No decisions logged yet</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {decisions.recent.map((d: any) => (
                <div key={d.id} className="flex items-start gap-3 px-5 py-3.5 hover:bg-white/[0.02] transition-colors">
                  <div className={`w-1.5 h-1.5 rounded-full mt-1.5 flex-shrink-0 ${
                    d.status === 'decided' ? 'bg-emerald-400'
                    : d.status === 'revisited' ? 'bg-violet-400'
                    : 'bg-amber-400'}`} />
                  <div className="flex-1 min-w-0">
                    <div className="text-[13px] font-medium text-zinc-200">{d.title}</div>
                    <div className="text-[11px] text-zinc-600 mt-0.5">{fmtDate(d.date)}</div>
                  </div>
                  <span className={`text-[9px] font-bold uppercase tracking-widest flex-shrink-0 mt-0.5 ${
                    d.status === 'decided' ? 'text-emerald-400'
                    : d.status === 'revisited' ? 'text-violet-400'
                    : 'text-amber-400'}`}>{d.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Upcoming Events */}
        <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] overflow-hidden">
          <div className="flex items-center gap-2 px-5 pt-5 pb-1">
            <span className="text-[10px] font-semibold tracking-[0.13em] uppercase text-zinc-500">Upcoming Events</span>
            <div className="flex-1 h-px bg-white/[0.04]" />
          </div>
          {!upcoming_events?.length ? (
            <div className="flex items-center justify-center py-10">
              <p className="text-xs text-zinc-600">No upcoming events scheduled</p>
            </div>
          ) : (
            <div className="divide-y divide-white/[0.04]">
              {upcoming_events.map((ev: any) => {
                const d = new Date(ev.date + 'T00:00:00');
                return (
                  <div key={ev.id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-white/[0.02] transition-colors">
                    <div className="flex-shrink-0 text-center w-8">
                      <div className="text-[9px] font-bold uppercase text-zinc-700">
                        {d.toLocaleDateString('en-GB', { month: 'short' })}
                      </div>
                      <div className="text-lg font-bold text-zinc-300 leading-tight tabular-nums">{d.getDate()}</div>
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-[13px] font-medium text-zinc-200 truncate">{ev.title}</div>
                      {ev.time && <div className="text-[11px] text-zinc-600 mt-0.5">{ev.time}</div>}
                    </div>
                    <span className="text-[9px] font-bold uppercase tracking-widest text-zinc-600">{ev.category}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
