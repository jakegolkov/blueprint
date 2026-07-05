import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

type Event = {
  id: number;
  title: string;
  date: string;
  time: string | null;
  description: string | null;
  category: string;
  created_at: string;
  updated_at: string;
};

router.get("/events", (req, res) => {
  const { upcoming } = req.query as { upcoming?: string };
  let query = "SELECT * FROM events";
  if (upcoming === "true") {
    query += " WHERE date >= date('now')";
  }
  query += " ORDER BY date ASC, time ASC";
  const rows = db.prepare(query).all() as Event[];
  res.json(rows);
});

router.post("/events", (req, res) => {
  const { title, date, time, description, category = "general" } = req.body as {
    title?: string; date?: string; time?: string; description?: string; category?: string;
  };
  if (!title || !date) {
    res.status(400).json({ error: "title and date are required" });
    return;
  }
  const result = db.prepare(`
    INSERT INTO events (title, date, time, description, category)
    VALUES (?, ?, ?, ?, ?)
  `).run(title, date, time ?? null, description ?? null, category);
  const row = db.prepare("SELECT * FROM events WHERE id = ?").get(result.lastInsertRowid) as Event;
  res.status(201).json(row);
});

router.put("/events/:id", (req, res) => {
  const { id } = req.params;
  const existing = db.prepare("SELECT * FROM events WHERE id = ?").get(id);
  if (!existing) { res.status(404).json({ error: "Not found" }); return; }
  const { title, date, time, description, category } = req.body as Partial<Event>;
  db.prepare(`
    UPDATE events SET
      title = COALESCE(?, title),
      date = COALESCE(?, date),
      time = ?,
      description = ?,
      category = COALESCE(?, category),
      updated_at = datetime('now')
    WHERE id = ?
  `).run(title ?? null, date ?? null, time ?? null, description ?? null, category ?? null, id);
  const row = db.prepare("SELECT * FROM events WHERE id = ?").get(id) as Event;
  res.json(row);
});

router.delete("/events/:id", (req, res) => {
  const result = db.prepare("DELETE FROM events WHERE id = ?").run(req.params.id);
  if (result.changes === 0) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ success: true });
});

export default router;
