# Session Handoff — Metas 2027 Bot

**Last Updated:** 2026-12-31  
**Active Feature:** `F02` (`feature_list.json`)

## Current Objective

Implementar **`F02` — Entidades TypeORM, migración inicial y seed idempotente**:

1. Crear las 4 entidades en `src/database/entities/`:
   - `bot-state.entity.ts` (`bot_state`)
   - `habit.entity.ts` (`habits`)
   - `daily-log.entity.ts` (`daily_logs`, `UNIQUE (log_date, habit_id)` y FK a `habits`)
   - `daily-note.entity.ts` (`daily_notes`)
2. Crear la migración inicial `src/database/migrations/1700000000000-InitSchema.ts` para PostgreSQL 14.19.
3. Crear el seed idempotente `src/database/seeds/seed-habits.ts` (`trabajo`, `entreno`, `ingles` con `weekly_target = 5`).

## Files

- `docs/PRDs/prd---metas-2027-bot-telegram.md`
- `docs/PRDs/plan-tecnico.md`
- `docs/pipeline-desarrollo.md`
- `feature_list.json`
- `progress.md`
- `src/config/env.validation.ts`
- `src/config/typeorm.config.ts`
- `src/app.module.ts`

## Blockers

- Ninguno para escribir entidades, migración y seed en local. Para ejecutar la migración y el seed contra PostgreSQL 14.19 real se necesitan las credenciales en `.env` (copiar desde `.env.example`).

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
