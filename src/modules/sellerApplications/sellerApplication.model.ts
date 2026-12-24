import { Schema, model, models } from "mongoose";

const schema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "users",
      required: true,
      index: true,
    },
    businessName: { type: String, required: true, trim: true },
    businessDescription: { type: String, required: true },
    nidOrDocument: { type: String, required: true },
    status: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "pending",
    },
    reviewedBy: { type: Schema.Types.ObjectId, ref: "users" },
    reviewedAt: Date,
  },
  { timestamps: { createdAt: true, updatedAt: false } },
);

export const SellerApplicationModel =
  models.sellerapplications || model("sellerapplications", schema);
