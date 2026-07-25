import { Request, Response, Router } from "express";
import { RedisManager } from "../redis-manager";

export const orderRouter = Router();

orderRouter.post("/", async (req: Request, res: Response) => {
  const { market, price, quantity, type, userId } = req.body;

  req.log?.set({
    operation: 'create_order',
    market,
    userId,
    orderType: type
  });

  try {
    const response = await RedisManager.getInstance().sendAndAwait({
      type: "CREATE_ORDER",
      message: {
        market,
        price,
        quantity,
        type,
        userId,
      },
      clientId: crypto.randomUUID(),
    });

    if ('error' in response) {
      req.log?.error(response.error, { step: 'order_creation_failed' });
      return res.status(400).json(response);
    }

    if ('orderId' in response) {
      req.log?.set({ orderId: response.orderId, result: 'success' });
    }
    res.json(response);
  } catch (error) {
    req.log?.error(error instanceof Error ? error : String(error), { step: 'internal_error' });
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});

orderRouter.delete("/", async (req: Request, res: Response) => {
  const { orderId, market } = req.body;

  req.log?.set({
    operation: 'cancel_order',
    orderId,
    market
  });

  try {
    const response = await RedisManager.getInstance().sendAndAwait({
      type: "CANCEL_ORDER",
      message: {
        orderId,
        market,
      },
      clientId: crypto.randomUUID(),
    });

    if ('error' in response) {
      req.log?.error(response.error, { step: 'order_cancellation_failed' });
      return res.status(400).json(response);
    }

    req.log?.set({ result: 'success' });
    res.json(response);
  } catch (error) {
    req.log?.error(error instanceof Error ? error : String(error), { step: 'internal_error' });
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});

orderRouter.get("/open", async (req, res) => {
  const { market, userId } = req.body;

  req.log?.set({
    operation: 'get_open_orders',
    market,
    userId
  });

  try {
    const response = await RedisManager.getInstance().sendAndAwait({
      type: "GET_OPEN_ORDERS",
      message: {
        market,
        userId,
      },
      clientId: crypto.randomUUID(),
    });

    if ('error' in response) {
      req.log?.error(response.error, { step: 'get_open_orders_failed' });
      return res.status(400).json(response);
    }

    req.log?.set({ orderCount: Array.isArray(response) ? response.length : 0 });
    res.json(response);
  } catch (error) {
    req.log?.error(error instanceof Error ? error : String(error), { step: 'internal_error' });
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});
