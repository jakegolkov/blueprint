const BASE = '/api';

export async function apiFetch<T>(path: string, options?: RequestInit): Promise<T> {
  const token = localStorage.getItem('blueprint_token');
  const res = await fetch(BASE + path, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options?.headers ?? {}),
    },
  });
  if (!res.ok) {
    let msg = await res.text();
    try { const j = JSON.parse(msg); if (j.error) msg = j.error; } catch {}
    throw new Error(msg);
  }
  return res.json() as Promise<T>;
}

// ─── Types ───────────────────────────────────────────────────────────────────

export interface Transaction {
  id: number; date: string; description: string; amount: number;
  category: string; type: 'income' | 'expense'; notes: string | null; created_at: string;
}

export interface WeeklyReview {
  id: number; week_of: string;
  wins: string | null; challenges: string | null; priorities: string | null;
  energy_level: number | null; overall_score: number | null; notes: string | null;
  biggest_win: string | null; biggest_mistake: string | null; biggest_lesson: string | null;
  biggest_opportunity: string | null; biggest_risk: string | null;
  one_priority: string | null; ceo_notes: string | null;
  created_at: string; updated_at: string;
}

export interface Decision {
  id: number; title: string; context: string | null;
  options: string[]; chosen_option: string | null; rationale: string | null;
  expected_outcome: string | null; actual_outcome: string | null;
  lessons_learned: string | null;
  tags: string[]; status: 'pending' | 'decided' | 'revisited';
  date: string; created_at: string; updated_at: string;
}

export interface Share {
  id: number; company: string; ticker: string;
  shares_count: number; avg_cost: number; current_price: number | null;
  sector: string | null; notes: string | null;
  ownership_pct: number | null; target_ownership_pct: number | null;
  company_valuation: number | null; purchase_price: number | null;
  installment_plan: string | null; monthly_payment: number | null;
  timeline_months: number | null; meetings: string | null; documents: string | null;
  created_at: string; updated_at: string;
}

export interface Event {
  id: number; title: string; date: string; time: string | null;
  description: string | null; category: string; created_at: string; updated_at: string;
}

export interface DashboardSummary {
  finance: {
    today_income: number; month_income: number; month_expenses: number; net: number;
    last_year_month_income: number; yoy_growth_pct: number | null;
    operating_profit_margin: number | null;
    cash_position: number; bookings_today: number;
    monthly_trend: { month: string; income: number; expenses: number }[];
    recent_transactions: Transaction[];
  };
  ownership: {
    company: string; current_pct: number; target_pct: number | null;
    company_valuation: number | null; purchase_price: number | null;
    monthly_payment: number | null; timeline_months: number | null;
  } | null;
  portfolio: {
    total_value: number; total_cost: number; total_gain: number;
    total_gain_pct: number; holdings_count: number;
  };
  latest_review: WeeklyReview | null;
  weekly_priority: string | null;
  decisions: { stats: { status: string; count: number }[]; recent: Decision[] };
  upcoming_events: Event[];
}

// ─── Auth ────────────────────────────────────────────────────────────────────

export const auth = {
  status: () => apiFetch<{ passwordSet: boolean }>('/auth/status'),
  me: () => apiFetch<{ authenticated: boolean }>('/auth/me'),
  setup: (password: string) => apiFetch<{ token: string }>('/auth/setup', {
    method: 'POST', body: JSON.stringify({ password }),
  }),
  login: (password: string) => apiFetch<{ token: string }>('/auth/login', {
    method: 'POST', body: JSON.stringify({ password }),
  }),
};

// ─── Dashboard ───────────────────────────────────────────────────────────────

export const dashboard = {
  summary: () => apiFetch<DashboardSummary>('/dashboard/summary'),
};

// ─── Finance ─────────────────────────────────────────────────────────────────

export const finance = {
  transactions: (p?: { type?: string; category?: string }) => {
    const q = p ? '?' + new URLSearchParams(p as Record<string, string>).toString() : '';
    return apiFetch<Transaction[]>(`/finance/transactions${q}`);
  },
  summary: () => apiFetch<{
    totals: { total_income: number; total_expenses: number; net: number };
    byCategory: { category: string; type: string; total: number }[];
    monthly: { month: string; income: number; expenses: number }[];
  }>('/finance/summary'),
  create: (data: Partial<Transaction>) =>
    apiFetch<Transaction>('/finance/transactions', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Transaction>) =>
    apiFetch<Transaction>(`/finance/transactions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: number) =>
    apiFetch<{ success: boolean }>(`/finance/transactions/${id}`, { method: 'DELETE' }),
};

// ─── Reviews ─────────────────────────────────────────────────────────────────

export const reviews = {
  list: () => apiFetch<WeeklyReview[]>('/reviews'),
  get: (id: number) => apiFetch<WeeklyReview>(`/reviews/${id}`),
  create: (data: Partial<WeeklyReview>) =>
    apiFetch<WeeklyReview>('/reviews', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<WeeklyReview>) =>
    apiFetch<WeeklyReview>(`/reviews/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: number) =>
    apiFetch<{ success: boolean }>(`/reviews/${id}`, { method: 'DELETE' }),
};

// ─── Shares ──────────────────────────────────────────────────────────────────

export const shares = {
  list: () => apiFetch<{
    shares: Share[];
    summary: { total_value: number; total_cost: number; total_gain: number; total_gain_pct: number };
  }>('/shares'),
  get: (id: number) => apiFetch<Share>(`/shares/${id}`),
  create: (data: Partial<Share>) =>
    apiFetch<Share>('/shares', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Share>) =>
    apiFetch<Share>(`/shares/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: number) =>
    apiFetch<{ success: boolean }>(`/shares/${id}`, { method: 'DELETE' }),
};

// ─── Decisions ───────────────────────────────────────────────────────────────

export const decisions = {
  list: (p?: { status?: string; tag?: string }) => {
    const q = p ? '?' + new URLSearchParams(p as Record<string, string>).toString() : '';
    return apiFetch<Decision[]>(`/decisions${q}`);
  },
  get: (id: number) => apiFetch<Decision>(`/decisions/${id}`),
  create: (data: Partial<Decision>) =>
    apiFetch<Decision>('/decisions', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Decision>) =>
    apiFetch<Decision>(`/decisions/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: number) =>
    apiFetch<{ success: boolean }>(`/decisions/${id}`, { method: 'DELETE' }),
};

// ─── Events ──────────────────────────────────────────────────────────────────

export const events = {
  list: (upcoming?: boolean) =>
    apiFetch<Event[]>(`/events${upcoming ? '?upcoming=true' : ''}`),
  create: (data: Partial<Event>) =>
    apiFetch<Event>('/events', { method: 'POST', body: JSON.stringify(data) }),
  update: (id: number, data: Partial<Event>) =>
    apiFetch<Event>(`/events/${id}`, { method: 'PUT', body: JSON.stringify(data) }),
  remove: (id: number) =>
    apiFetch<{ success: boolean }>(`/events/${id}`, { method: 'DELETE' }),
};
