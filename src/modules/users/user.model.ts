import { Schema, model, models, InferSchemaType } from "mongoose";

const userSchema = new Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    profileImage: String,
    phone: String,
    address: String,
    role: { type: String, enum: ["admin", "user", "seller"], default: "user" },
    sellerStatus: { type: String, enum: ["pending", "approved", "rejected"] },
    businessName: String,
    businessDescription: String,
    isBanned: { type: Boolean, default: false },
    wishlist: [{ type: Schema.Types.ObjectId, ref: "listings" }],
  },
  { timestamps: true, collection: "users", strict: false },
);

export type User = InferSchemaType<typeof userSchema>;
export const UserModel = models.users || model("users", userSchema);
