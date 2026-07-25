import { Request, Response, Router } from "express";

export const tickerRouter = Router();

tickerRouter.get("/", async (req: Request, res: Response) => {
  // TODO: Implement ticker data retrieval
  res.json({ message: "Ticker endpoint - to be implemented" });
});
