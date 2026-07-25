# Centralized Exchange - Turborepo Monorepo

A Turborepo-based monorepo for a microservices centralized exchange with separate services for API, Engine, Database, and WebSocket.

## Architecture

### Packages

- **@exchange/types** - Shared TypeScript types across all services

### Apps (Services)

1. **API Service** (`apps/api/`)
   - REST API endpoints for order management
   - Scales independently
   - Communicates with Engine via Redis pub/sub
   - Port: 3000

2. **Engine Service** (`apps/engine/`)
   - Single-threaded order matching engine
   - Manages order books and user balances
   - Processes orders and sends updates to DB and WS services
   - Reads from Redis queue "messages"

3. **Database Service** (`apps/db/`)
   - Consumes database updates from Engine
   - Reads from Redis queue "db_updates"
   - Persists trades and order updates (TODO: implement actual DB)

4. **WebSocket Service** (`apps/ws/`)
   - Broadcasts real-time updates to clients
   - Subscribes to Redis channels: `trade@{market}`, `depth@{market}`
   - (TODO: implement actual WebSocket server)

## Communication Flow

```
API Service -> Redis Queue ("messages") -> Engine Service
Engine Service -> Redis Pub/Sub ("client_{id}") -> API Service (response)
Engine Service -> Redis Queue ("db_updates") -> DB Service
Engine Service -> Redis Pub/Sub ("trade@{market}", "depth@{market}") -> WS Service
```

## Setup

Install dependencies:
```bash
npm install
```

This will install dependencies for all packages and apps using npm workspaces.

## Running Services

Start individual services using Turborepo:
```bash
# API Service
npm run start:api

# Engine Service  
npm run start:engine

# Database Service
npm run start:db

# WebSocket Service
npm run start:ws
```

Or run all services in development mode:
```bash
npm run dev
```

## API Endpoints

- `POST /api/v1/order` - Create order
- `DELETE /api/v1/order` - Cancel order
- `GET /api/v1/order/open` - Get open orders
- `GET /api/v1/depth` - Get order book depth
- `GET /api/v1/trades` - Get trades
- `GET /api/v1/ticker` - Get ticker
- `GET /api/v1/kline` - Get klines

## Message Types

### From API to Engine
- `CREATE_ORDER` - Create a new order
- `CANCEL_ORDER` - Cancel an existing order
- `GET_DEPTH` - Get order book depth
- `GET_OPEN_ORDERS` - Get user's open orders

### From Engine to DB
- `TRADE_ADDED` - New trade to persist
- `ORDER_UPDATE` - Order status update

### From Engine to WS
- `trade@{market}` - Real-time trade updates
- `depth@{market}` - Real-time depth updates

## Implementation Notes

- **Turborepo** for efficient build system and workspace management
- **npm workspaces** for package linking and dependency management
- **Shared types** in `@exchange/types` package for type safety across services
- Each service manages its own Redis connection
- Engine is single-threaded for consistency
- Each service can be scaled vertically independently
- Redis used as message broker and pub/sub system
- Client-specific response channels for request-reply pattern
- Order books and user balances initialized in-memory (TODO: load from DB)

## TODO

- Implement actual database persistence in DB service
- Implement WebSocket server in WS service
- Load order books and user balances from DB on startup
- Add authentication/authorization
- Add more markets (currently only BTC_INR)
- Add proper error handling and logging
- Add monitoring and metrics
