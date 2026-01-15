# Node.js Microservice Demo

Simple microservices (users + store + inventory) behind a BFF and nginx gateway.
Nginx forwards `/api/*` to the BFF, and the BFF calls the services.

Services live under `apps/` (nginx stays at repo root).

## Services
- nginx (gateway)
- bff (Backend-for-Frontend)
- users (users API)
- store (store API)
- inventory (FastAPI inventory API)
- prometheus (metrics)
- grafana (dashboards)
- loki + promtail (logs)
- tempo + otel-collector (traces)

## Run
```sh
docker compose down
docker compose up --build
```

Scale services (nginx will round-robin BFF):
```sh
docker compose up -d --scale bff=3 --scale inventory=2
```

Monitoring/observability stack (profile):
```sh
docker compose --profile monitoring up -d
```

## Endpoints
Use the VS Code REST Client file: `api.http`

- `GET /api/ping`
- `GET /api/whoami`
- `GET /api/instance`
- `GET /api/users`
- `GET /api/items`
- `GET /api/inventory`
- `GET /api/overview`

Metrics endpoints (internal, scraped by Prometheus):
- `bff:9000/metrics`
- `users:9000/metrics`
- `store:9000/metrics`
- `inventory:9000/metrics`
## Load test
ApacheBench (`ab`):
```sh
ab -n 200 -c 20 http://localhost/api/instance
```

Hey:
```sh
hey -n 200 -c 20 http://localhost/api/instance
```

Autocannon:
```sh
npx autocannon -c 20 -d 10 http://localhost/api/instance
```

Install notes:
```sh
brew install hey
```
```sh
go install github.com/rakyll/hey@latest
```

Verify load balancing (multiple instances):
```sh
for i in {1..20}; do curl -s http://localhost/api/instance; done
```

## Observability
- Prometheus: `http://localhost:9090`
- Grafana: `http://localhost:3000` (admin/admin)
- Loki: `http://localhost:3100`
- Tempo: `http://localhost:3200`

Grafana provisioning:
- Datasources: Prometheus + Loki + Tempo (auto)
- Dashboard: "Microservices Overview"

## Tracing
Generate traffic:
```sh
curl http://localhost/api/users
```

View traces:
- Grafana → Explore → Tempo
- Query: `{resource.service.name="bff"}`
