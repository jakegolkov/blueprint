import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

type Review = {
  id: number; week_of: string;
  wins: string | null; challenges: string | null; priorities: string | null;
  energy_level: number | null; overall_score: number | null; notes: string | null;
  biggest_win: string | null; biggest_mistake: string | null; biggest_lesson: string | null;
  biggest_opportunity: string | null; biggest_risk: string | null;
  one_priority: string | null; ceo_notes: string | null;
  created_at: string; updated_at: string;
};

router.get("/reviews", (_req, res) => {
  res.json(db.prepare("SELECT * FROM weekly_reviews ORDER BY week_of DESC").all());
});

router.get("/reviews/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM weekly_reviews WHERE id=?").get(req.params.id);
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(row);
});

router.post("/reviews", (req, res) => {
  const {
    week_of, wins, challenges, priorities, energy_level, overall_score, notes,
    biggest_win, biggest_mistake, biggest_lesson, biggest_opportunity,
    biggest_risk, one_priority, ceo_notes,
  } = req.body as Partial<Review>;
  if (!week_of) { res.status(400).json({ error: "week_of is required" }); return; }
  const r = db.prepare(`
    INSERT INTO weekly_reviews
      (week_of, wins, challenges, priorities, energy_level, overall_score, notes,
       biggest_win, biggest_mistake, biggest_lesson, biggest_opportunity,
       biggest_risk, one_priority, ceo_notes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(
    week_of, wins??null, challenges??null, priorities??null,
    energy_level??null, overall_score??null, notes??null,
    biggest_win??null, biggest_mistake??null, biggest_lesson??null,
    biggest_opportunity??null, biggest_risk??null, one_priority??null, ceo_notes??null,
  );
  res.status(201).json(db.prepare("SELECT * FROM weekly_reviews WHERE id=?").get(r.lastInsertRowid));
});

router.put("/reviews/:id", (req, res) => {
  const { id } = req.params;
  if (!db.prepare("SELECT id FROM weekly_reviews WHERE id=?").get(id)) {
    res.status(404).json({ error: "Not found" }); return;
  }
  const {
    week_of, wins, challenges, priorities, energy_level, overall_score, notes,
    biggest_win, biggest_mistake, biggest_lesson, biggest_opportunity,
    biggest_risk, one_priority, ceo_notes,
  } = req.body as Partial<Review>;
  db.prepare(`
    UPDATE weekly_reviews SET
      week_of=COALESCE(?,week_of),
      wins=?, challenges=?, priorities=?,
      energy_level=COALESCE(?,energy_level),
      overall_score=COALESCE(?,overall_score),
      notes=?,
      biggest_win=?, biggest_mistake=?, biggest_lesson=?,
      biggest_opportunity=?, biggest_risk=?, one_priority=?, ceo_notes=?,
      updated_at=datetime('now')
    WHERE id=?
  `).run(
    week_of??null, wins??null, challenges??null, priorities??null,
    energy_level??null, overall_score??null, notes??null,
    biggest_win??null, biggest_mistake??null, biggest_lesson??null,
    biggest_opportunity??null, biggest_risk??null, one_priority??null, ceo_notes??null,
    id,
  );
  res.json(db.prepare("SELECT * FROM weekly_reviews WHERE id=?").get(id));
});

router.delete("/reviews/:id", (req, res) => {
  const r = db.prepare("DELETE FROM weekly_reviews WHERE id=?").run(req.params.id);
  if (r.changes === 0) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ success: true });
});

export default router;
