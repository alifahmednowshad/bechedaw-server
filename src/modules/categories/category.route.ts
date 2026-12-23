import { Router } from "express";
import { verifyToken } from "../../middlewares/auth";
import { requireRole } from "../../middlewares/role";
import * as c from "./category.controller";

export const publicCategoryRouter = Router();
publicCategoryRouter.get("/", c.getActiveCategories);

export const adminCategoryRouter = Router();
adminCategoryRouter.use(verifyToken, requireRole("admin"));
adminCategoryRouter.get("/", c.getAllCategories);
adminCategoryRouter.post("/", c.createCategory);
adminCategoryRouter.patch("/:id", c.updateCategory);
adminCategoryRouter.delete("/:id", c.deleteCategory);
