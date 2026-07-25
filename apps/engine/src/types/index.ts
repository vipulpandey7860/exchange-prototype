// Engine service-specific types that are not shared with other services

export interface EngineError {
  message: string;
  code?: string;
  context?: Record<string, unknown>;
}

export interface OrderbookConfig {
  baseAsset: string;
  quoteAsset: string;
  initialPrice?: number;
}
