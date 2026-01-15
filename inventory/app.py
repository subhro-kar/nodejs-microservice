from fastapi import FastAPI, HTTPException

app = FastAPI()

items = [
    {"id": "inv-1", "sku": "SKU-001", "name": "Widget", "quantity": 15},
]


@app.get("/health")
def health():
    return {"status": "ok", "service": "inventory"}


@app.get("/inventory")
def list_inventory():
    return items


@app.get("/inventory/{item_id}")
def get_item(item_id: str):
    for item in items:
        if item["id"] == item_id:
            return item
    raise HTTPException(status_code=404, detail="Item not found")


@app.post("/inventory")
def create_item(payload: dict):
    name = payload.get("name")
    sku = payload.get("sku")
    quantity = payload.get("quantity")
    if not name or not sku or not isinstance(quantity, int):
        raise HTTPException(
            status_code=400, detail="name, sku, and integer quantity are required"
        )
    new_item = {
        "id": f"inv-{len(items) + 1}",
        "sku": sku,
        "name": name,
        "quantity": quantity,
    }
    items.append(new_item)
    return new_item
