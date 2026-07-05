import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

router.get("/dashboard/summary", (_req, res) => {
  // ── This month ─────────────────────────────────
  const monthTotals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) AS total_income,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) AS total_expenses,
      COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) AS net
    FROM finance_transactions
    WHERE strftime('%Y-%m', date) = strftime('%Y-%m', 'now')
  `).get() as { total_income: number; total_expenses: number; net: number };

  // ── Today ─────────────────────────────────────
  const todayIncome = (db.prepare(`
    SELECT COALESCE(SUM(amount),0) AS v
    FROM finance_transactions WHERE date=date('now') AND type='income'
  `).get() as { v: number }).v;

  // Bookings today = count of income entries today
  const bookingsToday = (db.prepare(`
    SELECT COUNT(*) AS v FROM finance_transactions
    WHERE date=date('now') AND type='income'
  `).get() as { v: number }).v;

  // ── YoY ───────────────────────────────────────
  const lastYearIncome = (db.prepare(`
    SELECT COALESCE(SUM(amount),0) AS v
    FROM finance_transactions
    WHERE strftime('%Y-%m', date) = strftime('%Y', 'now', '-1 year') || '-' || strftime('%m', 'now')
      AND type='income'
  `).get() as { v: number }).v;

  const yoyGrowthPct = lastYearIncome > 0
    ? ((monthTotals.total_income - lastYearIncome) / lastYearIncome) * 100
    : null;

  // ── Cash position (all-time net) ──────────────
  const cashPosition = (db.prepare(`
    SELECT COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE -amount END),0) AS v
    FROM finance_transactions
  `).get() as { v: number }).v;

  // ── Monthly trend (12 months) ─────────────────
  const monthlyTrend = db.prepare(`
    SELECT strftime('%Y-%m', date) AS month,
      COALESCE(SUM(CASE WHEN type='income' THEN amount ELSE 0 END),0) AS income,
      COALESCE(SUM(CASE WHEN type='expense' THEN amount ELSE 0 END),0) AS expenses
    FROM finance_transactions
    WHERE date >= date('now','-12 months')
    GROUP BY month ORDER BY month ASC
  `).all() as { month: string; income: number; expenses: number }[];

  // ── Recent transactions ───────────────────────
  const recentTransactions = db.prepare(
    "SELECT * FROM finance_transactions ORDER BY date DESC, id DESC LIMIT 6"
  ).all();

  // ── Ownership (first share row with ownership_pct set) ────────────
  const ownershipRow = db.prepare(
    "SELECT * FROM shares WHERE ownership_pct IS NOT NULL ORDER BY updated_at DESC LIMIT 1"
  ).get() as {
    company: string; ownership_pct: number; target_ownership_pct: number | null;
    company_valuation: number | null; purchase_price: number | null;
    monthly_payment: number | null; timeline_months: number | null;
  } | undefined;

  // Also compute portfolio stats from all shares
  const allShares = db.prepare("SELECT * FROM shares").all() as {
    shares_count: number; avg_cost: number; current_price: number | null;
    ownership_pct: number | null;
  }[];
  const totalPortfolioValue = allShares.reduce((s,r) => s + r.shares_count*(r.current_price??r.avg_cost),0);
  const totalPortfolioCost  = allShares.reduce((s,r) => s + r.shares_count*r.avg_cost,0);

  // ── Latest review ─────────────────────────────
  const latestReview = db.prepare(
    "SELECT * FROM weekly_reviews ORDER BY week_of DESC LIMIT 1"
  ).get() as any | undefined;

  const weeklyPriority = latestReview?.one_priority ?? latestReview?.priorities ?? null;

  // ── Decisions ─────────────────────────────────
  const decisionStats = db.prepare(
    "SELECT status, COUNT(*) as count FROM decisions GROUP BY status"
  ).all() as { status: string; count: number }[];

  const recentDecisionsRaw = db.prepare(
    "SELECT * FROM decisions ORDER BY date DESC, id DESC LIMIT 5"
  ).all() as { options: string; tags: string }[];
  const recentDecisions = recentDecisionsRaw.map(d => ({
    ...d,
    options: JSON.parse(d.options || "[]"),
    tags: JSON.parse(d.tags || "[]"),
  }));

  // ── Upcoming events ───────────────────────────
  const upcomingEvents = db.prepare(`
    SELECT * FROM events WHERE date>=date('now')
    ORDER BY date ASC, time ASC LIMIT 5
  `).all();

  res.json({
    finance: {
      today_income: todayIncome,
      month_income: monthTotals.total_income,
      month_expenses: monthTotals.total_expenses,
      net: monthTotals.net,
      last_year_month_income: lastYearIncome,
      yoy_growth_pct: yoyGrowthPct,
      operating_profit_margin: monthTotals.total_income > 0
        ? (monthTotals.net / monthTotals.total_income) * 100 : null,
      cash_position: cashPosition,
      bookings_today: bookingsToday,
      monthly_trend: monthlyTrend,
      recent_transactions: recentTransactions,
    },
    ownership: ownershipRow ? {
      company: ownershipRow.company,
      current_pct: ownershipRow.ownership_pct,
      target_pct: ownershipRow.target_ownership_pct,
      company_valuation: ownershipRow.company_valuation,
      purchase_price: ownershipRow.purchase_price,
      monthly_payment: ownershipRow.monthly_payment,
      timeline_months: ownershipRow.timeline_months,
    } : null,
    portfolio: {
      total_value: totalPortfolioValue,
      total_cost: totalPortfolioCost,
      total_gain: totalPortfolioValue - totalPortfolioCost,
      total_gain_pct: totalPortfolioCost > 0 ? ((totalPortfolioValue-totalPortfolioCost)/totalPortfolioCost)*100 : 0,
      holdings_count: allShares.length,
    },
    latest_review: latestReview ?? null,
    weekly_priority: weeklyPriority,
    decisions: { stats: decisionStats, recent: recentDecisions },
    upcoming_events: upcomingEvents,
  });
});

export default router;
