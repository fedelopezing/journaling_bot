# Session Handoff — Metas 2027 Bot

**Last Updated:** 2026-12-31  
**Active Feature:** `F06` (`feature_list.json`)

## Current Objective

Implementar **`F06` — Handlers delgados de comandos, callbacks y notas (ForceReply + texto libre)**:

1. Crear `src/modules/telegram/infrastructure/handlers/commands.handler.ts` (`/start` idempotente con 2 fijados, `/meta [texto]`, `/hoy`, `/ayer`, `/resumen`).
2. Crear `src/modules/telegram/infrastructure/handlers/callbacks.handler.ts` (`t:<date>:<slug>` y `n:<date>` con `ForceReply`).
3. Crear `src/modules/telegram/infrastructure/handlers/messages.handler.ts` (reply a `ForceReply` con fecha embebida + texto libre a hoy con append `\n`).
4. Crear `src/modules/telegram/infrastructure/handlers/callbacks.handler.spec.ts` con Vitest.
5. Registrar los handlers en `src/modules/telegram/telegram.module.ts`.

## Files

- `AGENTS.md`
- `feature_list.json`
- `progress.md`
- `src/modules/telegram/` (`telegram.module.ts`, `domain/errors/`, `infrastructure/telegram-bot.service.ts`, `infrastructure/middlewares/`, `infrastructure/keyboards/`, `infrastructure/formatters/`)
- `src/modules/journaling/` (`application/use-cases/`)

## Blockers

- Ninguno para implementar y testear `F06`. (Pendiente `.env` con `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` y PostgreSQL 14.19 para probar contra servicios reales.)

## Recommended Next Step

Iniciar la próxima sesión ejecutando:
> *"Leé `feature_list.json`, `progress.md` y `session-handoff.md`. Aplicá las skills listadas en la feature activa e implementá únicamente esa feature. Al terminar corré el gate y actualizá el harness."*

## Verification Commands

```bash
# Git Bash / Linux / Linode VPS
./init.sh

# Windows PowerShell
npm run lint; npm run build; npm test
```
