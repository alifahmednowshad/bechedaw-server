import { Schema, model, models, InferSchemaType } from "mongoose";

const listingSchema = new Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 120 },
    description: { type: String, required: true },
    images: {
      type: [String],
      validate: (v: string[]) => v.length >= 1 && v.length <= 6,
    },
    price: { type: Number, required: true, min: 1 },
    categoryId: {
      type: Schema.Types.ObjectId,
      ref: "categories",
      required: true,
    },
    condition: {
      type: String,
      enum: ["new", "like-new", "used", "refurbished"],
      required: true,
    },
    location: { type: String, required: true, trim: true },
    sellerId: { type: Schema.Types.ObjectId, ref: "users", required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected", "sold", "active"],
      default: "pending",
    },
    isFeatured: { type: Boolean, default: false },
    views: { type: Number, default: 0 },
  },
  { timestamps: true },
);

listingSchema.index({ status: 1, categoryId: 1, price: 1 });
listingSchema.index({ sellerId: 1 });

export type Listing = InferSchemaType<typeof listingSchema>;
export const ListingModel = models.listings || model("listings", listingSchema);
