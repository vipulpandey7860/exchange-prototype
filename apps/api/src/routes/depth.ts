import { Request, Response, Router } from "express";
import { RedisManager } from "../redis-manager";

export const depthRouter = Router();

depthRouter.get("/", async (req: Request, res: Response) => {
  const { market } = req.query;

  req.log?.set({ 
    operation: 'get_depth',
    market 
  });

  try {
    const response = await RedisManager.getInstance().sendAndAwait({
      type: "GET_DEPTH",
      message: {
        market: market as string,
      },
      clientId: crypto.randomUUID(),
    });

    if ('error' in response) {
      req.log?.error(response.error, { step: 'get_depth_failed' });
      return res.status(400).json(response);
    }

    if ('bids' in response && 'asks' in response) {
      req.log?.set({
        bidCount: response.bids?.length || 0,
        askCount: response.asks?.length || 0,
        result: 'success'
      });
    }
    res.json(response);
  } catch (error) {
    req.log?.error(error instanceof Error ? error : String(error), { step: 'internal_error' });
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});
