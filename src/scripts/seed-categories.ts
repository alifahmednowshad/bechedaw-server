import "dotenv/config";
import mongoose from "mongoose";
import { CategoryModel } from "../modules/categories/category.model";

const names = [
  "Electronics",
  "Furniture",
  "Vehicles",
  "Books",
  "Fashion",
  "Home Appliances",
];

(async () => {
  await mongoose.connect(process.env.MONGODB_URI as string);
  for (const name of names) {
    await CategoryModel.updateOne(
      { name },
      { $setOnInsert: { name, isActive: true } },
      { upsert: true },
    );
  }
  console.log("Categories seeded");
  await mongoose.disconnect();
})();
