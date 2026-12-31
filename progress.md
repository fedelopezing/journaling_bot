# Progress Log — Metas 2027 Bot

**Last Updated:** 2026-12-31

## Current State

- Especificación cerrada (`docs/PRDs/prd---metas-2027-bot-telegram.md` v1.1 y `docs/PRDs/plan-tecnico.md`).
- Skills del stack y roles instaladas en `.agents/skills/` (14 en total).
- Completadas `F01`, `F02`, `F03`, `F04`, `R01`, `F05`, `F06`, `F07`, `F08` (**MVP v1.0.0 completo**).
- `AGENTS.md`, `feature_list.json`, `docs/pipeline-desarrollo.md` y `session-handoff.md` actualizados a **Arquitectura Hexagonal Pragmática**.
- Feature activa: ninguna (`null`).

## 2026-12-31 — Inicialización de Skills y Harness

### What Changed
- Skills instaladas en `.agents/skills/`: `vitest`, `postgresql-table-design`, `typescript-best-practices`, `typeorm`, `telegram-bot-grammy`, `software-architecture`, `database-migrations`, `nestjs-best-practices` (más las 6 oficiales `nestjs*`).
- Harness creado: `AGENTS.md`, `feature_list.json` (`F01`–`F08`), `progress.md`, `session-handoff.md`, `init.sh` y `docs/pipeline-desarrollo.md`.

### Verification Evidence
- `node validate-harness.mjs --target c:\Users\fedel\NestJs\journaling-bot` → `Overall: 100/100` (instructions 5/5, state 5/5, verification 5/5, scope 5/5, lifecycle 5/5).

## 2026-12-31 — F01: Dependencias, validación de entorno y config TypeORM

### What Changed
- Dependencias instaladas en `package.json`: `grammy@^1.48.1`, `@nestjs/typeorm@^12.0.4`, `typeorm@^1.1.4`, `pg@^8.23.1`, `@nestjs/config@^12.1.2`, `@nestjs/schedule@^12.0.5`, `luxon@^3.7.2`, `@types/luxon@^3.7.6` y `@types/pg@^8.23.1`.
- Creado `.env.example`, `src/config/env.validation.ts` (+ `.spec.ts`), `src/config/typeorm.config.ts` y actualizado `src/app.module.ts`.

### Verification Evidence
- `npm run lint; npm run build; npm test` → **PASS** (`oxlint`: 0 warnings, 0 errors; `nest build`: exit 0; `vitest`: 2 test files, 6 tests passed).

## 2026-12-31 — F02: Entidades TypeORM, migración inicial y seed idempotente

### What Changed
- Creadas las 4 entidades MVP en `src/database/entities/`, la migración `1700000000000-InitSchema.ts` y el seed idempotente `src/database/seeds/seed-habits.ts`.

### Verification Evidence
- `npm run lint; npm run build; npm test` → **PASS** (`oxlint`: 0 warnings, 0 errors on 15 files; `nest build`: exit 0; `vitest`: 2 test files, 6 tests passed).

## 2026-12-31 — F03: Helpers de fechas y zona horaria America/Asuncion

### What Changed
- Creado `src/common/date.utils.ts` y `src/common/date.utils.spec.ts` (11 tests con Vitest).

### Verification Evidence
- `npm run lint; npm test` → **PASS** (`oxlint`: 0 warnings, 0 errors on 17 files; `vitest`: 3 test files, 17 tests passed).

## 2026-12-31 — F04 + Adopción de Arquitectura Hexagonal Pragmática

### What Changed
- Implementada `F04` en `src/journaling/` (estructura inicial plana).
- Actualizado `AGENTS.md` con reglas obligatorias de **Arquitectura Hexagonal Pragmática** (`domain/models`, `domain/ports`, `domain/errors`, `application/use-cases`, `infrastructure/`), prohibición de `utils.ts` genéricos, errores en archivos dedicados y Swagger en `*.swagger.ts` aparte para endpoints HTTP.
- Agregada feature `R01` en `feature_list.json` para migrar `F01`–`F04` a la nueva estructura antes de implementar `F05`.

### Verification Evidence
- `node validate-harness.mjs --target c:\Users\fedel\NestJs\journaling-bot` → `Overall: 100/100` (5/5 en los 5 subsistemas).

### Next Step
- Ejecutar **`R01`** para migrar `src/common/`, `src/database/` y `src/journaling/` a `src/shared/` y `src/modules/journaling/` antes de arrancar `F05`.

## 2026-12-31 — R01: Migrar F01–F04 a Arquitectura Hexagonal Pragmática (`AGENTS.md`)

### What Changed
- `src/common/date.utils.*` → `src/shared/time/asuncion-clock.*`.
- Creado `src/shared/errors/domain.error.ts` y `src/modules/journaling/domain/errors/journaling.error.ts` (`HabitNotFoundError`, `EmptyNoteError`, `InvalidWeekNumberError`, `NotePersistenceError`).
- Creados modelos puros (`src/modules/journaling/domain/models/*.model.ts`), ports con DI Symbols (`src/modules/journaling/domain/ports/*.repository.port.ts`) y calculadora pura (`src/modules/journaling/domain/services/weekly-dashboard.calculator.ts`).
- Creados 9 casos de uso (1 por archivo) en `src/modules/journaling/application/use-cases/*.use-case.ts` inyectando ports por tokens DI (cero imports de TypeORM o `grammy`).
- Movidas entidades (`*.orm-entity.ts`), migración y seed a `src/modules/journaling/infrastructure/persistence/` y creados los 4 repositorios TypeORM (`typeorm-*.repository.ts`).
- Actualizado `src/modules/journaling/journaling.module.ts` y `src/config/typeorm.config.ts` (globs ESM `modules/*/infrastructure/persistence/...`).
- Eliminadas carpetas legacy `src/common/`, `src/database/` y `src/journaling/`.
- Tests colocados actualizados y pasando (`asuncion-clock.spec.ts`, `weekly-dashboard.calculator.spec.ts`, `get-weekly-dashboard.use-case.spec.ts`, `append-daily-note.use-case.spec.ts`, `toggle-habit.use-case.spec.ts`, `typeorm-daily-note.repository.spec.ts`).

### Verification Evidence
- `npm run lint; npm run build; npm test` → **PASS** (`oxlint --type-aware`: 0 warnings, 0 errors en 48 archivos; `nest build`: exit 0; `vitest run`: 8 test files passed, 31 tests passed).
- Búsqueda de imports `typeorm|grammy|@nestjs/typeorm` en `domain/` y `application/` → **0 coincidencias**.

### Next Step
- Iniciar **`F05`** bajo `src/modules/telegram/`.

## 2026-12-31 — F05: TelegramModule con grammy, Long Polling, middleware, teclados y formatter

### What Changed
- Creado `src/modules/telegram/domain/errors/invalid-callback-data.error.ts` extendiendo `DomainError`.
- Creado `src/modules/telegram/infrastructure/middlewares/chat-auth.middleware.ts` (`String(ctx.chat?.id) === TELEGRAM_CHAT_ID`, descarta silenciosamente otros chats) + `chat-auth.middleware.spec.ts` (3 tests).
- Creado `src/modules/telegram/infrastructure/keyboards/checkin.keyboard.ts` (`buildToggleCallbackData`, `buildNoteCallbackData`, `parseCallbackData` con discriminated union y validación `<= 64` bytes, `buildCheckinKeyboard`) + `checkin.keyboard.spec.ts` (5 tests).
- Creado `src/modules/telegram/infrastructure/formatters/dashboard-html.formatter.ts` (`formatDashboardHtml` con `<pre>` alineado y `escapeTelegramHtml`).
- Creado `src/modules/telegram/infrastructure/telegram-bot.service.ts` (`onModuleInit` / `onModuleDestroy` con Long Polling no bloqueante, middleware auth registrado primero, `isMessageNotModifiedError` y `editMessageTextSafe`).
- Creado `src/modules/telegram/telegram.module.ts` importando `JournalingModule` y exportando `TelegramBotService`.

### Verification Evidence
- `npm run lint; npm run build; npm test` → **PASS** (`oxlint --type-aware`: 0 warnings, 0 errors en 56 archivos; `nest build`: exit 0; `vitest run`: 10 test files passed, 39 tests passed).

### Next Step
- Iniciar **`F06`**: implementar handlers delgados en `src/modules/telegram/infrastructure/handlers/` (`commands.handler.ts`, `callbacks.handler.ts`, `messages.handler.ts` y `callbacks.handler.spec.ts`).

## 2026-12-31 — F06: Handlers delgados de comandos, callbacks y notas

### What Changed
- Creado `src/modules/telegram/infrastructure/handlers/commands.handler.ts` (`/start` idempotente con 2 fijados y recreación si fueron borrados, `/meta [texto]` multilínea, `/hoy`, `/ayer` y `/resumen` con últimas 5 notas).
- Creado `src/modules/telegram/infrastructure/handlers/callbacks.handler.ts` (`t:<date>:<slug>` con toggle, `answerCallbackQuery`, edición de teclado y actualización condicional del fijado 2 solo si la fecha es de la semana actual; `n:<date>` con `ForceReply`).
- Creado `src/modules/telegram/infrastructure/handlers/messages.handler.ts` (reply a `ForceReply` extrayendo la fecha embebida + texto libre a hoy con append `\n`, ignorando comandos `/` y notas vacías).
- Registrados los 3 handlers en `src/modules/telegram/telegram.module.ts`.
- Creado `src/modules/telegram/infrastructure/handlers/callbacks.handler.spec.ts` (4 tests con Vitest).

### Verification Evidence
- `npm run lint; npm run build; npm test` → **PASS** (`oxlint --type-aware`: 0 warnings, 0 errors en 60 archivos; `nest build`: exit 0; `vitest run`: 11 test files passed, 43 tests passed).

### Next Step
- Iniciar **`F07`**: implementar `SchedulerModule` y `JournalingCron` en `src/modules/scheduler/` (`30 21 * * *` diario y `0 8 * * 1` lunes en `America/Asuncion`).

## 2026-12-31 — F07: Scheduler diario 21:30 y cierre semanal lunes 08:00

### What Changed
- Creado `src/modules/scheduler/infrastructure/journaling.cron.ts` con `@Cron('30 21 * * *', { timeZone: 'America/Asuncion' })` (check-in diario) y `@Cron('0 8 * * 1', { timeZone: 'America/Asuncion' })` (cierre de semana anterior con `%`, badge de meta `>= 85%`, notas de la semana, incremento de `current_week` con reinicio y aviso en semana 12, y actualización limpia del Mensaje Fijado 2).
- Creado `src/modules/scheduler/scheduler.module.ts` importando `JournalingModule` y `TelegramModule`.
- Creado `src/modules/scheduler/infrastructure/journaling.cron.spec.ts` (3 tests con Vitest).

### Verification Evidence
- `npm run lint; npm run build; npm test` → **PASS** (`oxlint --type-aware`: 0 warnings, 0 errors en 63 archivos; `nest build`: exit 0; `vitest run`: 12 test files passed, 46 tests passed).

### Next Step
- Iniciar **`F08`**: crear `ecosystem.config.js` (PM2 fork, `instances: 1`), módulo `/health` mínimo, conectar `JournalingModule`, `TelegramModule`, `SchedulerModule` y `HealthModule` en `src/app.module.ts`, actualizar `test/app.e2e-spec.ts` y correr `npm run lint; npm run build; npm test; npm run test:e2e`.

## 2026-12-31 — F08: Configuración PM2, /health mínimo y verificación final

### What Changed
- Creado `ecosystem.config.js` (ESM) con `name: 'metas-2027-bot'`, `script: 'dist/main.js'`, `instances: 1`, `exec_mode: 'fork'`, `autorestart: true`, `max_memory_restart: '300M'` y `env: { NODE_ENV: 'production', TZ: 'America/Asuncion' }`.
- Creados `src/modules/health/health.module.ts` y `src/modules/health/infrastructure/http/health.controller.ts` (`GET /health` liveness sin DB).
- Conectados `HealthModule`, `JournalingModule`, `TelegramModule` y `SchedulerModule` en `src/app.module.ts`, y habilitado `app.enableShutdownHooks()` en `src/main.ts`.
- Actualizado `test/app.e2e-spec.ts` para verificar `GET /health` con `HealthModule`.

### Verification Evidence
- `npm run lint; npm run typecheck; npm run build; npm test; npm run test:e2e` → **PASS** (`oxlint --type-aware`: 0 warnings, 0 errors en 65 archivos; `tsc --noEmit`: exit 0; `nest build`: exit 0; `vitest run`: 12 test files / 46 tests passed; `test:e2e`: 1 test file / 1 test passed).

### Next Step
- Despliegue manual en Linode VPS (completar `.env`, correr migración + seed, `pm2 start ecosystem.config.js`, `pm2 save` y smoke test en Telegram).
