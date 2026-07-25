import { Order, Fill } from "@exchange/types";

export class Orderbook {
  bids: Order[];
  asks: Order[];
  currentPrice: number;
  baseAsset: string;
  quoteAsset: string;

  constructor(
    bids: Order[],
    asks: Order[],
    currentPrice: number,
    baseAsset: string,
    quoteAsset: string,
  ) {
    this.bids = bids;
    this.asks = asks;
    this.currentPrice = currentPrice || 0;
    this.baseAsset = baseAsset;
    this.quoteAsset = quoteAsset;
  }

  getTicker() {
    return `${this.baseAsset}_${this.quoteAsset}`;
  }

  getDepth(): {
    asks: [number, number][];
    bids: [number, number][];
  } {
    let asks = [];
    let bids = [];

    const askMap = new Map();
    const bidMap = new Map();

    for (const { price, quantity, filled } of this.asks) {
      askMap.set(price, (askMap.get(price) ?? 0) + (quantity - filled));
    }

    for (const { price, quantity, filled } of this.bids) {
      bidMap.set(price, (bidMap.get(price) ?? 0) + (quantity - filled));
    }

    asks = [...askMap.entries()];
    bids = [...bidMap.entries()];

    return { asks, bids };
  }

  placeOrder(order: Order): {
    fills: Fill[];
    executedQuantity: number;
  } {
    if (order.type == "sell") {
      const { executedQuantity, fills } = this.handleSell(order);
      order.filled += executedQuantity;
      if (executedQuantity == order.quantity) {
        return {
          executedQuantity,
          fills,
        };
      }
      this.asks.push(order);
      return {
        executedQuantity,
        fills,
      };
    } else {
      const { executedQuantity, fills } = this.handleBuy(order);
      order.filled += executedQuantity;
      if (executedQuantity === order.quantity) {
        return {
          executedQuantity,
          fills,
        };
      }
      this.bids.push(order);
      return {
        executedQuantity,
        fills,
      };
    }
  }

  handleSell(order: Order): {
    executedQuantity: number;
    fills: Fill[];
  } {
    let fills = [];
    let executedQuantity = 0;

    for (let i = 0; i < this.bids.length; i++) {
      if (
        this.bids[i].price >= order.price &&
        executedQuantity < order.quantity &&
        this.bids[i].userId !== order.userId
      ) {
        let remainingQuantity = Math.min(
          this.bids[i].quantity - this.bids[i].filled,
          order.quantity - executedQuantity,
        );
        executedQuantity += remainingQuantity;
        this.bids[i].filled += remainingQuantity;
        this.currentPrice = this.bids[i].price;
        fills.push({
          quantity: remainingQuantity,
          price: this.bids[i].price,
          otherUserId: this.bids[i].userId,
          otherOrderId: this.bids[i].orderId,
          orderId: order.orderId,
          tradeId: crypto.randomUUID(),
        });
      }
    }

    for (let i = 0; i < this.bids.length; i++) {
      if (this.bids[i].filled === this.bids[i].quantity) {
        this.bids.splice(i, 1);
        i--;
      }
    }

    return {
      fills,
      executedQuantity,
    };
  }

  handleBuy(order: Order): {
    executedQuantity: number;
    fills: Fill[];
  } {
    let executedQuantity = 0;
    let fills = [];

    for (let i = 0; i < this.asks.length; i++) {
      if (
        this.asks[i].price <= order.price &&
        executedQuantity < order.quantity &&
        this.asks[i].userId !== order.userId
      ) {
        let remainingQuantity = Math.min(
          order.quantity - executedQuantity,
          this.asks[i].quantity - this.asks[i].filled,
        );
        executedQuantity += remainingQuantity;
        this.asks[i].filled += remainingQuantity;
        this.currentPrice = this.asks[i].price;
        fills.push({
          quantity: remainingQuantity,
          price: this.asks[i].price,
          otherUserId: this.asks[i].userId,
          otherOrderId: this.asks[i].orderId,
          orderId: order.orderId,
          tradeId: crypto.randomUUID(),
        });
      }
    }

    for (let i = 0; i < this.asks.length; i++) {
      if (this.asks[i].filled === this.asks[i].quantity) {
        this.asks.splice(i, 1);
        i--;
      }
    }

    return {
      executedQuantity,
      fills,
    };
  }

  getOpenOrders(userId: string) {
    const openBids = this.bids.filter((bidOrder) => bidOrder.userId === userId);
    const openAsks = this.asks.filter((askOrder) => askOrder.userId === userId);

    return [...openAsks, ...openBids];
  }

  cancelAsk(order: Order) {
    const targetOrder = this.asks.findIndex(
      (askOrder) => askOrder.orderId === order.orderId,
    );
    if (targetOrder === -1) {
      throw new Error("order not found");
    }
    const { price, quantity, filled } = this.asks[targetOrder];

    this.asks.splice(targetOrder, 1);
    return {
      price,
      quantity,
      filled,
    };
  }

  cancelBid(order: Order) {
    const targetOrder = this.bids.findIndex(
      (bidOrder) => bidOrder.orderId === order.orderId,
    );
    if (targetOrder === -1) {
      throw new Error("order not found");
    }
    const { price, quantity, filled } = this.bids[targetOrder];

    this.bids.splice(targetOrder, 1);
    return {
      price,
      quantity,
      filled,
    };
  }
}
