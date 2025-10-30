<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="200" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://coveralls.io/github/nestjs/nest?branch=master" target="_blank"><img src="https://coveralls.io/repos/github/nestjs/nest/badge.svg?branch=master#9" alt="Coverage" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

Wedbush Robo-Advisor Order Splitter (NestJS + TypeScript)

Provides REST endpoints to:
- Split a total BUY/SELL amount across a model portfolio by weights
- Compute quantities using fixed $100 price unless an override price is provided per symbol
- Return next market open time (Mon–Fri, 09:30 local)
- Return in-memory historic orders (no persistence)

Response times are instrumented and logged in milliseconds to the console for every request.

## Installation

```bash
$ npm install
```

## Running the app

```bash
# development
$ npm run start

# watch mode
$ npm run start:dev

# production mode
$ npm run start:prod
```

### Swagger API Docs

- After starting the app, open `http://localhost:3000/docs` for interactive Swagger UI.
- OpenAPI JSON is available at `http://localhost:3000/docs-json`.

## Configuration

- SHARE_DECIMALS: number of decimal places allowed for share quantity (default: 3)

Example:

```bash
SHARE_DECIMALS=7 npm run start:dev
```

## API

Base URL: http://localhost:3000

### POST /orders/split

Split a total amount across portfolio weights and compute share quantities.

Request body:

```json
{
  "orderType": "BUY",
  "totalAmount": 100,
  "modelPortfolio": [
    { "symbol": "AAPL", "weight": 60, "price": 100 },
    { "symbol": "TSLA", "weight": 40 }
  ]
}
```

Notes:
- Weights may be provided as percentages summing to ~100, or as fractions summing to ~1. Both are accepted.
- If a line-level `price` is omitted, a fixed fallback of $100 is used.

Sample cURL:

```bash
curl -s \
  -H "Content-Type: application/json" \
  -X POST http://localhost:3000/orders/split \
  -d '{
    "orderType":"BUY",
    "totalAmount":100,
    "modelPortfolio":[
      {"symbol":"AAPL","weight":60},
      {"symbol":"TSLA","weight":40}
    ]
  }' | jq
```

Response:

```json
{
  "orderType": "BUY",
  "totalAmount": 100,
  "lines": [
    { "symbol": "AAPL", "weight": 0.6, "price": 100, "amount": 60, "quantity": 0.6 },
    { "symbol": "TSLA", "weight": 0.4, "price": 100, "amount": 40, "quantity": 0.4 }
  ],
  "executeAt": "2025-10-30T09:30:00.000Z",
  "decimalsUsed": 3,
  "createdAt": "2025-10-30T01:23:45.678Z"
}
```

### GET /orders

Returns in-memory historic split orders in reverse chronological order.

```bash
curl -s http://localhost:3000/orders | jq
```

## Dependencies

- @nestjs/common, @nestjs/core, @nestjs/platform-express
- rxjs, reflect-metadata

No database or external services are used; data is stored in-memory only.

## Support

Nest is an MIT-licensed open source project. It can grow thanks to the sponsors and support by the amazing backers. If you'd like to join them, please [read more here](https://docs.nestjs.com/support).

## License

MIT
