import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const projectRoot = path.resolve(__dirname, "..");
const backendDir = path.join(projectRoot, "backend");
const backendEnvPath = path.join(backendDir, ".env");
const npmCmd = "npm";
const checkOnly = process.argv.includes("--check-only");

const parseEnvFile = (envPath) => {
  if (!fs.existsSync(envPath)) return {};

  const output = {};
  const rows = fs.readFileSync(envPath, "utf8").split(/\r?\n/);
  for (const row of rows) {
    const line = row.trim();
    if (!line || line.startsWith("#")) continue;
    const idx = line.indexOf("=");
    if (idx <= 0) continue;
    const key = line.slice(0, idx).trim();
    const value = line.slice(idx + 1).trim();
    output[key] = value;
  }
  return output;
};

const getMongoUri = () => {
  const env = parseEnvFile(backendEnvPath);
  return env.MONGODB_URI || env.MONGO_URI || "mongodb://127.0.0.1:27017/mathgame";
};

const resolveMongoTarget = (mongoUri) => {
  if (mongoUri.startsWith("mongodb+srv://")) {
    return { mode: "srv", host: null, port: null };
  }

  try {
    const normalized = mongoUri.replace(/^mongodb:\/\//, "http://");
    const url = new URL(normalized);
    return {
      mode: "tcp",
      host: url.hostname || "127.0.0.1",
      port: url.port ? Number(url.port) : 27017
    };
  } catch {
    return { mode: "unknown", host: null, port: null };
  }
};

const isPortReachable = (host, port, timeoutMs = 1500) =>
  new Promise((resolve) => {
    const socket = new net.Socket();
    let done = false;

    const finish = (result) => {
      if (done) return;
      done = true;
      socket.destroy();
      resolve(result);
    };

    socket.setTimeout(timeoutMs);
    socket.once("connect", () => finish(true));
    socket.once("timeout", () => finish(false));
    socket.once("error", () => finish(false));
    socket.connect(port, host);
  });

const runDbCheck = async () => {
  const mongoUri = getMongoUri();
  const target = resolveMongoTarget(mongoUri);

  if (target.mode === "srv") {
    console.log(`[dev:all] MongoDB URI uses SRV: ${mongoUri}`);
    console.log("[dev:all] Skipping local TCP DB check for mongodb+srv URI.");
    return true;
  }

  if (target.mode === "unknown") {
    console.log(`[dev:all] Could not parse MongoDB URI: ${mongoUri}`);
    console.log("[dev:all] Continuing startup; backend will report DB status via /api/health.");
    return true;
  }

  const { host, port } = target;
  const reachable = await isPortReachable(host, port);

  if (reachable) {
    console.log(`[dev:all] MongoDB reachable at ${host}:${port}.`);
    return true;
  }

  console.error(`[dev:all] MongoDB is not reachable at ${host}:${port}.`);
  console.error("[dev:all] Start MongoDB, then retry.");
  console.error('[dev:all] Windows service command: powershell -Command "Start-Service MongoDB"');
  console.error("[dev:all] Or run mongod manually with a dbpath.");
  return false;
};

const spawnProcess = (cwd, args, label) => {
  const child = spawn(npmCmd, args, {
    cwd,
    stdio: "inherit",
    shell: process.platform === "win32"
  });
  child.on("exit", (code) => {
    if (code !== 0) {
      console.error(`[dev:all] ${label} exited with code ${code}.`);
    }
  });
  return child;
};

const terminate = (proc) => {
  if (proc && !proc.killed) {
    proc.kill("SIGINT");
  }
};

const dbAvailable = await runDbCheck();
if (checkOnly) {
  process.exit(dbAvailable ? 0 : 1);
}

console.log("[dev:all] Starting backend and frontend...");
const backend = spawnProcess(backendDir, ["run", "start"], "backend");
const frontend = spawnProcess(projectRoot, ["run", "dev"], "frontend");

const shutdown = () => {
  terminate(backend);
  terminate(frontend);
};

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

backend.on("exit", () => terminate(frontend));
frontend.on("exit", () => terminate(backend));
