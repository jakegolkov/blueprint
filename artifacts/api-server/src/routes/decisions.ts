import { Router } from "express";
import db from "../lib/db.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();
router.use(requireAuth);

type Decision = {
  id: number; title: string; context: string | null;
  options: string; chosen_option: string | null; rationale: string | null;
  expected_outcome: string | null; actual_outcome: string | null;
  lessons_learned: string | null;
  tags: string; status: "pending" | "decided" | "revisited";
  date: string; created_at: string; updated_at: string;
};

function parse(row: Decision) {
  return { ...row, options: JSON.parse(row.options||"[]"), tags: JSON.parse(row.tags||"[]") };
}

router.get("/decisions", (req, res) => {
  const { status, tag } = req.query as { status?: string; tag?: string };
  let q = "SELECT * FROM decisions WHERE 1=1";
  const p: string[] = [];
  if (status) { q += " AND status=?"; p.push(status); }
  q += " ORDER BY date DESC, id DESC";
  const rows = (db.prepare(q).all(...p) as Decision[]).map(parse);
  res.json(tag ? rows.filter(r => (r.tags as string[]).includes(tag)) : rows);
});

router.get("/decisions/:id", (req, res) => {
  const row = db.prepare("SELECT * FROM decisions WHERE id=?").get(req.params.id) as Decision|undefined;
  if (!row) { res.status(404).json({ error: "Not found" }); return; }
  res.json(parse(row));
});

router.post("/decisions", (req, res) => {
  const {
    title, context, options=[], chosen_option, rationale,
    expected_outcome, actual_outcome, lessons_learned,
    tags=[], status="pending", date,
  } = req.body as {
    title?: string; context?: string; options?: string[]; chosen_option?: string;
    rationale?: string; expected_outcome?: string; actual_outcome?: string;
    lessons_learned?: string; tags?: string[]; status?: string; date?: string;
  };
  if (!title) { res.status(400).json({ error: "title is required" }); return; }
  const r = db.prepare(`
    INSERT INTO decisions
      (title,context,options,chosen_option,rationale,expected_outcome,
       actual_outcome,lessons_learned,tags,status,date)
    VALUES (?,?,?,?,?,?,?,?,?,?,COALESCE(?,date('now')))
  `).run(
    title, context??null, JSON.stringify(options), chosen_option??null,
    rationale??null, expected_outcome??null, actual_outcome??null,
    lessons_learned??null, JSON.stringify(tags), status, date??null,
  );
  res.status(201).json(parse(db.prepare("SELECT * FROM decisions WHERE id=?").get(r.lastInsertRowid) as Decision));
});

router.put("/decisions/:id", (req, res) => {
  const { id } = req.params;
  if (!db.prepare("SELECT id FROM decisions WHERE id=?").get(id)) {
    res.status(404).json({ error: "Not found" }); return;
  }
  const {
    title, context, options, chosen_option, rationale,
    expected_outcome, actual_outcome, lessons_learned,
    tags, status, date,
  } = req.body as Partial<{
    title: string; context: string; options: string[]; chosen_option: string;
    rationale: string; expected_outcome: string; actual_outcome: string;
    lessons_learned: string; tags: string[]; status: string; date: string;
  }>;
  db.prepare(`
    UPDATE decisions SET
      title=COALESCE(?,title), context=?, options=COALESCE(?,options),
      chosen_option=?, rationale=?, expected_outcome=?, actual_outcome=?,
      lessons_learned=?, tags=COALESCE(?,tags), status=COALESCE(?,status),
      date=COALESCE(?,date), updated_at=datetime('now')
    WHERE id=?
  `).run(
    title??null, context??null, options?JSON.stringify(options):null,
    chosen_option??null, rationale??null, expected_outcome??null, actual_outcome??null,
    lessons_learned??null, tags?JSON.stringify(tags):null, status??null, date??null,
    id,
  );
  res.json(parse(db.prepare("SELECT * FROM decisions WHERE id=?").get(id) as Decision));
});

router.delete("/decisions/:id", (req, res) => {
  const r = db.prepare("DELETE FROM decisions WHERE id=?").run(req.params.id);
  if (r.changes === 0) { res.status(404).json({ error: "Not found" }); return; }
  res.json({ success: true });
});

export default router;
