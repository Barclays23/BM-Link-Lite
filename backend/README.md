# BM-Link-Lite Backend

NestJS API for BM-Link-Lite. The backend provides account registration, login, access-token authentication, refresh-token rotation, authenticated URL management, and public short-link redirects.

## Requirements

- Node.js (LTS) and npm
- MongoDB or MongoDB Atlas
- Environment variables listed in `.env.example`

## Setup

```bash
npm install
```

Create a `.env` file using `.env.example` as a template. Configure `MONGODB_URI`, `JWT_SECRET`, `JWT_REFRESH_SECRET`, `FRONTEND_URL`, and `SHORT_URL_BASE`. Use separate strong random secrets of at least 32 characters for the access and refresh tokens. `SHORT_URL_BASE` should include the public redirect prefix, for example `https://your-api-domain.example/r`.

## Run

```bash
npm run start:dev
```

The API uses the `/api` prefix, except the public redirect endpoint `GET /r/:code`.

## Test and build

```bash
npm test
npm run lint
npm run build
npm run test:e2e
```

## Architecture

- `auth/`: authentication controller, application service, JWT strategy/guard, token contract, and JWT adapter.
- `users/`: user application service, repository contract, Mongoose repository adapter, and password-hashing contract/adapter.
- `urls/`: URL application service, repository contract, Mongoose repository adapter, short-code generator contract/adapter, and redirect controller.
- Controllers depend on service interfaces, never concrete service classes. Service implementations depend on repository and infrastructure interfaces. NestJS modules bind each interface token to its concrete implementation.

This separation applies SOLID principles, particularly Dependency Inversion: business rules do not directly depend on Mongoose models, bcrypt, JWT implementation details, or the random-code implementation. The unit tests provide substitute implementations of these contracts so service behaviour can be tested without a database.

See the repository-level [README](../README.md) for the complete project requirements, API table, frontend setup, deployment notes, and AI-assistance disclosure.


### Layer contracts and implementations

The service contracts are separate from their implementations:

- `auth/interfaces/auth.service.interface.ts` → `auth/auth.service.ts`
- `users/interfaces/users.service.interface.ts` → `users/users.service.ts`
- `urls/interfaces/urls.service.interface.ts` → `urls/urls.service.ts`

Controllers inject `AUTH_SERVICE`, `USERS_SERVICE`, and `URLS_SERVICE` tokens with the corresponding service contract types. The JWT strategy also consumes `UsersServiceContract`, not the concrete `UsersService`.

There is no separate controller interface because controllers are inbound HTTP adapters, not dependencies consumed by another layer. Their abstraction boundary is the service interface injected into the controller. Interface files contain contracts only; concrete implementations and domain error classes are stored in their own files.
