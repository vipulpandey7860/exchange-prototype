import express, { json, type Express } from "express";
import { orderRouter } from "./routes/order";
import { depthRouter } from "./routes/depth";
import { klineRouter } from "./routes/kline";
import { tradeRouter } from "./routes/trade";
import { tickerRouter } from "./routes/ticker";
import { orderbookRouter } from "./routes/orderbook";
import { userRouter } from "./routes/user";
import { initLogger } from "evlog";
import { evlog } from "evlog/express";

initLogger({
  env: {
    service: 'exchange-api',
    environment: process.env.NODE_ENV || 'development',
  },
  pretty: true,
});

const PORT = 3000;
const app: Express = express();
app.use(json());
app.use(evlog());

app.use("/api/v1/order", orderRouter);
app.use("/api/v1/depth", depthRouter);
app.use("/api/v1/kline", klineRouter);
app.use("/api/v1/trades", tradeRouter);
app.use("/api/v1/ticker", tickerRouter);
app.use("/api/v1/orderbook", orderbookRouter);
app.use("/api/v1/user", userRouter);

app.listen(PORT, () => {
  console.log(`API service started on port ${PORT}`);
});
