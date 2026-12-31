# Pipeline de Desarrollo — Metas 2027 Bot

Guía operativa paso a paso para implementar el MVP siguiendo el harness del proyecto (`AGENTS.md`, `feature_list.json`, `progress.md`, `session-handoff.md` y `init.sh`).

---

## Flujo General

```mermaid
flowchart LR
    P0["Fase 0: Pre-requisitos (BotFather + PostgreSQL)"] --> F01["F01: Deps + Env + TypeORM Config"]
    F01 --> F02["F02: Entidades + Migración + Seed"]
    F01 --> F03["F03: date.utils (America/Asuncion)"]
    F02 --> F04["F04: Dominio + Tests Vitest"]
    F03 --> F04
    F04 --> F05["F05: TelegramModule + Middleware + Keyboards"]
    F05 --> F06["F06: Handlers (Comandos, Callbacks, Notas)"]
    F06 --> F07["F07: Crons 21:30 y Lunes 08:00"]
    F07 --> F08["F08: PM2 + /health + QA Final"]
```

---

## Ciclo Obligatorio por Cada Feature (`F01`–`F08`)

Antes de pasar a la siguiente etapa, repetí siempre este loop:

1. **Leer estado:** abrir `feature_list.json`, `progress.md` y `session-handoff.md`. Confirmar que solo **una** feature esté activa.
2. **Cargar skills:** revisar la lista `skills` de la feature en `feature_list.json`.
3. **Implementar en scope:** editar únicamente los archivos previstos para esa feature (sin features de v2.0).
4. **Verificar (Gate):**
   - PowerShell: `npm run lint; npm run build; npm test`
   - Git Bash / Linux / VPS: `./init.sh`
5. **Registrar evidencia:**
   - En `feature_list.json`: pasar `status` a `"done"`, guardar el comando y resultado en `evidence`, y avanzar `activeFeature`.
   - En `progress.md`: agregar entrada fechada con cambios y verificación.
   - En `session-handoff.md`: actualizar objetivo inmediato para la próxima sesión.

---

## Paso a Paso Detallado

### Fase 0 — Pre-requisitos (Manual, ~15 min)

- [ ] Crear bot en `@BotFather` y guardar `TELEGRAM_BOT_TOKEN`.
- [ ] Obtener tu `TELEGRAM_CHAT_ID` personal (ej. escribiéndole al bot y consultando `getUpdates`).
- [ ] Crear base de datos PostgreSQL 14.19 (`metas_2027`) y usuario con permisos de migración.
- [ ] Confirmar Node.js y npm activos en local y en el Linode VPS.

---

### Fase 1 — Bootstrap y Base de Datos

#### `F01` · Dependencias, validación de entorno y config TypeORM
- **Skills:** `software-architecture`, `nestjs-best-practices`, `nestjs`, `nestjs-production`, `typescript-best-practices`
- **Entregables:**
  - `npm install grammy @nestjs/typeorm typeorm pg @nestjs/config @nestjs/schedule luxon` y `npm install -D @types/luxon`
  - `.env.example` (sin secretos reales)
  - `src/config/env.validation.ts`
  - `src/config/typeorm.config.ts`
  - `src/app.module.ts` (`ConfigModule`, `TypeOrmModule`, `ScheduleModule`, manteniendo `ObserveModule`)
- **Gate:** `npm run lint; npm run build; npm test`
- **Prompt sugerido:** *"Implementá F01 de feature_list.json y actualizá progress.md y session-handoff.md al verificar."*

#### `F02` · Entidades TypeORM, migración inicial y seed idempotente
- **Depende de:** `F01`
- **Skills:** `database-migrations`, `postgresql-table-design`, `typeorm`, `nestjs-data`
- **Entregables:**
  - `src/database/entities/bot-state.entity.ts`
  - `src/database/entities/habit.entity.ts`
  - `src/database/entities/daily-log.entity.ts` (`UNIQUE (log_date, habit_id)`)
  - `src/database/entities/daily-note.entity.ts`
  - `src/database/migrations/1700000000000-InitSchema.ts`
  - `src/database/seeds/seed-habits.ts` (`trabajo`, `entreno`, `ingles` con `weekly_target = 5`)
- **Gate:** `npm run lint; npm run build; npm test` + ejecutar migración y seed en tu PostgreSQL local/staging y verificar las 4 tablas.

---

### Fase 2 — Dominio y Tests Unitarios

#### `F03` · Helpers de fecha (`America/Asuncion`)
- **Depende de:** `F01`
- **Skills:** `typescript-best-practices`, `vitest`
- **Entregables:**
  - `src/common/date.utils.ts` (`todayStr`, `yesterdayStr`, `weekBounds`, `dayIndexMon0`, formateo `DD/MM`)
  - `src/common/date.utils.spec.ts`
- **Casos obligatorios de test:**
  - 23:59 vs 00:01 en `America/Asuncion` (cuando UTC ya es el día siguiente).
  - Transición domingo → lunes en `weekBounds`.
- **Gate:** `npm run lint; npm test`

#### `F04` · Servicios de dominio y tests unitarios
- **Depende de:** `F02`, `F03`
- **Skills:** `software-architecture`, `nestjs-best-practices`, `nestjs`, `nestjs-data`, `vitest`, `nestjs-testing`
- **Entregables:**
  - `src/journaling/journaling.module.ts`
  - `src/journaling/state.service.ts`
  - `src/journaling/habits.service.ts`
  - `src/journaling/notes.service.ts`
  - `src/journaling/dashboard.service.ts`
  - `src/journaling/dashboard.service.spec.ts`
  - `src/journaling/notes.service.spec.ts`
- **Regla crítica:** el `%` semanal aplica `Math.min(completedInWeek, weeklyTarget)` por hábito, pero la vista individual muestra el conteo real (ej. `(6/5)`).
- **Gate:** `npm run lint; npm run build; npm test`

---

### Fase 3 — Integración Telegram (`grammy`)

#### `F05` · `TelegramModule`, Long Polling, middleware y teclados
- **Depende de:** `F04`
- **Skills:** `software-architecture`, `nestjs-best-practices`, `nestjs`, `telegram-bot-grammy`, `typescript-best-practices`
- **Entregables:**
  - `src/telegram/telegram.module.ts`
  - `src/telegram/telegram.service.ts` (`onModuleInit` / `onModuleDestroy`, middleware `chat_id`, manejo benigno de `message is not modified`)
  - `src/telegram/telegram.keyboards.ts` (`t:YYYY-MM-DD:<slug>` y `n:YYYY-MM-DD`, <= 64 bytes)
  - `src/telegram/telegram.keyboards.spec.ts`
- **Gate:** `npm run lint; npm run build; npm test`

#### `F06` · Handlers de comandos, callbacks y notas
- **Depende de:** `F05`
- **Skills:** `nestjs-best-practices`, `telegram-bot-grammy`, `vitest`
- **Entregables:**
  - `src/telegram/handlers/commands.handler.ts` (`/start`, `/meta`, `/hoy`, `/ayer`, `/resumen`)
  - `src/telegram/handlers/callbacks.handler.ts` (`t:<date>:<slug>`, `n:<date>`)
  - `src/telegram/handlers/messages.handler.ts` (`ForceReply` con fecha embebida + texto libre a hoy con append `\n`)
  - `src/telegram/handlers/callbacks.handler.spec.ts`
- **Edge cases a cubrir:**
  - Responder un check-in **después de medianoche** cuenta para la fecha embebida en el botón.
  - `/start` no duplica mensajes fijados si ya existen IDs en `bot_state`.
  - Si se marca una fecha de la semana pasada (ej. via `/ayer` el lunes), se actualiza el botón pero no se corrompe la grilla de la semana actual.
- **Gate:** `npm run lint; npm run build; npm test`

---

### Fase 4 — Automatización y Despliegue en Linode

#### `F07` · Scheduler (`@nestjs/schedule`)
- **Depende de:** `F06`
- **Skills:** `nestjs-best-practices`, `nestjs`, `vitest`
- **Entregables:**
  - `src/scheduler/scheduler.module.ts`
  - `src/scheduler/journaling.cron.ts` (`30 21 * * *` diario y `0 8 * * 1` lunes en `America/Asuncion`)
  - `src/scheduler/journaling.cron.spec.ts`
- **Gate:** `npm run lint; npm run build; npm test`

#### `F08` · PM2 y validación en producción
- **Depende de:** `F07`
- **Skills:** `nestjs-production`, `nestjs-testing`
- **Entregables:**
  - `ecosystem.config.js` (`instances: 1`, `exec_mode: 'fork'`, `autorestart: true`, `max_memory_restart: '300M'`, `TZ: 'America/Asuncion'`)
  - Validación final (`npm run lint; npm run build; npm test; npm run test:e2e`)
- **Checklist de Deploy en Linode:**
  1. Subir repo / artefacto y completar `.env` de producción.
  2. Ejecutar migración y seed en PostgreSQL 14.19.
  3. Levantar con `pm2 start ecosystem.config.js` y `pm2 save`.
  4. Verificar en Telegram: `/start` (2 fijados), `/meta`, `/hoy`, `/ayer`, toggle de hábito, nota libre, nota por `ForceReply` y `/resumen`.
  5. Confirmar en logs (`pm2 logs metas-2027-bot`) que no hay `409 Conflict` ni errores de timezone.

---

## Criterio de Éxito Post-Lanzamiento (MVP)

- Usar el bot **7 días seguidos** antes de evaluar features v2.0.
- Responder el check-in diario en **menos de 10 segundos**.
- Sostener **85%+ de ejecución semanal** durante 3 semanas consecutivas.
