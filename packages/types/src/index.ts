export interface Order {
  price: number;
  quantity: number;
  orderId: string;
  userId: string;
  filled: number;
  type: "buy" | "sell";
}

export interface Fill {
  quantity: number;
  price: number;
  otherUserId: string;
  otherOrderId: string;
  orderId: string;
  tradeId: string;
}

export interface UserBalance {
  [key: string]: {
    available: number;
    locked: number;
  };
}

export interface CreateOrderMessage {
  market: string;
  type: "sell" | "buy";
  price: number;
  quantity: number;
  userId: string;
}

export interface CancelOrderMessage {
  orderId: string;
  market: string;
}

export interface GetDepthMessage {
  market: string;
}

export interface GetOpenOrdersMessage {
  market: string;
  userId: string;
}

export interface AddOrderbookMessage {
  baseAsset: string;
  quoteAsset: string;
}

export interface AddUserMessage {
  userId: string;
  balances: UserBalance;
}

export type CreateOrder = {
  type: "CREATE_ORDER";
  message: CreateOrderMessage;
  clientId: string;
};

export type CancelOrder = {
  type: "CANCEL_ORDER";
  message: CancelOrderMessage;
  clientId: string;
};

export type GetDepth = {
  type: "GET_DEPTH";
  message: GetDepthMessage;
  clientId: string;
};

export type GetOpenOrders = {
  type: "GET_OPEN_ORDERS";
  message: GetOpenOrdersMessage;
  clientId: string;
};

export type AddOrderbook = {
  type: "ADD_ORDERBOOK";
  message: AddOrderbookMessage;
  clientId: string;
};

export type AddUser = {
  type: "ADD_USER";
  message: AddUserMessage;
  clientId: string;
};

export type MessageFromApi =
  | CreateOrder
  | CancelOrder
  | GetDepth
  | GetOpenOrders
  | AddOrderbook
  | AddUser;

export interface TradeAddedData {
  market: string;
  id: string;
  isBuyerMaker: boolean;
  price: number;
  quantity: number;
  quoteQuantity: string;
  timestamp: number;
}

export interface OrderUpdateData {
  orderId: string;
  executedQty: number;
  market?: string;
  price?: string;
  quantity?: string;
  side?: "buy" | "sell";
}

export interface DbUpdateMessage {
  type: "TRADE_ADDED" | "ORDER_UPDATE";
  data: TradeAddedData | OrderUpdateData;
}

export interface DepthUpdate {
  type: "depth";
  data: {
    b?: [string, string][];
    a?: [string, string][];
    id: number;
    e: "depth";
  };
}

export interface TradeUpdate {
  type: "ticker";
  data: {
    c?: string;
    h?: string;
    l?: string;
    v?: string;
    V?: string;
    s?: string;
    id: number;
    e: "ticker";
  };
}

export type TickerUpdateMessage = {
  stream: string;
  data: {
    c?: string;
    h?: string;
    l?: string;
    v?: string;
    V?: string;
    s?: string;
    id: number;
    e: "ticker";
  };
};

export type wsMessage = DepthUpdate | TradeUpdate;



export const SUBSCRIBE = "SUBSCRIBE";
export const UNSUBSCRIBE = "UNSUBSCRIBE";

export type SubscribeMessage = {
  method: typeof SUBSCRIBE,
  params: string[]
}

export type UnsubscribeMessage = {
  method: typeof UNSUBSCRIBE,
  params: string[]
}

export type IncomingMessage = SubscribeMessage | UnsubscribeMessage;

export type EngineResponse =
  | { fills: Fill[]; executedQuantity: number; orderId: string }
  | { orderId: string }
  | { asks: [number, number][]; bids: [number, number][] }
  | Order[]
  | { error: string }
  | { success: boolean; message: string };