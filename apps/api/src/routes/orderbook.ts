import { Request, Response, Router } from "express";
import { RedisManager } from "../redis-manager";

export const orderbookRouter = Router();

orderbookRouter.post("/add", async (req: Request, res: Response) => {
  const { baseAsset, quoteAsset } = req.body;

  req.log?.set({
    operation: 'add_orderbook',
    baseAsset,
    quoteAsset
  });

  try {
    const response = await RedisManager.getInstance().sendAndAwait({
      type: "ADD_ORDERBOOK",
      message: {
        baseAsset,
        quoteAsset,
      },
      clientId: crypto.randomUUID(),
    });

    if ('error' in response) {
      req.log?.error(response.error, { step: 'add_orderbook_failed' });
      return res.status(400).json(response);
    }

    req.log?.set({ result: 'success' });
    res.json(response);
  } catch (error) {
    req.log?.error(error instanceof Error ? error : String(error), { step: 'internal_error' });
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});

orderbookRouter.delete("/", async (req: Request, res: Response) => {
  res.status(501).json({ error: "Delete orderbook endpoint not implemented yet" });
});

orderbookRouter.put("/", async (req: Request, res: Response) => {
  res.status(501).json({ error: "Update orderbook endpoint not implemented yet" });
});
