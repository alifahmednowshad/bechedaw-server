import { Request, Response } from "express";
import mongoose from "mongoose";
import { z } from "zod";
import { ListingModel } from "./listing.model";
import { notify } from "../notifications/notification.service";
import "../categories/category.model";
import "../users/user.model";

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const CONDITIONS = ["new", "like-new", "used", "refurbished"];

const listingSchema = z.object({
  title: z.string().min(3, "Title must be at least 3 characters").max(120),
  description: z.string().min(10, "Description must be at least 10 characters"),
  images: z.array(z.string().url()).min(1, "Add at least one image").max(6),
  price: z.number().positive("Price must be greater than 0"),
  categoryId: z
    .string()
    .refine((v) => mongoose.isValidObjectId(v), "Select a category"),
  condition: z.enum(["new", "like-new", "used", "refurbished"]),
  location: z.string().min(2, "Location is required"),
});

/* ---------- Public ---------- */

export const getListings = async (req: Request, res: Response) => {
  const q = req.query as Record<string, string | undefined>;
  const filter: Record<string, any> = { status: "approved" };

  if (q.q) {
    const rx = new RegExp(escapeRegex(q.q), "i");
    filter.$or = [{ title: rx }, { description: rx }];
  }
  if (q.category && mongoose.isValidObjectId(q.category)) {
    filter.categoryId = new mongoose.Types.ObjectId(q.category);
  }
  if (q.condition && CONDITIONS.includes(q.condition))
    filter.condition = q.condition;
  if (q.location) filter.location = new RegExp(escapeRegex(q.location), "i");

  const min = Number(q.minPrice);
  const max = Number(q.maxPrice);
  if (q.minPrice && !isNaN(min)) filter.price = { ...filter.price, $gte: min };
  if (q.maxPrice && !isNaN(max)) filter.price = { ...filter.price, $lte: max };

  const sorts: Record<string, Record<string, 1 | -1>> = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
    popular: { views: -1 },
  };
  const sort = sorts[q.sort ?? "newest"] ?? sorts.newest;

  const page = Math.max(1, parseInt(q.page ?? "1") || 1);
  const limit = Math.min(50, Math.max(1, parseInt(q.limit ?? "12") || 12));

  const [data, total] = await Promise.all([
    ListingModel.find(filter)
      .sort(sort)
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("categoryId", "name")
      .populate("sellerId", "name profileImage businessName")
      .lean(),
    ListingModel.countDocuments(filter),
  ]);

  res.json({
    data,
    pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
  });
};

export const getFeaturedListings = async (_req: Request, res: Response) => {
  const data = await ListingModel.find({ status: "approved", isFeatured: true })
    .sort({ createdAt: -1 })
    .limit(8)
    .populate("categoryId", "name")
    .populate("sellerId", "name")
    .lean();
  res.json({ data });
};

export const getListingById = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const data = await ListingModel.findOneAndUpdate(
    { _id: id, status: { $in: ["approved", "sold"] } },
    { $inc: { views: 1 } },
    { new: true },
  )
    .populate("categoryId", "name")
    .populate("sellerId", "name profileImage businessName businessDescription")
    .lean();
  if (!data) return res.status(404).json({ message: "Listing not found" });
  res.json({ data });
};

/* ---------- Seller ---------- */

export const createListing = async (req: Request, res: Response) => {
  const parsed = listingSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }
  const data = await ListingModel.create({
    ...parsed.data,
    sellerId: req.user!.id,
    status: "pending",
  });
  res.status(201).json({ data });
};

export const getMyListings = async (req: Request, res: Response) => {
  const data = await ListingModel.find({ sellerId: req.user!.id })
    .sort({ createdAt: -1 })
    .populate("categoryId", "name")
    .lean();
  res.json({ data });
};

export const getMyListingById = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const data = await ListingModel.findOne({
    _id: id,
    sellerId: req.user!.id,
  }).lean();
  if (!data) return res.status(404).json({ message: "Listing not found" });
  res.json({ data });
};

export const updateMyListing = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const parsed = listingSchema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }
  const listing = await ListingModel.findOne({
    _id: id,
    sellerId: req.user!.id,
  });
  if (!listing) return res.status(404).json({ message: "Listing not found" });
  if (listing.status === "sold") {
    return res.status(409).json({ message: "Sold listings cannot be edited" });
  }
  Object.assign(listing, parsed.data, { status: "pending" });
  await listing.save();
  res.json({ data: listing });
};

export const deleteMyListing = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const listing = await ListingModel.findOne({
    _id: id,
    sellerId: req.user!.id,
  });
  if (!listing) return res.status(404).json({ message: "Listing not found" });
  if (listing.status === "sold") {
    return res.status(409).json({ message: "Sold listings cannot be deleted" });
  }
  await listing.deleteOne();
  res.json({ message: "Listing deleted" });
};

/* ---------- Admin ---------- */

export const adminGetListings = async (req: Request, res: Response) => {
  const { status, q } = req.query as Record<string, string | undefined>;
  const filter: Record<string, any> = {};
  if (status) filter.status = status;
  if (q) filter.title = new RegExp(escapeRegex(q), "i");
  const data = await ListingModel.find(filter)
    .sort({ createdAt: -1 })
    .populate("categoryId", "name")
    .populate("sellerId", "name email")
    .lean();
  res.json({ data });
};

export const adminSetStatus = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const parsed = z
    .object({ status: z.enum(["approved", "rejected"]) })
    .safeParse(req.body);
  if (!parsed.success) {
    return res
      .status(400)
      .json({ message: "Status must be approved or rejected" });
  }
  const listing = await ListingModel.findById(id);
  if (!listing) return res.status(404).json({ message: "Listing not found" });
  if (listing.status === "sold") {
    return res
      .status(409)
      .json({ message: "Sold listings cannot be reviewed" });
  }

  listing.status = parsed.data.status;
  await listing.save();

  await notify(
    listing.sellerId,
    parsed.data.status === "approved" ? "Listing approved" : "Listing rejected",
    `Your listing "${listing.title}" was ${parsed.data.status}.`,
    "/dashboard/seller/listings",
  );
  res.json({ data: listing });
};

export const adminToggleFeatured = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const listing = await ListingModel.findById(id);
  if (!listing) return res.status(404).json({ message: "Listing not found" });
  listing.isFeatured = !listing.isFeatured;
  await listing.save();
  res.json({ data: listing });
};

export const adminDeleteListing = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  if (!mongoose.isValidObjectId(id)) {
    return res.status(404).json({ message: "Listing not found" });
  }
  const data = await ListingModel.findByIdAndDelete(id);
  if (!data) return res.status(404).json({ message: "Listing not found" });
  res.json({ message: "Listing removed" });
};
