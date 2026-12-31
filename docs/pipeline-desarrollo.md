# Pipeline de Desarrollo — Metas 2027 Bot

Guía operativa paso a paso para implementar el MVP siguiendo el harness del proyecto (`AGENTS.md`, `feature_list.json`, `progress.md`, `session-handoff.md` y `init.sh`) bajo **Arquitectura Hexagonal Pragmática (Ports & Adapters)**.

---

## Flujo General

```mermaid
flowchart LR
    P0["Fase 0: Pre-requisitos (BotFather + PostgreSQL)"] --> F01["F01: Deps + Env + DomainError + TypeORM Config"]
    F01 --> F02["F02: Models + ORM Entities + Migración + Seed"]
    F01 --> F03["F03: shared/time/asuncion-clock"]
    F02 --> F04["F04: Dominio Inicial"]
    F03 --> F04
    F04 --> R01["R01: Refactor a Hexagonal Pragmática"]
    R01 --> F05["F05: TelegramModule + Auth Middleware + Keyboards + Formatter"]
    F05 --> F06["F06: Handlers Delgados (Comandos, Callbacks, Notas)"]
    F06 --> F07["F07: Crons 21:30 y Lunes 08:00"]
    F07 --> F08["F08: PM2 + /health + QA Final"]
```

---

## Mapa de Roles y Skills

| Rol | Skills que carga el agente | Responsabilidad en el pipeline |
| :--- | :--- | :--- |
| **Arquitecto de Software** | `software-architecture` | Límites `domain` / `application` / `infrastructure`, puertos, errores tipados, sin `utils.ts` genéricos. |
| **DBA** | `database-migrations`, `postgresql-table-design`, `typeorm` | 4 tablas, constraints (`UNIQUE`, FK), migración reversible y seed idempotente (`F02`). |
| **Backend Developer** | `nestjs-best-practices`, `nestjs`, `nestjs-data`, `nestjs-production`, `typescript-best-practices` | Módulos NestJS, DI por puertos, 1 caso de uso por archivo, validación `.env`, crons y ESM (`F01`, `F04`–`F08`). |
| **Especialista Telegram** | `telegram-bot-grammy` | Long Polling con `grammy`, middleware `TELEGRAM_CHAT_ID`, keyboards `<= 64 bytes`, `ForceReply` (`F05`, `F06`). |
| **QA / Testing** | `vitest`, `nestjs-testing` | Tests unitarios con `vi.fn()` colocados junto al código y e2e (`F03`, `F04`, `F06`–`F08`). |

---

## Ciclo Obligatorio por Cada Feature (`F01`–`F08`)

1. **Leer estado:** abrir `feature_list.json`, `progress.md` y `session-handoff.md`. Confirmar que solo **una** feature esté activa.
2. **Cargar skills:** revisar el campo `skills` de la feature en `feature_list.json` y respetar las reglas de arquitectura de `AGENTS.md`.
3. **Implementar en scope:** respetar la estructura hexagonal (`domain/` -> `application/use-cases/` -> `infrastructure/`), 1 caso de uso por archivo, errores en `domain/errors/*.error.ts`, sin `utils.ts` genéricos y Swagger aparte (`*.swagger.ts`) si se agregan endpoints HTTP documentados.
4. **Verificar (Gate):**
   - PowerShell: `npm run lint; npm run build; npm test`
   - Git Bash / Linux / VPS: `./init.sh`
5. **Registrar evidencia:**
   - En `feature_list.json`: pasar `status` a `"done"`, guardar comando y salida en `evidence`, y avanzar `activeFeature`.
   - En `progress.md`: agregar entrada fechada con cambios y verificación.
   - En `session-handoff.md`: actualizar objetivo inmediato para la próxima sesión.

---

## Paso a Paso Detallado

### Fase 0 — Pre-requisitos (Manual, ~15 min)

- [ ] Crear bot en `@BotFather` y guardar `TELEGRAM_BOT_TOKEN`.
- [ ] Obtener tu `TELEGRAM_CHAT_ID` personal.
- [ ] Crear base de datos PostgreSQL 14.19 (`metas_2027`) y usuario con permisos de migración.
- [ ] Confirmar Node.js y npm activos en local y en el Linode VPS.

---

### Fase 1 — Bootstrap y Base de Datos

#### `F01` · Dependencias, validación de entorno, base de errores y config TypeORM
- **Skills:** `software-architecture`, `nestjs-best-practices`, `nestjs`, `nestjs-production`, `typescript-best-practices`
- **Entregables:**
  - `npm install grammy @nestjs/typeorm typeorm pg @nestjs/config @nestjs/schedule luxon` y `npm install -D @types/luxon`
  - `.env.example` (sin secretos reales)
  - `src/config/env.validation.ts`
  - `src/config/typeorm.config.ts`
  - `src/shared/errors/domain.error.ts`
  - `src/app.module.ts` (`ConfigModule`, `TypeOrmModule`, `ScheduleModule`, manteniendo `ObserveModule`)
- **Gate:** `npm run lint; npm run build; npm test`

#### `F02` · Modelos de dominio, entidades TypeORM, migración inicial y seed idempotente
- **Depende de:** `F01`
- **Skills:** `database-migrations`, `postgresql-table-design`, `typeorm`, `nestjs-data`
- **Entregables:**
  - `src/modules/journaling/domain/models/{bot-state,habit,daily-log,daily-note}.model.ts` (tipos TS puros, sin decoradores)
  - `src/modules/journaling/infrastructure/persistence/entities/{bot-state,habit,daily-log,daily-note}.orm-entity.ts`
  - `src/modules/journaling/infrastructure/persistence/migrations/1700000000000-InitSchema.ts`
  - `src/modules/journaling/infrastructure/persistence/seeds/seed-habits.ts` (`trabajo`, `entreno`, `ingles` con `weekly_target = 5`)
- **Gate:** `npm run lint; npm run build; npm test` + ejecutar migración y seed en PostgreSQL local/staging.

---

### Fase 2 — Dominio y Tests Unitarios

#### `F03` · Reloj y fechas (`America/Asuncion`)
- **Depende de:** `F01`
- **Skills:** `typescript-best-practices`, `vitest`
- **Entregables:**
  - `src/shared/time/asuncion-clock.ts` (`todayStr`, `yesterdayStr`, `weekBounds`, `dayIndexMon0`, formato `DD/MM`)
  - `src/shared/time/asuncion-clock.spec.ts`
- **Casos obligatorios de test:** 23:59 vs 00:01 local/UTC y transición domingo → lunes.
- **Gate:** `npm run lint; npm test`

#### `F04` · Puertos, repositorios TypeORM, calculadora, errores y casos de uso
- **Depende de:** `F02`, `F03`
- **Skills:** `software-architecture`, `nestjs-best-practices`, `nestjs`, `nestjs-data`, `vitest`, `nestjs-testing`
- **Entregables:**
  - `src/modules/journaling/domain/ports/*.repository.port.ts` (contratos + tokens DI)
  - `src/modules/journaling/domain/errors/{habit-not-found,invalid-log-date}.error.ts`
  - `src/modules/journaling/domain/services/weekly-dashboard.calculator.ts` (+ `.spec.ts`)
  - `src/modules/journaling/application/use-cases/{toggle-daily-habit,append-daily-note,get-weekly-dashboard,get-summary,manage-bot-state}.use-case.ts` (+ `.spec.ts`)
  - `src/modules/journaling/infrastructure/persistence/repositories/typeorm-*.repository.ts`
  - `src/modules/journaling/journaling.module.ts`
- **Regla crítica:** `domain/` y `application/` tienen cero imports de TypeORM o `grammy`. El `%` semanal aplica `Math.min(completedInWeek, weeklyTarget)` por hábito manteniendo el conteo real `(6/5)`.
- **Gate:** `npm run lint; npm run build; npm test`

#### `R01` · Migrar `F01`–`F04` a Arquitectura Hexagonal Pragmática *(Activa)*
- **Depende de:** `F04`
- **Skills:** `software-architecture`, `nestjs-best-practices`, `nestjs-data`, `typescript-best-practices`, `vitest`
- **Entregables:**
  - Mover `src/common/date.utils.ts` -> `src/shared/time/asuncion-clock.ts` (+ `.spec.ts`) y crear `src/shared/errors/domain.error.ts`.
  - Mover `src/database/` -> `src/modules/journaling/infrastructure/persistence/{entities,migrations,seeds}` y actualizar `src/config/typeorm.config.ts`.
  - Reorganizar `src/journaling/` en `src/modules/journaling/{domain,application,infrastructure}` (models puros, ports, errors, calculadora pura, 1 use-case por archivo, repositorios TypeORM) y eliminar las carpetas planas viejas.
- **Gate:** `npm run lint; npm run build; npm test`

---

### Fase 3 — Integración Telegram (`grammy`)

#### `F05` · `TelegramModule`, Long Polling, middleware, teclados y formatter
- **Depende de:** `R01`
- **Skills:** `software-architecture`, `nestjs-best-practices`, `nestjs`, `telegram-bot-grammy`, `typescript-best-practices`
- **Entregables:**
  - `src/modules/telegram/telegram.module.ts`
  - `src/modules/telegram/domain/errors/invalid-callback-data.error.ts`
  - `src/modules/telegram/infrastructure/telegram-bot.service.ts`
  - `src/modules/telegram/infrastructure/middlewares/chat-auth.middleware.ts`
  - `src/modules/telegram/infrastructure/keyboards/checkin.keyboard.ts` (+ `.spec.ts`)
  - `src/modules/telegram/infrastructure/formatters/dashboard-html.formatter.ts`
- **Gate:** `npm run lint; npm run build; npm test`

#### `F06` · Handlers delgados de comandos, callbacks y notas
- **Depende de:** `F05`
- **Skills:** `nestjs-best-practices`, `telegram-bot-grammy`, `vitest`
- **Entregables:**
  - `src/modules/telegram/infrastructure/handlers/commands.handler.ts` (`/start`, `/meta`, `/hoy`, `/ayer`, `/resumen`)
  - `src/modules/telegram/infrastructure/handlers/callbacks.handler.ts` (`t:<date>:<slug>`, `n:<date>`) (+ `.spec.ts`)
  - `src/modules/telegram/infrastructure/handlers/messages.handler.ts` (`ForceReply` con fecha + texto libre a hoy con append `\n`)
- **Edge cases a cubrir:**
  - Handlers sin queries de DB ni cálculos de dominio (delegan a use-cases).
  - Responder un check-in después de medianoche cuenta para la fecha embebida en el botón.
  - `/start` no duplica mensajes fijados si ya existen IDs en `bot_state`.
- **Gate:** `npm run lint; npm run build; npm test`

---

### Fase 4 — Automatización y Despliegue en Linode

#### `F07` · Scheduler (`@nestjs/schedule`)
- **Depende de:** `F06`
- **Skills:** `nestjs-best-practices`, `nestjs`, `vitest`
- **Entregables:**
  - `src/modules/scheduler/scheduler.module.ts`
  - `src/modules/scheduler/infrastructure/journaling.cron.ts` (`30 21 * * *` diario y `0 8 * * 1` lunes en `America/Asuncion`) (+ `.spec.ts`)
- **Gate:** `npm run lint; npm run build; npm test`

#### `F08` · PM2, módulo `/health` y validación en producción
- **Depende de:** `F07`
- **Skills:** `nestjs-production`, `nestjs-testing`
- **Entregables:**
  - `ecosystem.config.js` (`instances: 1`, `exec_mode: 'fork'`, `autorestart: true`, `max_memory_restart: '300M'`, `TZ: 'America/Asuncion'`)
  - `src/modules/health/health.module.ts` y `src/modules/health/infrastructure/http/health.controller.ts` (si se activa Swagger en el futuro, decoradores en `health.swagger.ts`)
  - Validación final: `npm run lint; npm run build; npm test; npm run test:e2e`
- **Checklist de Deploy en Linode:**
  1. Subir repo y completar `.env` de producción.
  2. Ejecutar migración y seed en PostgreSQL 14.19.
  3. Levantar con `pm2 start ecosystem.config.js` y `pm2 save`.
  4. Probar flujo real en Telegram (`/start`, `/meta`, `/hoy`, `/ayer`, toggle, nota libre, `ForceReply`, `/resumen`).
  5. Confirmar en `pm2 logs metas-2027-bot` cero `409 Conflict` y timezone `America/Asuncion`.

---

## Criterio de Éxito Post-Lanzamiento (MVP)

- Usar el bot **7 días seguidos** antes de evaluar features v2.0.
- Responder el check-in diario en **menos de 10 segundos**.
- Sostener **85%+ de ejecución semanal** durante 3 semanas consecutivas.
