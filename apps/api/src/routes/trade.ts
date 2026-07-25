import { Request, Response, Router } from "express";

export const tradeRouter = Router();

tradeRouter.get("/", async (req: Request, res: Response) => {
  // TODO: Implement trade history retrieval
  res.json({ message: "Trades endpoint - to be implemented" });
});
