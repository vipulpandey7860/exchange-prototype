import { RedisClientType, createClient } from "redis";
import { MessageFromApi, EngineResponse } from "@exchange/types";

export class RedisManager {
  private client: RedisClientType;
  private publisher: RedisClientType;
  private static instance: RedisManager;

  private constructor() {
    this.client = createClient();
    this.client.connect();
    this.publisher = createClient();
    this.publisher.connect();
  }

  public static getInstance() {
    if (!this.instance) {
      this.instance = new RedisManager();
    }
    return this.instance;
  }
  
  // pub sub are fire and forgot, but since we need data to be returned we first subscribe to channel then publish and consumer sends the message again 

  public sendAndAwait(message: MessageFromApi) {
    return new Promise<EngineResponse>((resolve) => {
      const id = message.clientId;
      this.client.subscribe(`client_${id}`, (message) => {
        this.client.unsubscribe(`client_${id}`);
        resolve(JSON.parse(message) as EngineResponse);
      });
      this.publisher.lPush("messages", JSON.stringify(message));
    });
  }
}
