import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import bd from "./src/models/index.js";
import { createClient } from "redis";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";
import taskController from "./src/controllers/taskController.js";
import userController from './src/controllers/userController.js';

dotenv.config();

const { Task, User } = bd;

try {
  await bd.sequelize.authenticate();
  console.log("Conexão com o banco de dados estabelecida com sucesso.");
} catch (error) {
  console.error("Erro ao conectar ao banco de dados:", error);
  process.exit(1);
}

// ----------------------- REDIS -----------------------
const redisClient = createClient({ url: process.env.REDIS_URL });
redisClient.on("error", (err) => console.error("Redis Client Error", err));
await redisClient.connect();
console.log("Redis conectado.");

const setCache = async (key, value, ttlSeconds = 60) =>
  redisClient.setEx(key, ttlSeconds, JSON.stringify(value));

const getCache = async (key) => {
  const raw = await redisClient.get(key);
  return raw ? JSON.parse(raw) : null;
};

const delCache = async (key) => redisClient.del(key);

// ----------------------- JWT -----------------------
const JWT_SECRET = process.env.JWT_SECRET || "dev_secret";
const JWT_EXPIRES_IN = process.env.JWT_EXPIRES_IN || "1h";

const blacklistToken = async (token) => {
  const decoded = jwt.decode(token);
  if (!decoded?.exp) return;

  const now = Math.floor(Date.now() / 1000);
  const ttl = decoded.exp - now;

  if (ttl > 0) {
    await redisClient.setEx(`blacklist:${token}`, ttl, "1");
  }
};

const isTokenBlacklisted = async (token) =>
  redisClient.exists(`blacklist:${token}`);

const authMiddleware = async (req, res, next) => {
  const header = req.headers.authorization;
  if (!header) return res.status(401).json({ error: "Token não fornecido" });

  const [bearer, token] = header.split(" ");
  if (bearer !== "Bearer") return res.status(401).json({ error: "Token inválido" });

  const blacklisted = await isTokenBlacklisted(token);
  if (blacklisted) return res.status(401).json({ error: "Token inválido (logout)" });

  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch {
    return res.status(401).json({ error: "Token expirado ou inválido" });
  }
};

// ----------------------- EXPRESS -----------------------
const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => res.json({ message: "Hello World" }));

// ----------------------- AUTH ROUTES -----------------------

app.use(
  "/auth",
  userController({
    authMiddleware,
    getCache,
    setCache,
    delCache,
  })
);

app.use(
  "/profile",
  userController({
    authMiddleware,
    getCache,
    setCache,
    delCache,
  })
);

// ----------------------- TASK ROUTES IMPORTADAS -----------------------
app.use(
  "/tasks",
  taskController({
    authMiddleware,
    getCache,
    setCache,
    delCache,
  })
);

// ----------------------- START SERVER -----------------------
const port = process.env.PORT || 3000;
app.listen(port, "0.0.0.0", () => {
  console.log("Server running on port " + port);
});
