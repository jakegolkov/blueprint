import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

type Transaction = {
  id: number;
  date: string;
  description: string;
  amount: number;
  category: string;
  type: "income" | "expense";
  notes: string | null;
  created_at: string;
};

// List all transactions (optional filter by type/category)
router.get("/finance/transactions", (req, res) => {
  const { type, category, limit = "100", offset = "0" } = req.query as Record<string, string>;
  let query = "SELECT * FROM finance_transactions WHERE 1=1";
  const params: (string | number)[] = [];
  if (type) { query += " AND type = ?"; params.push(type); }
  if (category) { query += " AND category = ?"; params.push(category); }
  query += " ORDER BY date DESC, id DESC LIMIT ? OFFSET ?";
  params.push(Number(limit), Number(offset));
  const rows = db.prepare(query).all(...params) as Transaction[];
  res.json(rows);
});

// Get summary stats
router.get("/finance/summary", (_req, res) => {
  const totals = db.prepare(`
    SELECT
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END), 0) AS total_income,
      COALESCE(SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END), 0) AS total_expenses,
      COALESCE(SUM(CASE WHEN type = 'income' THEN amount ELSE -amount END), 0) AS net
    FROM finance_transactions
  `).get() as { total_income: number; total_expenses: number; net: number };

  const byCategory = db.prepare(`
    SELECT category, type, SUM(amount) as total
    FROM finance_transactions
    GROUP BY category, type
    ORDER BY total DESC
  `).all() as { category: string; type: string; total: number }[];

  const monthly = db.prepare(`
    SELECT
      strftime('%Y-%m', date) AS month,
      SUM(CASE WHEN type = 'income' THEN amount ELSE 0 END) AS income,
      SUM(CASE WHEN type = 'expense' THEN amount ELSE 0 END) AS expenses
    FROM finance_transactions
    GROUP BY month
    ORDER BY month DESC
    LIMIT 12
  `).all() as { month: string; income: number; expenses: number }[];

  res.json({ totals, byCategory, monthly });
});

// Create transaction
router.post("/finance/transactions", (req, res) => {
  const { date, description, amount, category = "Uncategorized", type, notes } = req.body as {
    date?: string; description?: string; amount?: number; category?: string;
    type?: string; notes?: string;
  };
  if (!date || !description || amount === undefined || !type) {
    res.status(400).json({ error: "date, description, amount, and type are required" });
    return;
  }
  if (!["income", "expense"].includes(type)) {
    res.status(400).json({ error: "type must be income or expense" });
    return;
  }
  const result = db.prepare(`
    INSERT INTO finance_transactions (date, description, amount, category, type, notes)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(date, description, amount, category, type, notes ?? null);
  const row = db.prepare("SELECT * FROM finance_transactions WHERE id = ?").get(result.lastInsertRowid) as Transaction;
  res.status(201).json(row);
});

// Update transaction
router.put("/finance/transactions/:id", (req, res) => {
  const { id } = req.params;
  const existing = db.prepare("SELECT * FROM finance_transactions WHERE id = ?").get(id);
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  const { date, description, amount, category, type, notes } = req.body as Partial<Transaction>;
  db.prepare(`
    UPDATE finance_transactions
    SET date = COALESCE(?, date),
        description = COALESCE(?, description),
        amount = COALESCE(?, amount),
        category = COALESCE(?, category),
        type = COALESCE(?, type),
        notes = ?
    WHERE id = ?
  `).run(date ?? null, description ?? null, amount ?? null, category ?? null, type ?? null, notes ?? null, id);
  const row = db.prepare("SELECT * FROM finance_transactions WHERE id = ?").get(id) as Transaction;
  res.json(row);
});

// Delete transaction
router.delete("/finance/transactions/:id", (req, res) => {
  const { id } = req.params;
  const result = db.prepare("DELETE FROM finance_transactions WHERE id = ?").run(id);
  if (result.changes === 0) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ success: true });
});

export default router;
