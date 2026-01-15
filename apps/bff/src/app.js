require("./tracing");
const express = require("express");
const client = require("prom-client");
const winston = require("winston");

const app = express();
const port = process.env.PORT || 9000;
const usersBaseUrl = process.env.USERS_URL || "http://users:9000";
const storeBaseUrl = process.env.STORE_URL || "http://store:9000";
const inventoryBaseUrl = process.env.INVENTORY_URL || "http://inventory:9000";

app.use(express.json());
app.set("trust proxy", true);
app.disable("x-powered-by");

client.collectDefaultMetrics();

const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "HTTP request duration in seconds",
  labelNames: ["method", "handler", "status"],
  buckets: [0.005, 0.01, 0.025, 0.05, 0.1, 0.25, 0.5, 1, 2, 5],
});

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

app.use((req, res, next) => {
  const startTime = Date.now();
  res.on("finish", () => {
    const durationSeconds = (Date.now() - startTime) / 1000;
    const handler = req.route?.path || req.path;
    httpRequestDuration.observe(
      { method: req.method, handler, status: String(res.statusCode) },
      durationSeconds
    );
    logger.info("request completed", {
      method: req.method,
      path: req.originalUrl,
      status: res.statusCode,
      duration_ms: Date.now() - startTime,
      ip: req.ip,
    });
  });
  next();
});

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "bff" });
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.get("/api/ping", (req, res) => {
  res.json({ message: "bff called" });
});

app.get("/api/whoami", (req, res) => {
  res.json({ ip: req.ip, protocol: req.protocol });
});

app.get("/api/instance", (req, res) => {
  res.json({ instance: process.env.HOSTNAME || "unknown" });
});

app.get("/api/users", async (req, res) => {
  try {
    const response = await fetch(`${usersBaseUrl}/users`);
    const payload = await response.json();
    res.status(response.status).json(payload);
  } catch (error) {
    res.status(502).json({ error: "users service unavailable" });
  }
});

app.get("/api/items", async (req, res) => {
  try {
    const response = await fetch(`${storeBaseUrl}/items`);
    const payload = await response.json();
    res.status(response.status).json(payload);
  } catch (error) {
    res.status(502).json({ error: "store service unavailable" });
  }
});

app.get("/api/inventory", async (req, res) => {
  try {
    const response = await fetch(`${inventoryBaseUrl}/inventory`);
    const payload = await response.json();
    res.status(response.status).json(payload);
  } catch (error) {
    res.status(502).json({ error: "inventory service unavailable" });
  }
});

app.get("/api/overview", async (req, res) => {
  try {
    const [usersResponse, itemsResponse, inventoryResponse] = await Promise.all([
      fetch(`${usersBaseUrl}/users`),
      fetch(`${storeBaseUrl}/items`),
      fetch(`${inventoryBaseUrl}/inventory`),
    ]);
    const [users, items, inventory] = await Promise.all([
      usersResponse.json(),
      itemsResponse.json(),
      inventoryResponse.json(),
    ]);
    res.json({ users, items, inventory });
  } catch (error) {
    res.status(502).json({ error: "backend services unavailable" });
  }
});

app.listen(port, () => {
  console.log(`bff service listening on ${port}`);
});
