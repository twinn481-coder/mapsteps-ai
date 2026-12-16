import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { query } from "./db.js";

export type AuthRequest = Request & { userId?: string };
function secret() {
  const value = process.env.JWT_SECRET;
  if (!value || value.length < 32) throw new Error("JWT_SECRET must contain at least 32 characters.");
  return value;
}
export function signToken(userId: string, sessionVersion=0) {
  return jwt.sign({ sub: userId, sv: sessionVersion }, secret(), { expiresIn: "7d", issuer: "mapsteps-ai" });
}
export async function authenticate(req: AuthRequest, res: Response, next: NextFunction) {
  try {
    const header = req.header("authorization");
    if (!header?.startsWith("Bearer ")) return res.status(401).json({ error: "Authentication required." });
    const decoded = jwt.verify(header.slice(7), secret(), { issuer: "mapsteps-ai" });
    if (typeof decoded === "string" || typeof decoded.sub !== "string") return res.status(401).json({ error: "Invalid session." });
    const result = await query<{ id: string; email: string; session_version:number }>("SELECT id, email, session_version FROM users WHERE id = $1", [decoded.sub]);
    if (!result.rowCount) return res.status(401).json({ error: "Account no longer exists." });
    if(decoded.sv!==result.rows[0].session_version)return res.status(401).json({error:"Session was revoked. Please sign in again."});
    req.userId = result.rows[0].id;
    next();
  } catch (error) {
    if (error instanceof jwt.JsonWebTokenError || error instanceof jwt.TokenExpiredError) return res.status(401).json({ error: "Session expired. Please sign in again." });
    next(error);
  }
}
