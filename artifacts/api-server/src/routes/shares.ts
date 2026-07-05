import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

type Share = {
  id: number; company: string; ticker: string;
  shares_count: number; avg_cost: number; current_price: number | null;
  sector: string | null; notes: string | null;
  ownership_pct: number | null; target_ownership_pct: number | null;
  company_valuation: number | null; purchase_price: number | null;
  installment_plan: string | null; monthly_payment: number | null;
  timeline_months: number | null; meetings: string | null; documents: string | null;
  created_at: string; updated_at: string;
};

router.get("/shares", (_req, res) => {
  const rows = db.prepare("SELECT * FROM shares ORDER BY company ASC").all() as Share[];
  const total_value = rows.reduce((s,r) => s + r.shares_count*(r.current_price??r.avg_cost), 0);
  const total_cost  = rows.reduce((s,r) => s + r.shares_count*r.avg_cost, 0);
  const total_gain  = total_value - total_cost;
  const total_gain_pct = total_cost > 0 ? (total_gain/total_cost)*100 : 0;
  res.json({ shares: rows, summary: { total_value, total_cost, total_gain, total_gain_pct } });
});

router.get("/shares/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM shares WHERE id=?").get(req.params.id);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.post("/shares", (req, res) => {
  const {
    company, ticker="", shares_count=0, avg_cost=0, current_price,
    sector, notes, ownership_pct, target_ownership_pct,
    company_valuation, purchase_price, installment_plan,
    monthly_payment, timeline_months, meetings, documents,
  } = req.body as Partial<Share>;
  if (!company) { res.status(400).json({ error: "company is required" }); return; }
  const r = db.prepare(`
    INSERT INTO shares
      (company,ticker,shares_count,avg_cost,current_price,sector,notes,
       ownership_pct,target_ownership_pct,company_valuation,purchase_price,
       installment_plan,monthly_payment,timeline_months,meetings,documents)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    company, (ticker||"").toUpperCase(), shares_count, avg_cost, current_price??null,
    sector??null, notes??null, ownership_pct??null, target_ownership_pct??null,
    company_valuation??null, purchase_price??null, installment_plan??null,
    monthly_payment??null, timeline_months??null, meetings??null, documents??null,
  );
  res.status(201).json(db.prepare("SELECT * FROM shares WHERE id=?").get(r.lastInsertRowid));
});

router.put("/shares/:id", (req, res) => {
  const { id } = req.params;
  if (!db.prepare("SELECT id FROM shares WHERE id=?").get(id)) {
    res.status(404).json({ error: "Not found" }); return;
  }
  const {
    company, ticker, shares_count, avg_cost, current_price,
    sector, notes, ownership_pct, target_ownership_pct,
    company_valuation, purchase_price, installment_plan,
    monthly_payment, timeline_months, meetings, documents,
  } = req.body as Partial<Share>;
  db.prepare(`
    UPDATE shares SET
      company=COALESCE(?,company), ticker=COALESCE(?,ticker),
      shares_count=COALESCE(?,shares_count), avg_cost=COALESCE(?,avg_cost),
      current_price=?, sector=?, notes=?,
      ownership_pct=?, target_ownership_pct=?,
      company_valuation=?, purchase_price=?,
      installment_plan=?, monthly_payment=?, timeline_months=?,
      meetings=?, documents=?,
      updated_at=datetime('now')
    WHERE id=?
  `).run(
    company??null, ticker??null, shares_count??null, avg_cost??null,
    current_price??null, sector??null, notes??null,
    ownership_pct??null, target_ownership_pct??null,
    company_valuation??null, purchase_price??null,
    installment_plan??null, monthly_payment??null, timeline_months??null,
    meetings??null, documents??null,
    id,
  );
  res.json(db.prepare("SELECT * FROM shares WHERE id=?").get(id));
});

router.delete("/shares/:id", (req, res) => {
  const r = db.prepare("DELETE FROM shares WHERE id=?").run(req.params.id);
  if (r.changes === 0) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ success: true });
});

export default router;
