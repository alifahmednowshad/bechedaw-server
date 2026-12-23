import express from "express";
import cors from "cors";
import helmet from "helmet";
import routes from "./routes";

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use("/api", routes);

app.get("/", (_req, res) => {
  res.json({ message: "Bechedaw API is running" });
});

app.get("/api/health", (_req, res) => {
  res.json({ status: "ok" });
});

export default app;
