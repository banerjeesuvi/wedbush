import { Body, Controller, Get, Post } from '@nestjs/common';
import { ApiBody, ApiResponse, ApiTags } from '@nestjs/swagger';
import { OrdersService } from './orders.service';

export type OrderType = 'BUY' | 'SELL';

export interface PortfolioItemInput {
  symbol: string;
  weight: number; // can be 0..1 or 0..100
  price?: number; // optional override
}

export interface SplitOrderRequest {
  orderType: OrderType;
  totalAmount: number; // USD
  modelPortfolio: PortfolioItemInput[];
}

export interface SplitOrderLine {
  symbol: string;
  weight: number;
  price: number;
  amount: number;
  quantity: number;
}

export interface SplitOrderResponse {
  orderType: OrderType;
  totalAmount: number;
  lines: SplitOrderLine[];
  executeAt: string; // ISO timestamp for next market open
  decimalsUsed: number;
  createdAt: string; // ISO timestamp
}

@ApiTags('orders')
@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post('split')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['orderType', 'totalAmount', 'modelPortfolio'],
      properties: {
        orderType: { type: 'string', enum: ['BUY', 'SELL'] },
        totalAmount: { type: 'number', example: 100 },
        modelPortfolio: {
          type: 'array',
          items: {
            type: 'object',
            required: ['symbol', 'weight'],
            properties: {
              symbol: { type: 'string', example: 'AAPL' },
              weight: { type: 'number', example: 60 },
              price: { type: 'number', example: 100 },
            },
          },
        },
      },
      example: {
        orderType: 'BUY',
        totalAmount: 100,
        modelPortfolio: [
          { symbol: 'AAPL', weight: 60 },
          { symbol: 'TSLA', weight: 40 },
        ],
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Split order created', schema: {
    type: 'object',
    properties: {
      orderType: { type: 'string' },
      totalAmount: { type: 'number' },
      lines: {
        type: 'array',
        items: {
          type: 'object',
          properties: {
            symbol: { type: 'string' },
            weight: { type: 'number' },
            price: { type: 'number' },
            amount: { type: 'number' },
            quantity: { type: 'number' },
          },
        },
      },
      executeAt: { type: 'string' },
      decimalsUsed: { type: 'number' },
      createdAt: { type: 'string' },
    },
  }})
  split(@Body() body: SplitOrderRequest): SplitOrderResponse {
    return this.ordersService.splitOrder(body);
  }

  @Get()
  @ApiResponse({ status: 200, description: 'Historic orders', schema: {
    type: 'array', items: { $ref: undefined }, example: [
      {
        orderType: 'BUY',
        totalAmount: 100,
        lines: [
          { symbol: 'AAPL', weight: 0.6, price: 100, amount: 60, quantity: 0.6 },
          { symbol: 'TSLA', weight: 0.4, price: 100, amount: 40, quantity: 0.4 }
        ],
        executeAt: '2025-10-30T09:30:00.000Z',
        decimalsUsed: 3,
        createdAt: '2025-10-30T01:23:45.678Z'
      }
    ]
  }})
  list(): SplitOrderResponse[] {
    return this.ordersService.getHistoricOrders();
  }
}


