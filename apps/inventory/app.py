import os

from fastapi import FastAPI, HTTPException
from opentelemetry import trace
from opentelemetry.exporter.otlp.proto.http.trace_exporter import OTLPSpanExporter
from opentelemetry.instrumentation.fastapi import FastAPIInstrumentor
from opentelemetry.sdk.resources import Resource, SERVICE_NAME
from opentelemetry.sdk.trace import TracerProvider
from opentelemetry.sdk.trace.export import BatchSpanProcessor
from prometheus_fastapi_instrumentator import Instrumentator

app = FastAPI()

items = [
    {"id": "inv-1", "sku": "SKU-001", "name": "Widget", "quantity": 15},
]

Instrumentator().instrument(app).expose(app)

trace.set_tracer_provider(
    TracerProvider(resource=Resource(attributes={SERVICE_NAME: "inventory"}))
)
span_exporter = OTLPSpanExporter(
    endpoint=os.getenv("OTEL_EXPORTER_OTLP_ENDPOINT", "http://otel-collector:4318/v1/traces")
)
trace.get_tracer_provider().add_span_processor(BatchSpanProcessor(span_exporter))
FastAPIInstrumentor.instrument_app(app)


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
