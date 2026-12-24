import { Router } from "express";
import { verifyToken } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import * as c from "./sellerApplication.controller";

export const userApplicationRouter = Router();
userApplicationRouter.use(verifyToken, requireRole("user"));
userApplicationRouter.get("/", c.getMyApplication);
userApplicationRouter.post("/", c.applyToSell);

export const adminSellerRouter = Router();
adminSellerRouter.use(verifyToken, requireRole("admin"));
adminSellerRouter.get("/applications", c.adminListApplications);
adminSellerRouter.patch("/applications/:id", c.adminReviewApplication);
adminSellerRouter.get("/", c.adminListSellers);
adminSellerRouter.patch("/:id/status", c.adminSetSellerStatus);
