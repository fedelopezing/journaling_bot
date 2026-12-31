# Session Handoff — Metas 2027 Bot

**Last Updated:** 2026-12-31  
**Active Feature:** `F07` (`feature_list.json`)

## Current Objective

Implementar **`F07` — Scheduler diario 21:30 y cierre semanal lunes 08:00 (`America/Asuncion`)**:

1. Crear `src/modules/scheduler/scheduler.module.ts`.
2. Crear `src/modules/scheduler/infrastructure/journaling.cron.ts`:
   - `@Cron('30 21 * * *', { timeZone: 'America/Asuncion' })` → envía check-in del día actual.
   - `@Cron('0 8 * * 1', { timeZone: 'America/Asuncion' })` → publica cierre de la semana anterior (`%` final + grilla + notas), incrementa `current_week` (avisando fin de ciclo en semana 12) y limpia Mensaje Fijado 2.
3. Crear `src/modules/scheduler/infrastructure/journaling.cron.spec.ts` con Vitest.

## Files

- `AGENTS.md`
- `feature_list.json`
- `progress.md`
- `src/modules/telegram/` (`telegram.module.ts`, `infrastructure/handlers/`, `infrastructure/telegram-bot.service.ts`)
- `src/modules/journaling/` (`application/use-cases/`)

## Blockers

- Ninguno para implementar y testear `F07`. (Pendiente `.env` con `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` y PostgreSQL 14.19 para probar contra servicios reales.)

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
