import "dotenv/config";
import dns from "node:dns";

import app from "./app";
import { connectDB } from "./config/db";
if (process.env.NODE_ENV !== "production") {
  dns.setServers(["8.8.8.8", "1.1.1.1"]);
}

const port = process.env.PORT || 5000; //server

connectDB()
  .then(() => {
    app.listen(port, () => console.log(`Server running on port ${port}`));
  })
  .catch((err) => {
    console.error("Server failed to start:", err);
    process.exit(1);
  });