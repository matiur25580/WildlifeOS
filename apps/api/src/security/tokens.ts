import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { env } from "../config/env.js";

export type AccessClaims = { sub: string; org: string; membership: string; role: string; exp: number; jti: string };
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString("base64url");

export function createAccessToken(input: Omit<AccessClaims, "exp" | "jti">): string {
  const header = encode({ alg: "HS256", typ: "JWT" });
  const payload = encode({ ...input, exp: Math.floor(Date.now() / 1000) + 900, jti: randomBytes(12).toString("hex") });
  const unsigned = `${header}.${payload}`;
  const signature = createHmac("sha256", env.AUTH_ACCESS_TOKEN_SECRET).update(unsigned).digest("base64url");
  return `${unsigned}.${signature}`;
}

export function verifyAccessToken(token: string): AccessClaims | null {
  try {
    const [header, payload, signature] = token.split(".");
    if (!header || !payload || !signature) return null;
    const unsigned = `${header}.${payload}`;
    const expected = createHmac("sha256", env.AUTH_ACCESS_TOKEN_SECRET).update(unsigned).digest();
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
    const claims = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as AccessClaims;
    if (claims.exp <= Math.floor(Date.now() / 1000) || !claims.sub || !claims.org || !claims.membership) return null;
    return claims;
  } catch {
    return null;
  }
}

export function createRefreshToken(): string {
  return randomBytes(48).toString("base64url");
}

export function hashRefreshToken(token: string): string {
  return createHmac("sha256", env.AUTH_REFRESH_TOKEN_SECRET).update(token).digest("hex");
}
