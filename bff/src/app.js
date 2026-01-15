const express = require("express");
const winston = require("winston");

const app = express();
const port = process.env.PORT || 9000;
const usersBaseUrl = process.env.USERS_URL || "http://users:9000";
const storeBaseUrl = process.env.STORE_URL || "http://store:9000";
const inventoryBaseUrl = process.env.INVENTORY_URL || "http://inventory:9000";

app.use(express.json());
app.set("trust proxy", true);
app.disable("x-powered-by");

const logger = winston.createLogger({
  level: "info",
  format: winston.format.json(),
  transports: [new winston.transports.Console()],
});

app.use((req, res, next) => {
  const startTime = Date.now();
  res.on("finish", () => {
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
