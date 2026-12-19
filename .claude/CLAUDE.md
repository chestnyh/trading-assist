# trading-assist

## Overview

Multi-user trading automation assistant platform. Users write rules as a JSON DSL or UI analog with provided blocks, that specify rules. Then these rules executed according specified rules.

## Technical stack

 - Type Script as primary language
 - Postgresql as persistent database
 - RabbitMQ as message broker for microiservices communication
 - Redis for logs streaming from rule execution process
 - NestJS as a framework for backend sevices by default
 - React.js as a front-end framework
 - NX as a service for managing monorepo dependencies 

## Architecture

 - `apps`: folder for applications.
    - `apps/api`: `api` service. REST API for CRUD data operations and authorization.
    - `apps/auto-trader`: `auto-trader` service. Rule engine: a backend application that executes rules defined by users.
    - `apps/log-stream`: `log-stream` service. Streams logs from `auto-trader` to the UI over SSE.
    - `apps/user-control-panel`: `user-control-panel` service. React.js SPA that provides the user interface.
 - `libs`: folder for shared libraries that are used by several services or may be in the future.
    - `libs/api-client`: typed HTTP client generated from the `api` OpenAPI spec. Don't edit by hand; regenerate.
    - `libs/api-validator`: zod request schemas, the single source of truth for validation in `api` and `api-client`.
    - `libs/configs`: loads env config per `NODE_ENV`; the central lib that services, scripts and devops tools use to read config.
    - `libs/crypto-utils`: password hashing and verification.
    - `libs/logger`: the central logging lib; all services should use it for logging.
    - `libs/models`: client that describes business entities and provides methods to work with them.
    - `libs/object-navigator`: lib to read and change deeply nested objects by path keys (used by the rule DSL).
    - `libs/service-comm`: pub/sub between services.
 - `tools`: folder for internal tooling that supports development and delivery; not part of the product.
    - `tools/development`: local workflow helpers: checks env files against their examples, checks markdown links, prepares data volumes, starts external dependencies, and sets up and tears down API integration tests.
    - `tools/devops`: deployment tool that builds and deploys project services to the hosting environment.
 - `_docs`: high-level documentation for the whole project, such as architecture, service relations and feature descriptions.

## Commands

Run everything through pnpm scripts in the form `<project>:<command>`, e.g. `pnpm api:start`, `pnpm auto-trader:test`. Commands should be added to `package.json`. Commands should be documented in `_docs/project-commands.md`.
List of important commands for development process: 
 - `pnpm all:build && pnpm all:lint && pnpm all:test && pnpm all:knip` - changes should be verified before finishing
 - `pnpm development:external-up` - run external services in docker containers for development process
 - `pnpm all:start` - to start all services
 - `pnpm models:migrations:dev` - generate new migration

## Testing

Each service have it's own strategy for testing which described in related service project structure.

## Rules

- **Never edit `libs/api-client` generated code by hand.** After changing API controllers or DTOs, regenerate: `pnpm api-client:generate-openapi` then `pnpm api-client:generate-client`, and commit `openapi.json` with the result.
- Request validation schemas live in `libs/api-validator` and are shared by the API and the frontend. Change them there, not inline in a controller.
- Read config only through `@trading-assist/configs`, never `process.env` directly.
- Respect module boundaries: apps may import libs, libs never import apps, and cross-project imports go through the `@trading-assist/*` path, not relative paths.
- New rule action: add it under `apps/auto-trader/src/actions/actions/<group>/`, register it in that group's `index.ts`, add a spec, and document it in `apps/auto-trader/_docs/actions-documentation.md`.

## Environment files

- `.env.dev`, `.env.api-int-tests`, `.env.devops` are local and hold secrets. Never print their contents or commit them.
- Adding a variable means adding it to the matching `.example` file too; the pre-commit hook blocks the commit otherwise.

## Docs

- Keep the whole project related information in `_docs` folder in related files. Create a new one if necessary
- Keep docs next to the code they decribe in README.md to avoid overloading high level documentation

## Git workflow

- Branch from `dev` and open PRs against `dev`. Branch names carry the ClickUp ticket ID: `feat/TICKET-<id>-short-name` or `fix/TICKET-<id>-short-name`.
- PR descriptions follow `.github/pull_request_template.md` and link the ClickUp task.
- Hooks: pre-commit runs env checks, markdown link checks, `all:lint` and `knip`. Fix failures; don't bypass them with `--no-verify`.

## Spec-driven changes

Larger features go through OpenSpec (`openspec/`): propose → apply → archive, using the `openspec-*` skills. Small fixes don't need a change proposal.
