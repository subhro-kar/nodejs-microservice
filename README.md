# Node.js Microservice Demo

Simple microservices (users + store) behind a BFF and nginx gateway. Nginx forwards
`/api/*` to the BFF, and the BFF calls the services.

## Services
- nginx (gateway)
- bff (Backend-for-Frontend)
- users (users API)
- store (store API)
- inventory (FastAPI inventory API)

## Run
```sh
docker compose down
docker compose up --build
```

Scale services (nginx will round-robin BFF):
```sh
docker compose up -d --scale bff=3 --scale inventory=2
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
