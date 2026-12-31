# Session Handoff — Metas 2027 Bot

**Last Updated:** 2026-12-31  
**Active Feature:** `null` — **MVP v1.0.0 completo (`F01`–`F08` + `R01` done)**

## Current Objective

El código del MVP v1.0.0 está implementado y verificado en verde. El próximo paso es el **despliegue y prueba real en el Linode VPS**:

1. Copiar `.env.example` → `.env` con `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` y credenciales reales de PostgreSQL 14.19.
2. Compilar y ejecutar migración inicial + seed idempotente:
   ```bash
   npm ci && npm run build
   node --env-file=.env ./node_modules/typeorm/cli.js migration:run -d dist/config/typeorm.config.js
   node --env-file=.env dist/modules/journaling/infrastructure/persistence/seeds/seed-habits.js
   ```
3. Levantar en instancia única (fork):
   ```bash
   pm2 start ecosystem.config.js && pm2 save
   pm2 logs metas-2027-bot
   ```
4. Verificar `GET /health` y probar en Telegram: `/start`, `/meta`, `/hoy`, `/ayer`, toggle de hábito, nota libre, nota por `ForceReply` y `/resumen`.
5. Confirmar en logs que no hay `409 Conflict` ni errores de timezone.

## Files

- `ecosystem.config.js`
- `src/app.module.ts`
- `src/main.ts`
- `src/modules/health/`
- `src/modules/journaling/`
- `src/modules/telegram/`
- `src/modules/scheduler/`
- `test/app.e2e-spec.ts`

## Blockers

- Ninguno de código. Solo faltan credenciales reales en `.env` (PostgreSQL 14.19 y Telegram BotFather) para deploy y QA manual.

## Verification Commands

```bash
# Git Bash / Linux / Linode VPS
./init.sh --with-e2e

# Windows PowerShell
npm run lint; npm run typecheck; npm run build; npm test; npm run test:e2e
```
