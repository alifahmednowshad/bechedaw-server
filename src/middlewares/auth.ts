import { Request, Response, NextFunction } from "express";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { UserModel } from "../modules/users/user.model";

let jwks: ReturnType<typeof createRemoteJWKSet> | null = null;
const getJwks = () => {
  jwks ??= createRemoteJWKSet(
    new URL(`${process.env.BETTER_AUTH_URL}/api/auth/jwks`),
  );
  return jwks;
};

export async function verifyToken(
  req: Request,
  res: Response,
  next: NextFunction,
) {
  try {
    const header = req.headers.authorization;
    if (!header?.startsWith("Bearer ")) {
      return res.status(401).json({ message: "Authentication required" });
    }

    const authUrl = process.env.BETTER_AUTH_URL as string;
    const { payload } = await jwtVerify(header.slice(7), getJwks(), {
      issuer: authUrl,
      audience: authUrl,
    });

    const userId = (payload.id ?? payload.sub) as string;
    const user = await UserModel.findById(userId).lean();
    if (!user) return res.status(401).json({ message: "User not found" });
    if (user.isBanned)
      return res.status(403).json({ message: "Account is banned" });

    req.user = {
      id: String(user._id),
      email: user.email,
      role: user.role,
      sellerStatus: user.sellerStatus,
    };
    next();
  } catch {
    res.status(401).json({ message: "Invalid or expired token" });
  }
}
