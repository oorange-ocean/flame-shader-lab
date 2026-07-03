import express from "express";
import fs from "fs/promises";
import path from "path";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { DEFAULT_FLAME_DESIGN_SYSTEM, type FlameDesignSystem } from "./src/flameSystem";

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT || 3000);
const HMR_PORT = Number(process.env.VITE_HMR_PORT || 24678);
const DESIGN_DIR = path.join(process.cwd(), "design", "flames");
const DESIGN_FILES = {
  palettes: path.join(DESIGN_DIR, "palettes.json"),
  states: path.join(DESIGN_DIR, "states.json"),
  reactions: path.join(DESIGN_DIR, "reactions.json"),
  tokens: path.join(DESIGN_DIR, "life-flame.tokens.json"),
};
const DESIGN_FILE_RESPONSE = {
  palettes: path.relative(process.cwd(), DESIGN_FILES.palettes),
  states: path.relative(process.cwd(), DESIGN_FILES.states),
  reactions: path.relative(process.cwd(), DESIGN_FILES.reactions),
  tokens: path.relative(process.cwd(), DESIGN_FILES.tokens),
};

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

const normalizeDesignSystem = (design: FlameDesignSystem): FlameDesignSystem => ({
  version: design.version || 1,
  updatedAt: design.updatedAt || new Date().toISOString(),
  palettes: design.palettes || [],
  states: design.states || [],
  reactions: design.reactions || [],
});

const readDesignSystem = async (): Promise<FlameDesignSystem> => {
  const [palettes, states, reactions, tokens] = await Promise.all([
    readJson<FlameDesignSystem["palettes"]>(DESIGN_FILES.palettes),
    readJson<FlameDesignSystem["states"]>(DESIGN_FILES.states),
    readJson<FlameDesignSystem["reactions"]>(DESIGN_FILES.reactions),
    readJson<FlameDesignSystem>(DESIGN_FILES.tokens),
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

const saveDesignSystem = async (incoming: FlameDesignSystem): Promise<FlameDesignSystem> => {
  const design = {
    ...normalizeDesignSystem(incoming),
    updatedAt: new Date().toISOString(),
  };
  await Promise.all([
    writeJson(DESIGN_FILES.palettes, design.palettes),
    writeJson(DESIGN_FILES.states, design.states),
    writeJson(DESIGN_FILES.reactions, design.reactions),
    writeJson(DESIGN_FILES.tokens, design),
  ]);
  return design;
};

app.get("/api/flame-design", async (_req, res) => {
  try {
    const design = await readDesignSystem();
    const filesExist = await Promise.all(Object.values(DESIGN_FILES).map(async (filePath) => {
      try {
        await fs.access(filePath);
        return true;
      } catch {
        return false;
      }
    }));
    if (filesExist.some((exists) => !exists)) {
      await saveDesignSystem(design);
    }
    res.json({
      design,
      files: DESIGN_FILE_RESPONSE,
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
    const saved = await saveDesignSystem(design);
    res.json({
      design: saved,
      savedAt: saved.updatedAt,
      files: DESIGN_FILE_RESPONSE,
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
          ignored: ["**/design/flames/**"],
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
