import { SignJWT, jwtVerify } from "jose";
import { hash, verify } from "@node-rs/argon2";
import { eq } from "drizzle-orm";
import type { FastifyRequest } from "fastify";
import { getDb, schema } from "../db";
import { env } from "../env";
import { HttpError } from "./http";
import type { AdminUser } from "../shared/contract";

const TTL_DAYS = 30;
const key = () => new TextEncoder().encode(env.jwtSecret);

export const hashPassword = (password: string) => hash(password);
export const checkPassword = (stored: string, password: string) => verify(stored, password).catch(() => false);

/** Токен админки: id пользователя + версия сессии (растёт при смене пароля — старые токены гаснут). */
export async function issueToken(user: { id: string; sessionVersion: number }): Promise<string> {
  return new SignJWT({ v: user.sessionVersion })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(user.id)
    .setIssuedAt()
    .setExpirationTime(`${TTL_DAYS}d`)
    .sign(key());
}

export const TOKEN_TTL_SECONDS = TTL_DAYS * 24 * 3600;

/** Пользователь по заголовку Authorization: Bearer … или 401. */
export async function requireUser(req: FastifyRequest): Promise<AdminUser> {
  const header = req.headers.authorization ?? "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";
  if (!token) throw new HttpError(401, "Нужно войти");
  let sub: string;
  let v: number;
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.v !== "number") throw new Error("payload");
    sub = payload.sub;
    v = payload.v;
  } catch {
    throw new HttpError(401, "Сессия истекла — войдите снова");
  }
  const db = await getDb();
  const [user] = await db.select().from(schema.users).where(eq(schema.users.id, sub)).limit(1);
  if (!user || user.sessionVersion !== v) throw new HttpError(401, "Сессия истекла — войдите снова");
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}

export function requireOwner(user: AdminUser) {
  if (user.role !== "owner") throw new HttpError(403, "Доступно только владельцу");
}
