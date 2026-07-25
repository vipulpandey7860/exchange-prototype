import { Request, Response, Router } from "express";
import { RedisManager } from "../redis-manager";

export const userRouter = Router();

userRouter.post("/add", async (req: Request, res: Response) => {
  const { userId, balances } = req.body;

  req.log?.set({
    operation: 'add_user',
    userId
  });

  try {
    const response = await RedisManager.getInstance().sendAndAwait({
      type: "ADD_USER",
      message: {
        userId,
        balances,
      },
      clientId: crypto.randomUUID(),
    });

    if ('error' in response) {
      req.log?.error(response.error, { step: 'add_user_failed' });
      return res.status(400).json(response);
    }

    req.log?.set({ result: 'success' });
    res.json(response);
  } catch (error) {
    req.log?.error(error instanceof Error ? error : String(error), { step: 'internal_error' });
    res.status(500).json({ error: error instanceof Error ? error.message : "Internal server error" });
  }
});

userRouter.delete("/", async (req: Request, res: Response) => {
  res.status(501).json({ error: "Delete user endpoint not implemented yet" });
});

userRouter.put("/", async (req: Request, res: Response) => {
  res.status(501).json({ error: "Update user endpoint not implemented yet" });
});
