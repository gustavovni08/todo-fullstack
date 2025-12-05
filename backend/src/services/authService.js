import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import redis from "../config/redis.js"; // seu cliente redis

const TOKEN_BLACKLIST_PREFIX = "blacklist:";

// Hash da senha
export async function hashPassword(password) {
  return await bcrypt.hash(password, 10);
}

// Comparar senha com hash
export async function comparePassword(password, hash) {
  return await bcrypt.compare(password, hash);
}

// Gerar token JWT
export function generateToken(user) {
  return jwt.sign(
    { id: user.id, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: "1d" }
  );
}

// Verificar token JWT
export function verifyToken(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET);
  } catch (err) {
    return null;
  }
}

// Adicionar token na blacklist (logout)
export async function blacklistToken(token) {
  const decoded = verifyToken(token);
  if (!decoded) return;

  const exp = decoded.exp; // timestamp UNIX de expiração
  const ttl = exp - Math.floor(Date.now() / 1000); // tempo restante

  if (ttl > 0) {
    await redis.setEx(`${TOKEN_BLACKLIST_PREFIX}${token}`, ttl, "1");
  }
}

// Verificar se token está na blacklist
export async function isBlacklisted(token) {
  const exists = await redis.get(`${TOKEN_BLACKLIST_PREFIX}${token}`);
  return !!exists;
}
