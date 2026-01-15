const express = require("express");
const winston = require("winston");

const app = express();
const port = process.env.PORT || 9000;

app.use(express.json());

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

const users = [
  { id: "demo-1", name: "Sample User", email: "sample@example.com" },
];

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "users" });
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
