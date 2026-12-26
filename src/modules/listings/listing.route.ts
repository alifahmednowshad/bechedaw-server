import { Router } from "express";
import { verifyToken } from "../../middlewares/auth";
import { requireApprovedSeller, requireRole } from "../../middlewares/role";
import * as c from "./listing.controller";

export const publicListingRouter = Router();
publicListingRouter.get("/", c.getListings);
publicListingRouter.get("/featured", c.getFeaturedListings);
publicListingRouter.get("/:id", c.getListingById);

export const sellerListingRouter = Router();
sellerListingRouter.use(verifyToken, requireApprovedSeller);
sellerListingRouter.get("/", c.getMyListings);
sellerListingRouter.get("/:id", c.getMyListingById);
sellerListingRouter.post("/", c.createListing);
sellerListingRouter.patch("/:id", c.updateMyListing);
sellerListingRouter.delete("/:id", c.deleteMyListing);

export const adminListingRouter = Router();
adminListingRouter.use(verifyToken, requireRole("admin"));
adminListingRouter.get("/", c.adminGetListings);
adminListingRouter.patch("/:id/status", c.adminSetStatus);
adminListingRouter.patch("/:id/feature", c.adminToggleFeatured);
adminListingRouter.delete("/:id", c.adminDeleteListing);

