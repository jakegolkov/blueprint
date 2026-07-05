import { Router } from "express";
import {
  isPasswordSet,
  verifyPassword,
  getPasswordHash,
  setPassword,
  signToken,
} from "../lib/auth.js";
import { requireAuth } from "../middlewares/auth.js";

const router = Router();

// Check if password is set (for first-run setup flow)
router.get("/auth/status", (_req, res) => {
  res.json({ passwordSet: isPasswordSet() });
});

// First-run: set initial password
router.post("/auth/setup", (req, res) => {
  if (isPasswordSet()) {
    res.status(400).json({ error: "Password already configured" });
    return;
  }
  const { password } = req.body as { password?: string };
  if (!password || password.length < 6) {
    res.status(400).json({ error: "Password must be at least 6 characters" });
    return;
  }
  setPassword(password);
  const token = signToken({ role: "admin" });
  res.json({ token });
});

// Login
router.post("/auth/login", (req, res) => {
  const { password } = req.body as { password?: string };
  if (!password) {
    res.status(400).json({ error: "Password required" });
    return;
  }
  const hash = getPasswordHash();
  if (!hash) {
    res.status(400).json({ error: "No password configured — please set up first" });
    return;
  }
  if (!verifyPassword(password, hash)) {
    res.status(401).json({ error: "Incorrect password" });
    return;
  }
  const token = signToken({ role: "admin" });
  res.json({ token });
});

// Verify current session
router.get("/auth/me", requireAuth, (_req, res) => {
  res.json({ authenticated: true });
});

// Change password
router.post("/auth/change-password", requireAuth, (req, res) => {
  const { currentPassword, newPassword } = req.body as {
    currentPassword?: string;
    newPassword?: string;
  };
  const hash = getPasswordHash();
  if (!hash || !currentPassword || !verifyPassword(currentPassword, hash)) {
    res.status(401).json({ error: "Current password incorrect" });
    return;
  }
  if (!newPassword || newPassword.length < 6) {
    res.status(400).json({ error: "New password must be at least 6 characters" });
    return;
  }
  setPassword(newPassword);
  res.json({ success: true });
});

export default router;
