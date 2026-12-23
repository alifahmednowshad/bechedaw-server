import { Router } from "express";
import { verifyToken } from "./middlewares/auth";
import { requireRole, requireApprovedSeller } from "./middlewares/role";

const router = Router();

router.get("/me", verifyToken, (req, res) => {
  res.json({ user: req.user });
});
router.get("/admin/ping", verifyToken, requireRole("admin"), (_req, res) => {
  res.json({ message: "Hello admin" });
});
router.get("/seller/ping", verifyToken, requireApprovedSeller, (_req, res) => {
  res.json({ message: "Hello approved seller" });
});

export default router;
