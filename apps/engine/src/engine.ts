import { Fill, Order, UserBalance, MessageFromApi, DbUpdateMessage } from "@exchange/types";
import { Orderbook } from "./orderbook";
import { RedisManagerEngine } from "./redis-manager-engine";

export class Engine {
  private orderBooks: Orderbook[] = [];
  private balances: Map<string, UserBalance> = new Map();


  addOrderBook(orderBook: Orderbook) {
    this.orderBooks.push(orderBook);
  }

  addUser(userId: string, balances: UserBalance) {
    this.balances.set(userId, balances);
  }

  process({ message, clientId, type }: MessageFromApi) {
    switch (type) {
      case "CREATE_ORDER":
        try {
          const { fills, executedQuantity, orderId } = this.createOrder({
            price: message.price,
            quantity: message.quantity,
            clientId: clientId,
            userId: message.userId,
            type: message.type,
            market: message.market,
          });
          return { fills, executedQuantity, orderId };
        } catch (error) {
          throw new Error(error instanceof Error ? error.message : "something went wrong");
        }
      case "CANCEL_ORDER":
        try {
          const { orderId } = this.cancelOrder(message.orderId, message.market);
          return { orderId };
        } catch (error) {
          throw new Error(error instanceof Error ? error.message : "something went wrong");
        }
      case "GET_DEPTH":
        try {
          const { asks, bids } = this.getDepth(message.market);
          return { asks, bids };
        } catch (error) {
          throw new Error(error instanceof Error ? error.message : "something went wrong");
        }
      case "GET_OPEN_ORDERS":
        try {
          const openOrders = this.getOpenOrders(message.market, message.userId);
          return openOrders;
        } catch (error) {
          throw new Error(error instanceof Error ? error.message : "something went wrong");
        }
      case "ADD_ORDERBOOK":
        try {
          this.addOrderBook(new Orderbook([], [], 0, message.baseAsset, message.quoteAsset));
          return { success: true, message: "Orderbook added successfully" };
        } catch (error) {
          throw new Error(error instanceof Error ? error.message : "something went wrong");
        }
      case "ADD_USER":
        try {
          this.addUser(message.userId, message.balances);
          return { success: true, message: "User added successfully" };
        } catch (error) {
          ("error", error);
          throw new Error(error instanceof Error ? error.message : "something went wrong");
        }
    }
  }

  createOrder(order: {
    price: number;
    quantity: number;
    clientId: string;
    userId: string;
    type: "buy" | "sell";
    market: string;
  }) {
    const orderBook = this.orderBooks.find(
      (book) => book.getTicker() === order.market,
    );

    if (!orderBook) {
      throw new Error("market not found");
    }

    this.checkAndLockUserBalnce(
      order.userId,
      orderBook.baseAsset,
      orderBook.quoteAsset,
      order.price,
      order.quantity,
      order.type,
    );

    const orderToPlace: Order = {
      quantity: order.quantity,
      price: order.price,
      orderId: crypto.randomUUID(),
      userId: order.userId,
      type: order.type,
      filled: 0,
    };

    const { fills, executedQuantity } = orderBook?.placeOrder(orderToPlace);

    this.updateUserBalance(
      order.userId,
      fills,
      order.type,
      orderBook.quoteAsset,
      orderBook.baseAsset,
      order.price,
    );

    this.updateDbOrders(orderToPlace, executedQuantity, fills, order.market);
    this.persistToDb(fills, order.market, order.userId);
    this.publishWsTrades(fills, order.userId, order.market);
    this.publisWsDepthUpdates(fills, order.price.toString(), order.type, order.market);

    return {
      executedQuantity,
      fills,
      orderId: orderToPlace.orderId,
    };
  }

  checkAndLockUserBalnce(
    userId: string,
    baseAsset: string,
    quoteAsset: string,
    price: number,
    quantity: number,
    type: "buy" | "sell",
  ) {
    const user = this.balances.get(userId);
    if (!user) {
      throw new Error("user not found");
    }
    if (type === "sell") {
      const baseAvailable = Number(user?.[baseAsset].available);
      if (baseAvailable < quantity) {
        throw new Error("insuffiecient funds");
      }

      user[baseAsset].locked += quantity;
      user[baseAsset].available -= quantity;
    } else {
      const quoteAvailable = Number(user?.[quoteAsset].available);
      if (quoteAvailable < quantity * price) {
        throw new Error("insuffiecient funds");
      }

      user[quoteAsset].locked += quantity * price;
      user[quoteAsset].available -= quantity * price;
    }
  }

  cancelOrder(orderId: string, market: string) {
    const orderBook = this.orderBooks.find(
      (book) => book.getTicker() === market,
    );
    if (!orderBook) {
      throw new Error("order book not found");
    }
    const order =
      orderBook.asks.find((ask) => ask.orderId === orderId) ||
      orderBook.bids.find((order) => order.orderId === orderId);

    if (!order) {
      throw new Error("order not found");
    }

    const user = this.balances.get(order.userId);
    if (!user) {
      throw new Error("order not found");
    }

    if (order.type === "buy") {
      const { price, quantity, filled } = orderBook.cancelBid(order);
      user[orderBook.quoteAsset].locked -= price * (quantity - filled);
      user[orderBook.quoteAsset].available += price * (quantity - filled);
    } else {
      const { price, quantity, filled } = orderBook.cancelAsk(order);
      user[orderBook.baseAsset].locked -= quantity - filled;
      user[orderBook.baseAsset].available += quantity - filled;
    }

    return {
      orderId,
    };
  }

  updateUserBalance(
    userId: string,
    fills: Fill[],
    type: "buy" | "sell",
    quoteAsset: string,
    baseAsset: string,
    price: number,
  ) {
    if (type === "buy") {
      fills.forEach((fill) => {
        const user = this.balances.get(userId);
        if (!user) {
          throw new Error("user not found");
        }
        const otheruser = this.balances.get(fill.otherUserId);
        if (!otheruser) {
          throw new Error("other user not found");
        }
        user[baseAsset].available += fill.quantity;
        user[quoteAsset].locked -= fill.quantity * price;
        user[quoteAsset].available += fill.quantity * (price - fill.price);

        otheruser[quoteAsset].available += fill.quantity * fill.price;
        otheruser[baseAsset].locked -= fill.quantity;
      });
    } else {
      fills.forEach((fill) => {
        const user = this.balances.get(userId);
        if (!user) {
          throw new Error("user not found");
        }
        const otheruser = this.balances.get(fill.otherUserId);
        if (!otheruser) {
          throw new Error("other user not found");
        }
        user[baseAsset].locked -= fill.quantity;
        user[quoteAsset].available += fill.quantity * fill.price;

        otheruser[baseAsset].available += fill.quantity;
        otheruser[quoteAsset].locked -= fill.quantity * fill.price;
      });
    }
  }

  getOpenOrders(market: string, userId: string) {
    const orderbook = this.orderBooks.find(
      (book) => book.getTicker() === market,
    );
    if (!orderbook) {
      throw new Error("orderbook not found");
    }

    const openOrders = orderbook.getOpenOrders(userId);
    return openOrders;
  }

  getDepth(market: string) {
    const orderbook = this.orderBooks.find(
      (book) => book.getTicker() === market,
    );
    if (!orderbook) {
      throw new Error("orderbook not found");
    }
    const { asks, bids } = orderbook?.getDepth();
    return { asks, bids };
  }

  persistToDb(fills:Fill[], market: string , userId: string) {
    fills.forEach(fill => {
      RedisManagerEngine.getInstance().pushMessage("db_updates", JSON.stringify({
        type: "TRADE_ADDED",
        data: {
          market: market,
          id: fill.tradeId,
          isBuyerMaker: fill.otherUserId === userId,
          price: fill.price,
          quantity: fill.quantity,
          quoteQuantity: (fill.quantity * fill.price).toString(),
          timestamp: Date.now(),
        },
      }));
    });
  }

  updateDbOrders(
    order: Order,
    executedQty: number,
    fills: Fill[],
    market: string,
  ) {
    RedisManagerEngine.getInstance().pushMessage("db_updates", JSON.stringify({
      type: "ORDER_UPDATE",
      data: {
        orderId: order.orderId,
        executedQty: executedQty,
        market: market,
        price: order.price.toString(),
        quantity: order.quantity.toString(),
        side: order.type,
      },
    }));

    fills.forEach((fill) => {
      RedisManagerEngine.getInstance().pushMessage("db_updates", JSON.stringify({
        type: "ORDER_UPDATE",
        data: {
          orderId: fill.otherOrderId,
          executedQty: fill.quantity,
        },
      }));
    });
  }

  publishWsTrades(fills: Fill[], userId: string, market: string) {
    fills.forEach((fill) => {
      RedisManagerEngine.getInstance().publishMessage(`trade@${market}`, {
        type: "ticker",
        data: {
          e: "ticker",
          id: Date.now(),
          s: market,
        },
      });
    });
  }

  publisWsDepthUpdates(
    fills: Fill[],
    price: string,
    side: "buy" | "sell",
    market: string,
  ) {
    const orderbook = this.orderBooks.find((o) => o.getTicker() === market);
    if (!orderbook) {
      return;
    }
    const depth = orderbook.getDepth();
    const numericPrice = Number(price);
    const fillPrices = fills.map((f) => f.price);
    
    if (side === "buy") {
      const updatedAsks = depth?.asks.filter((x) =>
        fillPrices.includes(x[0]),
      );
      const updatedBid = depth?.bids.find((x) => x[0] === numericPrice);
      RedisManagerEngine.getInstance().publishMessage(`depth@${market}`, {
        type: "depth",
        data: {
          a: updatedAsks.map(x => [x[0].toString(), x[1].toString()]),
          b: updatedBid ? [[updatedBid[0].toString(), updatedBid[1].toString()]] : [],
          id: Date.now(),
          e: "depth",
        },
      });
    }
    if (side === "sell") {
      const updatedBids = depth?.bids.filter((x) =>
        fillPrices.includes(x[0]),
      );
      const updatedAsk = depth?.asks.find((x) => x[0] === numericPrice);
      RedisManagerEngine.getInstance().publishMessage(`depth@${market}`, {
        type: "depth",
        data: {
          a: updatedAsk ? [[updatedAsk[0].toString(), updatedAsk[1].toString()]] : [],
          b: updatedBids.map(x => [x[0].toString(), x[1].toString()]),
          id: Date.now(),
          e: "depth",
        },
      });
    }
  }
}
