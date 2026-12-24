import { Router } from "express";
import { verifyToken } from "./middlewares/auth";
import {
  publicCategoryRouter,
  adminCategoryRouter,
} from "./modules/categories/category.route";
import {
  publicListingRouter,
  sellerListingRouter,
  adminListingRouter,
} from "./modules/listings/listing.route";
import {
  userApplicationRouter,
  adminSellerRouter,
} from "./modules/sellerApplications/sellerApplication.route";
import notificationRouter from "./modules/notifications/notification.route";

const router = Router();

router.get("/me", verifyToken, (req, res) => {
  res.json({ user: req.user });
});

router.use("/categories", publicCategoryRouter);
router.use("/listings", publicListingRouter);
router.use("/seller/listings", sellerListingRouter);
router.use("/seller-applications", userApplicationRouter);
router.use("/notifications", notificationRouter);

router.use("/admin/categories", adminCategoryRouter);
router.use("/admin/listings", adminListingRouter);
router.use("/admin/sellers", adminSellerRouter);

export default router;
