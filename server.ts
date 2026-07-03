import express from "express";
import fs from "fs/promises";
import path from "path";
import crypto from "crypto";
import { promisify } from "util";
import type { Request, Response } from "express";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { DEFAULT_FLAME_DESIGN_SYSTEM, type FlameDesignSystem } from "./src/flameSystem";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HMR_PORT = Number(process.env.VITE_HMR_PORT || 24678);
const DATA_DIR = path.join(process.cwd(), "data");
const USERS_FILE = path.join(DATA_DIR, "users.json");
const SESSION_COOKIE = "flame_session";
const SESSION_DAYS = 30;
const AUTH_SECRET = process.env.AUTH_SECRET || "dev-only-flame-shader-lab-secret";
const COOKIE_SECURE = process.env.COOKIE_SECURE === "true";
const DESIGN_DIR = path.join(process.cwd(), "design", "flames");
const TEMPLATE_DESIGN_FILES = {
  palettes: path.join(DESIGN_DIR, "palettes.json"),
  states: path.join(DESIGN_DIR, "states.json"),
  reactions: path.join(DESIGN_DIR, "reactions.json"),
  tokens: path.join(DESIGN_DIR, "life-flame.tokens.json"),
};
const scryptAsync = promisify(crypto.scrypt);

interface UserRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  passwordSalt: string;
  createdAt: string;
  updatedAt: string;
}

interface PublicUser {
  id: string;
  name: string;
  email: string;
}

// Parse JSON payloads
app.use(express.json());

const writeJson = async (filePath: string, value: unknown) => {
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, `${JSON.stringify(value, null, 2)}\n`, "utf8");
};

const readJson = async <T,>(filePath: string): Promise<T | null> => {
  try {
    return JSON.parse(await fs.readFile(filePath, "utf8")) as T;
  } catch (error: any) {
    if (error?.code === "ENOENT") return null;
    throw error;
  }
};

const publicUser = (user: UserRecord): PublicUser => ({
  id: user.id,
  name: user.name,
  email: user.email,
});

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const readUsers = async (): Promise<UserRecord[]> => {
  return await readJson<UserRecord[]>(USERS_FILE) || [];
};

const writeUsers = async (users: UserRecord[]) => {
  await writeJson(USERS_FILE, users);
};

const hashPassword = async (password: string, salt = crypto.randomBytes(16).toString("hex")) => {
  const derived = await scryptAsync(password, salt, 64) as Buffer;
  return {
    salt,
    hash: derived.toString("hex"),
  };
};

const verifyPassword = async (password: string, user: UserRecord) => {
  const { hash } = await hashPassword(password, user.passwordSalt);
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), Buffer.from(user.passwordHash, "hex"));
};

const signSession = (userId: string) => {
  const payload = Buffer.from(JSON.stringify({
    userId,
    exp: Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000,
  })).toString("base64url");
  const signature = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  return `${payload}.${signature}`;
};

const verifySession = (token?: string): { userId: string } | null => {
  if (!token) return null;
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;

  const expected = crypto.createHmac("sha256", AUTH_SECRET).update(payload).digest("base64url");
  if (Buffer.byteLength(signature) !== Buffer.byteLength(expected)) return null;
  if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) return null;

  try {
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { userId?: string; exp?: number };
    if (!parsed.userId || !parsed.exp || parsed.exp < Date.now()) return null;
    return { userId: parsed.userId };
  } catch {
    return null;
  }
};

const parseCookies = (req: Request) => {
  const header = req.headers.cookie || "";
  return Object.fromEntries(header.split(";").flatMap((part) => {
    const index = part.indexOf("=");
    if (index === -1) return [];
    return [[part.slice(0, index).trim(), decodeURIComponent(part.slice(index + 1).trim())]];
  }));
};

const setSessionCookie = (res: Response, userId: string) => {
  res.cookie(SESSION_COOKIE, signSession(userId), {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    maxAge: SESSION_DAYS * 24 * 60 * 60 * 1000,
    path: "/",
  });
};

const clearSessionCookie = (res: Response) => {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    sameSite: "lax",
    secure: COOKIE_SECURE,
    path: "/",
  });
};

const getCurrentUser = async (req: Request): Promise<UserRecord | null> => {
  const session = verifySession(parseCookies(req)[SESSION_COOKIE]);
  if (!session) return null;
  const users = await readUsers();
  return users.find((user) => user.id === session.userId) || null;
};

const getUserDesignDir = (userId: string) => path.join(DATA_DIR, "users", userId, "flames");

const getUserDesignFiles = (userId: string) => {
  const userDesignDir = getUserDesignDir(userId);
  return {
    palettes: path.join(userDesignDir, "palettes.json"),
    states: path.join(userDesignDir, "states.json"),
    reactions: path.join(userDesignDir, "reactions.json"),
    tokens: path.join(userDesignDir, "life-flame.tokens.json"),
  };
};

const getDesignFileResponse = (userId: string) => {
  const files = getUserDesignFiles(userId);
  return {
    palettes: path.relative(process.cwd(), files.palettes),
    states: path.relative(process.cwd(), files.states),
    reactions: path.relative(process.cwd(), files.reactions),
    tokens: path.relative(process.cwd(), files.tokens),
  };
};

const normalizePaletteRole = (role: string) => {
  if (role === "本命主焰" || role === "本命副焰") return "本命焰色";
  return role;
};

const normalizeDesignSystem = (design: FlameDesignSystem): FlameDesignSystem => ({
  version: design.version || 1,
  updatedAt: design.updatedAt || new Date().toISOString(),
  palettes: (design.palettes || []).map((palette) => ({
    ...palette,
    role: normalizePaletteRole(String(palette.role)) as FlameDesignSystem["palettes"][number]["role"],
  })),
  states: design.states || [],
  reactions: design.reactions || [],
});

const readTemplateDesignSystem = async (): Promise<FlameDesignSystem> => {
  const [palettes, states, reactions, tokens] = await Promise.all([
    readJson<FlameDesignSystem["palettes"]>(TEMPLATE_DESIGN_FILES.palettes),
    readJson<FlameDesignSystem["states"]>(TEMPLATE_DESIGN_FILES.states),
    readJson<FlameDesignSystem["reactions"]>(TEMPLATE_DESIGN_FILES.reactions),
    readJson<FlameDesignSystem>(TEMPLATE_DESIGN_FILES.tokens),
  ]);

  if (palettes && states && reactions) {
    return normalizeDesignSystem({
      version: tokens?.version || 1,
      updatedAt: tokens?.updatedAt || new Date().toISOString(),
      palettes,
      states,
      reactions,
    });
  }

  return DEFAULT_FLAME_DESIGN_SYSTEM;
};

const saveDesignSystem = async (incoming: FlameDesignSystem, files: ReturnType<typeof getUserDesignFiles>): Promise<FlameDesignSystem> => {
  const design = {
    ...normalizeDesignSystem(incoming),
    updatedAt: new Date().toISOString(),
  };
  await Promise.all([
    writeJson(files.palettes, design.palettes),
    writeJson(files.states, design.states),
    writeJson(files.reactions, design.reactions),
    writeJson(files.tokens, design),
  ]);
  return design;
};

const readUserDesignSystem = async (userId: string): Promise<FlameDesignSystem> => {
  const files = getUserDesignFiles(userId);
  const [palettes, states, reactions, tokens] = await Promise.all([
    readJson<FlameDesignSystem["palettes"]>(files.palettes),
    readJson<FlameDesignSystem["states"]>(files.states),
    readJson<FlameDesignSystem["reactions"]>(files.reactions),
    readJson<FlameDesignSystem>(files.tokens),
  ]);

  if (palettes && states && reactions) {
    return normalizeDesignSystem({
      version: tokens?.version || 1,
      updatedAt: tokens?.updatedAt || new Date().toISOString(),
      palettes,
      states,
      reactions,
    });
  }

  const template = await readTemplateDesignSystem();
  return await saveDesignSystem(template, files);
};

app.get("/api/auth/me", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    res.json({ user: user ? publicUser(user) : null });
  } catch (error: any) {
    console.error("Failed to read current user:", error);
    res.status(500).json({ error: error.message || "Failed to read current user" });
  }
});

app.post("/api/auth/register", async (req, res) => {
  const name = String(req.body?.name || "").trim();
  const email = normalizeEmail(String(req.body?.email || ""));
  const password = String(req.body?.password || "");

  if (name.length < 2) return res.status(400).json({ error: "请输入至少 2 个字符的名字。" });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: "请输入有效邮箱。" });
  if (password.length < 8) return res.status(400).json({ error: "密码至少需要 8 位。" });

  try {
    const users = await readUsers();
    if (users.some((user) => user.email === email)) {
      return res.status(409).json({ error: "这个邮箱已经注册。" });
    }

    const now = new Date().toISOString();
    const passwordRecord = await hashPassword(password);
    const user: UserRecord = {
      id: crypto.randomUUID(),
      name,
      email,
      passwordHash: passwordRecord.hash,
      passwordSalt: passwordRecord.salt,
      createdAt: now,
      updatedAt: now,
    };

    users.push(user);
    await writeUsers(users);
    await readUserDesignSystem(user.id);
    setSessionCookie(res, user.id);
    res.status(201).json({ user: publicUser(user) });
  } catch (error: any) {
    console.error("Failed to register user:", error);
    res.status(500).json({ error: error.message || "Failed to register user" });
  }
});

app.post("/api/auth/login", async (req, res) => {
  const email = normalizeEmail(String(req.body?.email || ""));
  const password = String(req.body?.password || "");

  try {
    const users = await readUsers();
    const user = users.find((candidate) => candidate.email === email);
    if (!user || !(await verifyPassword(password, user))) {
      return res.status(401).json({ error: "邮箱或密码不正确。" });
    }

    setSessionCookie(res, user.id);
    res.json({ user: publicUser(user) });
  } catch (error: any) {
    console.error("Failed to log in user:", error);
    res.status(500).json({ error: error.message || "Failed to log in user" });
  }
});

app.post("/api/auth/logout", (_req, res) => {
  clearSessionCookie(res);
  res.json({ ok: true });
});

app.get("/api/flame-design", async (req, res) => {
  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return res.status(401).json({ error: "请先登录。" });
    }

    const design = await readUserDesignSystem(user.id);
    res.json({
      design,
      user: publicUser(user),
      files: getDesignFileResponse(user.id),
    });
  } catch (error: any) {
    console.error("Failed to load flame design assets:", error);
    res.status(500).json({ error: error.message || "Failed to load flame design assets" });
  }
});

app.put("/api/flame-design", async (req, res) => {
  const design = req.body?.design as FlameDesignSystem | undefined;

  if (!design || !Array.isArray(design.palettes) || !Array.isArray(design.states) || !Array.isArray(design.reactions)) {
    return res.status(400).json({ error: "Invalid flame design payload." });
  }

  try {
    const user = await getCurrentUser(req);
    if (!user) {
      return res.status(401).json({ error: "请先登录。" });
    }

    const saved = await saveDesignSystem(design, getUserDesignFiles(user.id));
    res.json({
      design: saved,
      savedAt: saved.updatedAt,
      user: publicUser(user),
      files: getDesignFileResponse(user.id),
    });
  } catch (error: any) {
    console.error("Failed to save flame design assets:", error);
    res.status(500).json({ error: error.message || "Failed to save flame design assets" });
  }
});

// Setup server and bundle routing
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: { port: HMR_PORT },
        watch: {
          ignored: ["**/design/flames/**", "**/data/**"],
        },
      },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Flame Shader Lab running on port ${PORT}`);
  });
}

startServer();
