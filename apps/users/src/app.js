require("./tracing");
const express = require("express");
const client = require("prom-client");
const winston = require("winston");

const app = express();
const port = process.env.PORT || 9000;

app.use(express.json());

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

const users = [
  { id: "demo-1", name: "Sample User", email: "sample@example.com" },
];

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "users" });
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.get("/users", (req, res) => {
  res.json(users);
});

app.get("/users/ping", (req, res) => {
  res.json({ message: "users called" });
});

app.get("/users/:id", (req, res) => {
  const user = users.find((u) => u.id === req.params.id);
  if (!user) {
    return res.status(404).json({ error: "User not found" });
  }
  res.json(user);
});

app.post("/users", (req, res) => {
  const { name, email } = req.body || {};
  if (!name || !email) {
    return res.status(400).json({ error: "name and email are required" });
  }
  const user = { id: makeId(), name, email };
  users.push(user);
  res.status(201).json(user);
});

app.listen(port, () => {
  console.log(`users service listening on ${port}`);
});
