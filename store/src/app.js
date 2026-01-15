const express = require("express");

const app = express();
const port = process.env.PORT || 9000;

app.use(express.json());

const items = [
  { id: "demo-1", name: "Sample Item", price: 9.99 },
];

function makeId() {
  return Math.random().toString(36).slice(2, 10);
}

app.get("/health", (req, res) => {
  res.json({ status: "ok", service: "store" });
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
