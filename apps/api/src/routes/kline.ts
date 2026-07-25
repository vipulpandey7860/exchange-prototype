import { Request, Response, Router } from "express";

export const klineRouter = Router();

klineRouter.get("/", async (req: Request, res: Response) => {
  // TODO: Implement kline data retrieval
  res.json({ message: "Kline endpoint - to be implemented" });
});
