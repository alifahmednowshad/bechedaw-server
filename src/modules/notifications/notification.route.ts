import { Router } from "express";
import { verifyToken } from "../../middlewares/auth";
import { NotificationModel } from "./notification.model";

const router = Router();
router.use(verifyToken);

router.get("/", async (req, res) => {
  const data = await NotificationModel.find({ userId: req.user!.id })
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  const unread = data.filter((n: any) => !n.isRead).length;
  res.json({ data, unread });
});

router.patch("/read-all", async (req, res) => {
  await NotificationModel.updateMany(
    { userId: req.user!.id, isRead: false },
    { isRead: true },
  );
  res.json({ message: "Marked as read" });
});

export default router;
