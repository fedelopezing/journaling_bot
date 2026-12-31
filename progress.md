# Progress Log — Metas 2027 Bot

**Last Updated:** 2026-12-31

## Current State

- Especificación cerrada (`docs/PRDs/prd---metas-2027-bot-telegram.md` v1.1 y `docs/PRDs/plan-tecnico.md`).
- Skills del stack y roles instaladas en `.agents/skills/` (14 en total).
- Completadas `F01`, `F02`, `F03`, `F04` (en estructura inicial plana).
- `AGENTS.md`, `feature_list.json`, `docs/pipeline-desarrollo.md` y `session-handoff.md` actualizados a **Arquitectura Hexagonal Pragmática**.
- Feature activa: `R01` (`pending`) — refactorizar `F01`–`F04` a la nueva estructura hexagonal antes de iniciar `F05`.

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
