# Session Handoff — Metas 2027 Bot

**Last Updated:** 2026-12-31  
**Active Feature:** `F04` (`feature_list.json`)

## Current Objective

Implementar **`F04` — Servicios de dominio (State, Habits, Notes, Dashboard) y tests**:

1. Crear `src/journaling/journaling.module.ts`.
2. Crear `state.service.ts` (`pinned_goals_msg_id`, `pinned_week_msg_id`, `current_week`, `goals_text`).
3. Crear `habits.service.ts` (listar hábitos activos y toggle idempotente en `daily_logs` por `(log_date, habit_id)`).
4. Crear `notes.service.ts` (upsert con append `\n` en `daily_notes`, últimas N notas y notas por rango).
5. Crear `dashboard.service.ts` (grilla L–D `🟩`/`⬜`, tope por `weekly_target` en `%` manteniendo conteo real ej. `6/5`, render HTML `<pre>` alineado).
6. Crear `dashboard.service.spec.ts` y `notes.service.spec.ts` con Vitest (`vi.fn()`).

## Files

- `docs/PRDs/prd---metas-2027-bot-telegram.md`
- `docs/PRDs/plan-tecnico.md`
- `docs/pipeline-desarrollo.md`
- `feature_list.json`
- `progress.md`
- `src/database/entities/`
- `src/common/date.utils.ts`

## Blockers

- Ninguno para implementar y testear `F04` con Vitest. (Pendiente `.env` con PostgreSQL 14.19 para correr migración y seed de `F02`.)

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
