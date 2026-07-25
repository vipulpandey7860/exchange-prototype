//what a single user can do and what it looks like
import type { wsMessage, IncomingMessage } from "@exchange/types";
import { WebSocket } from "ws";
import { SubscriptionManager } from "./SubscriptionManager";

export class User{
   private id: string;
    private ws: WebSocket;

     constructor(id: string, ws: WebSocket) {
        this.id = id;
        this.ws = ws;
        this.addListeners();
    }

    subscriptions: string[] = [];

    public subscribe(subscription: string) {
        this.subscriptions.push(subscription);
    }

    public unsubscribe(subscription: string) {
        this.subscriptions = this.subscriptions.filter((s) => s !== subscription);
    }

    emit(message: wsMessage) {
        this.ws.send(JSON.stringify(message));
    }

    private addListeners() {
        this.ws.onmessage = (event) => {
            const parsedMessage: IncomingMessage = JSON.parse(event.data.toString());
            if (parsedMessage.method === "SUBSCRIBE") {
                parsedMessage.params.forEach((s: string) => SubscriptionManager.getInstance().subscribe(this.id, s));
            }

            if (parsedMessage.method === "UNSUBSCRIBE") {
                parsedMessage.params.forEach((s: string) => SubscriptionManager.getInstance().unsubscribe(this.id, parsedMessage.params[0]));
            }
        }
    }

}