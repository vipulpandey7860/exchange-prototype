//this can be a a postgress with timeseries extension, or timescale or click house db

import { createClient } from "redis";
import { DbUpdateMessage } from "@exchange/types";

async function main() {
  const redisClient = createClient();
  await redisClient.connect();
  console.log("DB service connected to redis");

  while (true) {
    const message = await redisClient.rPop("db_updates");
    if (message) {
      const data = JSON.parse(message) as DbUpdateMessage;
      
      switch (data.type) {
        case "TRADE_ADDED":
          console.log("DB Service: Trade to persist", data.data);
          break;
        case "ORDER_UPDATE":
          console.log("DB Service: Order to update", data.data);
          break;
        default:
          console.log("DB Service: Unknown message type", data.type);
      }
    } else {
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }
}

main();
