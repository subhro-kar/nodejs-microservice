require("./tracing");
const express = require("express");
const client = require("prom-client");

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

app.use((req, res, next) => {
  const startTime = Date.now();
  res.on("finish", () => {
    const durationSeconds = (Date.now() - startTime) / 1000;
    const handler = req.route?.path || req.path;
    httpRequestDuration.observe(
      { method: req.method, handler, status: String(res.statusCode) },
      durationSeconds
    );
  });
  next();
});

const items = [
  { id: "demo-1", name: "Sample Item", price: 9.99 },
];

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "store" });
});

app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.get("/items", (req, res) => {
  res.json(items);
});

app.get("/store/ping", (req, res) => {
  res.json({ message: "store called" });
});

app.get("/items/:id", (req, res) => {
  const item = items.find((i) => i.id === req.params.id);
  if (!item) {
    return res.status(404).json({ error: "Item not found" });
  }
  res.json(item);
});

app.post("/items", (req, res) => {
  const { name, price } = req.body || {};
  if (!name || typeof price !== "number") {
    return res.status(400).json({ error: "name and numeric price are required" });
  }
  const item = { id: makeId(), name, price };
  items.push(item);
  res.status(201).json(item);
});

app.listen(port, () => {
  console.log(`store service listening on ${port}`);
});
