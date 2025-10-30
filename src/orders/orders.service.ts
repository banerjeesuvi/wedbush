import { Injectable } from '@nestjs/common';
import {
  OrderType,
  PortfolioItemInput,
  SplitOrderRequest,
  SplitOrderResponse,
} from './orders.controller';

function clampDecimals(value: number, decimals: number): number {
  const factor = Math.pow(10, decimals);
  return Math.floor(value * factor) / factor;
}

function normalizeWeights(items: PortfolioItemInput[]): PortfolioItemInput[] {
  const sum = items.reduce((acc, it) => acc + it.weight, 0);
  if (sum === 0) return items;
  // If weights sum to ~100, treat as percent; if ~1, treat as fractions
  const isPercent = Math.abs(sum - 100) < 1e-6;
  const divisor = isPercent ? 100 : sum;
  return items.map((it) => ({ ...it, weight: it.weight / divisor }));
}

function nextMarketOpen(now: Date = new Date()): Date {
  // Simplified: Mon-Fri 09:30 local time
  const openHour = 9;
  const openMinute = 30;
  const result = new Date(now);
  const day = result.getDay(); // 0 Sun, 1 Mon, ... 6 Sat

  const setToTime = (d: Date) => {
    d.setHours(openHour, openMinute, 0, 0);
    return d;
  };

  const isWeekend = (d: number) => d === 0 || d === 6;

  if (!isWeekend(day)) {
    const candidate = setToTime(new Date(result));
    if (now.getTime() <= candidate.getTime()) {
      return candidate;
    }
  }

  // Move to next weekday
  const out = new Date(result);
  do {
    out.setDate(out.getDate() + 1);
  } while (isWeekend(out.getDay()));
  return setToTime(out);
}

@Injectable()
export class OrdersService {
  private readonly fixedPrice = 100; // USD fallback
  private readonly shareDecimals: number = parseInt(
    process.env.SHARE_DECIMALS || '3',
    10,
  );
  private readonly history: SplitOrderResponse[] = [];

  splitOrder(req: SplitOrderRequest): SplitOrderResponse {
    this.validateRequest(req);
    const normalized = normalizeWeights(req.modelPortfolio);

    const lines = normalized.map((item) => {
      const price = typeof item.price === 'number' ? item.price : this.fixedPrice;
      const amount = req.totalAmount * item.weight;
      const rawQty = price > 0 ? amount / price : 0;
      const quantity = clampDecimals(rawQty, this.shareDecimals);
      return {
        symbol: item.symbol,
        weight: parseFloat(item.weight.toFixed(6)),
        price,
        amount: parseFloat(amount.toFixed(2)),
        quantity,
      };
    });

    const now = new Date();
    const executeAt = nextMarketOpen(now).toISOString();
    const response: SplitOrderResponse = {
      orderType: req.orderType,
      totalAmount: req.totalAmount,
      lines,
      executeAt,
      decimalsUsed: this.shareDecimals,
      createdAt: now.toISOString(),
    };

    this.history.push(response);
    return response;
  }

  getHistoricOrders(): SplitOrderResponse[] {
    return this.history.slice().reverse();
  }

  private validateRequest(req: SplitOrderRequest): void {
    if (req.orderType !== 'BUY' && req.orderType !== 'SELL') {
      throw new Error('orderType must be BUY or SELL');
    }
    if (typeof req.totalAmount !== 'number' || req.totalAmount <= 0) {
      throw new Error('totalAmount must be a positive number');
    }
    if (!Array.isArray(req.modelPortfolio) || req.modelPortfolio.length === 0) {
      throw new Error('modelPortfolio must be a non-empty array');
    }
    req.modelPortfolio.forEach((it, idx) => {
      if (!it || typeof it.symbol !== 'string' || it.symbol.trim() === '') {
        throw new Error(`modelPortfolio[${idx}].symbol must be a non-empty string`);
      }
      if (typeof it.weight !== 'number' || it.weight < 0) {
        throw new Error(`modelPortfolio[${idx}].weight must be a non-negative number`);
      }
      if (it.price !== undefined && (typeof it.price !== 'number' || it.price <= 0)) {
        throw new Error(`modelPortfolio[${idx}].price must be a positive number if provided`);
      }
    });
  }
}


