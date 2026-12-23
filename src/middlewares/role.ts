import { Request, Response, NextFunction } from "express";

export const requireRole =
  (...roles: Array<"admin" | "user" | "seller">) =>
  (req: Request, res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ message: "You do not have permission" });
    }
    next();
  };

export const requireApprovedSeller = (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (req.user?.role !== "seller" || req.user.sellerStatus !== "approved") {
    return res
      .status(403)
      .json({ message: "Approved seller account required" });
  }
  next();
};
