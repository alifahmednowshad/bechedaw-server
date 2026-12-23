import { Schema, model, models, InferSchemaType } from "mongoose";

const categorySchema = new Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    description: { type: String, default: "" },
    image: { type: String, default: "" },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export type Category = InferSchemaType<typeof categorySchema>;
export const CategoryModel =
  models.categories || model("categories", categorySchema);
