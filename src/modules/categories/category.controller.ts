import { Request, Response } from "express";
import { z } from "zod";
import { CategoryModel } from "./category.model";
import { ListingModel } from "../listings/listing.model";

const schema = z.object({
  name: z.string().min(2, "Name is required"),
  description: z.string().optional(),
  image: z.string().optional(),
  isActive: z.boolean().optional(),
});

export const getActiveCategories = async (_req: Request, res: Response) => {
  const data = await CategoryModel.find({ isActive: true }).sort({ name: 1 });
  res.json({ data });
};

export const getAllCategories = async (_req: Request, res: Response) => {
  const data = await CategoryModel.find().sort({ createdAt: -1 });
  res.json({ data });
};

export const createCategory = async (req: Request, res: Response) => {
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }
  try {
    const data = await CategoryModel.create(parsed.data);
    res.status(201).json({ data });
  } catch (e: any) {
    if (e.code === 11000) {
      return res.status(409).json({ message: "Category already exists" });
    }
    throw e;
  }
};

export const updateCategory = async (req: Request, res: Response) => {
  const parsed = schema.partial().safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ message: parsed.error.issues[0].message });
  }
  const data = await CategoryModel.findByIdAndUpdate(
    String(req.params.id),
    parsed.data,
    {
      new: true,
    },
  );
  if (!data) return res.status(404).json({ message: "Category not found" });
  res.json({ data });
};

export const deleteCategory = async (req: Request, res: Response) => {
  const id = String(req.params.id);
  const used = await ListingModel.exists({ categoryId: id });
  if (used) {
    return res
      .status(409)
      .json({ message: "Category has listings and cannot be deleted" });
  }
  const data = await CategoryModel.findByIdAndDelete(id);
  if (!data) return res.status(404).json({ message: "Category not found" });
  res.json({ message: "Category deleted" });
};
