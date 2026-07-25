import { createClient } from "redis";
import { Engine } from "./engine";
import { Orderbook } from "./orderbook";
import { RedisManagerEngine } from "./redis-manager-engine";
import type { MessageFromApi } from "@exchange/types";

async function main() {
  const engine = new Engine();
  const redisClient = createClient();
  await redisClient.connect();

  while (true) {
    const response = await redisClient.rPop("messages" as string);
    if (response) {
      const message: MessageFromApi = JSON.parse(response);
      try {
        const result = engine.process(message);
        await RedisManagerEngine.getInstance().publishToClient(message.clientId, result);
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error';
        await RedisManagerEngine.getInstance().publishToClient(message.clientId, { error: errorMessage });
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
}

main();
