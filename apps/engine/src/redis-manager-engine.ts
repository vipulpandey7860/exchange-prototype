import { RedisClientType } from "@redis/client";
import { createClient } from "redis";
import type { wsMessage, EngineResponse } from "@exchange/types";
export class RedisManagerEngine {
  private static instance: RedisManagerEngine;
  private client: RedisClientType;

  private constructor() {
    this.client = createClient();
    this.client.connect();
  }

  public static getInstance() {
    if (!this.instance) {
      this.instance = new RedisManagerEngine();
    }
    return this.instance;
  }

  public pushMessage(channel: string, message: string) {
    this.client.lPush(channel, message);
  }

  public publishMessage(channel: string, message: wsMessage) {
    this.client.publish(channel, JSON.stringify(message));
  }

  public async publishToClient(clientId: string, message: EngineResponse) {
    await this.client.publish(`client_${clientId}`, JSON.stringify(message));
  }
}
