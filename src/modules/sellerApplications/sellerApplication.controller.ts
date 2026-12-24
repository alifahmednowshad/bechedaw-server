import { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { SellerApplicationModel } from "./sellerApplication.model";
import { UserModel } from "../users/user.model";
import { notify } from "../notifications/notification.service";

const applySchema = z.object({
  businessName: z.string().min(2, "Business name is required"),
  businessDescription: z
    .string()
    .min(10, "Description must be at least 10 characters"),
  nidOrDocument: z.string().url("Please upload your NID or document"),
});

const reviewSchema = z.object({ status: z.enum(["approved", "rejected"]) });

/* ---------- User ---------- */

export const applyToSell = async (req: Request, res: Response) => {
  const parsed = applySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }
  const userId = req.user!.id;
  const pending = await SellerApplicationModel.exists({
    userId,
    status: "pending",
  });
  if (pending) {
    return res
      .status(409)
      .json({ message: "You already have a pending application" });
  }
  const data = await SellerApplicationModel.create({ ...parsed.data, userId });
  res.status(201).json({ data });
};

export const getMyApplication = async (req: Request, res: Response) => {
  const data = await SellerApplicationModel.findOne({ userId: req.user!.id })
    .sort({ createdAt: -1 })
    .lean();
  res.json({ data });
};

/* ---------- Admin: applications from existing users ---------- */

export const adminListApplications = async (req: Request, res: Response) => {
  const { status } = req.query as { status?: string };
  const filter: Record<string, unknown> = {};
  if (status) filter.status = status;
  const data = await SellerApplicationModel.find(filter)
    .sort({ createdAt: -1 })
    .populate("userId", "name email profileImage")
    .lean();
  res.json({ data });
};

export const adminReviewApplication = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Application not found" });
  }
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ message: "Status must be approved or rejected" });
  }
  const app = await SellerApplicationModel.findById(id);
  if (!app) return res.status(404).json({ message: "Application not found" });
  if (app.status !== "pending") {
    return res
      .status(409)
      .json({ message: "This application was already reviewed" });
  }

  app.status = parsed.data.status;
  app.reviewedBy = req.user!.id;
  app.reviewedAt = new Date();
  await app.save();

  if (parsed.data.status === "approved") {
    await UserModel.findByIdAndUpdate(app.userId, {
      role: "seller",
      sellerStatus: "approved",
      businessName: app.businessName,
      businessDescription: app.businessDescription,
    });
    await notify(
      app.userId,
      "Seller application approved",
      "Congratulations! You can now create listings from your seller dashboard.",
      "/dashboard/seller",
    );
  } else {
    await notify(
      app.userId,
      "Seller application rejected",
      "Your seller application was not approved. You can review your details and apply again.",
      "/dashboard/user/become-seller",
    );
  }
  res.json({ data: app });
};

/* ---------- Admin: accounts registered as sellers ---------- */

export const adminListSellers = async (req: Request, res: Response) => {
  const { status, q } = req.query as { status?: string; q?: string };
  const filter: Record<string, unknown> = { role: "seller" };
  if (status) filter.sellerStatus = status;
  if (q) {
    const rx = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    filter.$or = [{ name: rx }, { email: rx }];
  }
  const data = await UserModel.find(filter)
    .sort({ createdAt: -1 })
    .select(
      "name email profileImage businessName sellerStatus isBanned createdAt",
    )
    .lean();
  res.json({ data });
};

export const adminSetSellerStatus = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Seller not found" });
  }
  const parsed = reviewSchema.safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ message: "Status must be approved or rejected" });
  }
  const user = await UserModel.findOneAndUpdate(
    { _id: id, role: "seller" },
    { sellerStatus: parsed.data.status },
    { new: true },
  );
  if (!user) return res.status(404).json({ message: "Seller not found" });

  await notify(
    user._id,
    parsed.data.status === "approved"
      ? "Seller account approved"
      : "Seller account rejected",
    parsed.data.status === "approved"
      ? "Your seller account is approved. You can now create listings."
      : "Your seller account was not approved.",
    "/dashboard/seller",
  );
  res.json({ data: user });
};
