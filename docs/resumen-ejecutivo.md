# Resumen Ejecutivo — Metas 2027 Bot

> Documentación operativa basada en el código fuente actual del proyecto (`metas-2027-bot`, MVP v1.0.0).

---

## 1. Visión General y Comportamiento del Bot

**Metas 2027 Bot** es un bot personal de Telegram para seguimiento de hábitos diarios y notas de journaling en ciclos de **12 semanas**, con una meta semanal de ejecución de **85%+**.

### Principios de comportamiento
- **Monousuario estricto:** el primer middleware de `grammY` (`createChatAuthMiddleware`) compara `String(ctx.chat?.id) === TELEGRAM_CHAT_ID` y descarta silenciosamente cualquier interacción de otro chat.
- **Zona horaria unificada:** todo cálculo de fechas (`log_date`, rango semanal lunes–domingo y crons) se ejecuta en `America/Asuncion`.
- **Long Polling en instancia única:** la app usa `bot.start()` sin webhook público, por lo que debe correr siempre con **1 sola instancia** (`instances: 1`, `exec_mode: 'fork'`) para evitar errores `409 Conflict` de Telegram.
- **Dashboard fijado en tiempo real:** mantiene dos mensajes fijados en el chat (`pinned_goals_msg_id` y `pinned_week_msg_id`). Cada vez que se marca o desmarca un hábito de la semana actual, el dashboard fijado se edita en el lugar (ignorando de forma segura errores `message is not modified`).
- **Persistencia en PostgreSQL (4 tablas):**
  - `bot_state`: estado clave-valor (`pinned_goals_msg_id`, `pinned_week_msg_id`, `current_week`, `goals_text`).
  - `habits`: hábitos activos con `slug`, `label`, `weekly_target` (> 0) y `active`. Seed inicial idempotente: `trabajo`, `entreno`, `ingles` (objetivo 5 días/semana cada uno).
  - `daily_logs`: registro único por `(log_date, habit_id)` con `completed`.
  - `daily_notes`: nota diaria por `log_date` (si se envían varias notas el mismo día, se concatenan).
- **Validación de entorno al inicio:** `src/config/env.validation.ts` valida variables críticas (`NODE_ENV`, `TZ`, `PORT`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`, `DATABASE_*`) antes de levantar la app.
- **Arquitectura:** Hexagonal pragmática por módulo (`journaling`, `telegram`, `scheduler`, `health`), manteniendo adaptadores delgados sin lógica de negocio ni consultas SQL en handlers, controllers o crons.

---

## 2. Rutas HTTP

La API HTTP es mínima y corre en `PORT` (por defecto `3000`):

| Método | Ruta | Controlador | Respuesta | Uso |
| --- | --- | --- | --- | --- |
| `GET` | `/` | `AppController` | Texto plano (`Hello World!`) | Ruta base generada por NestJS |
| `GET` | `/health` | `HealthController` | `{ status: "ok", timezone: "America/Asuncion", timestamp: "<ISO>" }` | Liveness / monitoreo |

---

## 3. Interfaz de Telegram

### Comandos
| Comando | Comportamiento |
| --- | --- |
| `/start` | Crea o actualiza los 2 mensajes fijados (objetivos del mes y dashboard semanal) y confirma que el bot está activo. |
| `/meta <texto>` | Guarda los objetivos del mes (admite varias líneas) en `bot_state.goals_text` y actualiza el mensaje fijado de objetivos. |
| `/hoy` | Envía el teclado inline de check-in para la fecha actual en `America/Asuncion`. |
| `/ayer` | Envía el teclado inline de check-in para el día anterior. |
| `/resumen` | Muestra el dashboard de la semana actual junto con las **últimas 5 notas** registradas. |

### Botones Inline (`callback_data` ≤ 64 bytes)
| Formato | Acción |
| --- | --- |
| `t:YYYY-MM-DD:<slug>` | Alterna (toggle) el hábito para esa fecha, responde al callback (`Guardado ✓` o `Desmarcado`), actualiza los botones del mensaje y, si la fecha pertenece a la semana actual, actualiza el dashboard fijado. |
| `n:YYYY-MM-DD` | Responde con un prompt `force_reply` (`📝 Nota del YYYY-MM-DD — respondé a este mensaje:`) para registrar una nota en esa fecha específica. |

### Mensajes de texto libre
- Todo texto que no empiece con `/` se guarda como nota diaria.
- Si el mensaje es una respuesta (`reply_to_message`) a un prompt `Nota del YYYY-MM-DD`, la nota se asocia a esa fecha.
- En cualquier otro caso, la nota se asocia a **hoy** (`America/Asuncion`).
- Notas vacías se ignoran (`EmptyNoteError`).

---

## 4. Tareas Programadas (Cron)

Definidas en `src/modules/scheduler/infrastructure/journaling.cron.ts` con `@nestjs/schedule`, ambas en `America/Asuncion`:

| Horario | Expresión Cron | Método | Qué hace |
| --- | --- | --- | --- |
| Diario **21:30** | `30 21 * * *` | `sendDailyCheckin()` | Envía el mensaje de check-in del día con los hábitos activos, su estado actual y el botón `📝 Anotar 1 línea`. |
| Lunes **08:00** | `0 8 * * 1` | `closeWeeklyCycle()` | Envía el resumen de cierre de la semana anterior (`🏁 Cierre`), agrega insignia si alcanzó `85%+`, incluye las notas de la semana, avanza `current_week` (del 1 al 12, reiniciando a 1 al completar el ciclo) y actualiza el dashboard fijado para la nueva semana. |

---

## 5. Pruebas y Calidad de Código

El proyecto usa **Vitest** (unitarias y e2e), **oxlint** (`--type-aware`), **TypeScript** (`tsc --noEmit`) y **Prettier**.

### Pruebas unitarias (`src/**/*.spec.ts` — 12 archivos)
- `src/app.controller.spec.ts` — controlador base.
- `src/config/env.validation.spec.ts` — validación de variables de entorno.
- `src/shared/time/asuncion-clock.spec.ts` — utilidades de fecha/semana en `America/Asuncion`.
- `src/modules/journaling/domain/services/weekly-dashboard.calculator.spec.ts` — cálculo de progreso y porcentaje semanal.
- `src/modules/journaling/application/use-cases/append-daily-note.use-case.spec.ts` — concatenación y validación de notas.
- `src/modules/journaling/application/use-cases/get-weekly-dashboard.use-case.spec.ts` — armado del dashboard semanal.
- `src/modules/journaling/application/use-cases/toggle-habit.use-case.spec.ts` — alternado de cumplimiento de hábitos.
- `src/modules/journaling/infrastructure/persistence/repositories/typeorm-daily-note.repository.spec.ts` — repositorio de notas.
- `src/modules/telegram/infrastructure/middlewares/chat-auth.middleware.spec.ts` — bloqueo de chats no autorizados.
- `src/modules/telegram/infrastructure/keyboards/checkin.keyboard.spec.ts` — generación y parseo de `callback_data` (≤ 64 bytes).
- `src/modules/telegram/infrastructure/handlers/callbacks.handler.spec.ts` — flujo de callbacks de hábitos y notas.
- `src/modules/scheduler/infrastructure/journaling.cron.spec.ts` — ejecución de crons diario y semanal.

### Pruebas e2e (`test/app.e2e-spec.ts` — 1 archivo)
- Verifica `GET /health` devolviendo `200`, `status: 'ok'`, `timezone: 'America/Asuncion'` y `timestamp`.

### Comandos de verificación
```bash
npm run format:check   # Formato Prettier
npm run lint           # oxlint con chequeo de tipos
npm run typecheck      # tsc --noEmit
npm run build          # Compilación NestJS a dist/
npm test               # Pruebas unitarias (Vitest)
npm run test:cov       # Unitarias + cobertura
npm run test:e2e       # Pruebas e2e
```

En Linux / Git Bash también existe `./init.sh` (o `./init.sh --with-e2e`). El workflow de CI está definido en `.github/workflows/code-quality.yml` y corre en `push` / `pull_request` sobre `main` y `develop`.

---

## 6. Cómo Utilizarlo (Puesta en Marcha)

### 1. Instalar dependencias y configurar entorno
```bash
npm ci
cp .env.example .env
```
Variables requeridas en `.env`:
- `NODE_ENV`: `development`, `production` o `test`
- `TZ`: `America/Asuncion`
- `PORT`: `3000` (opcional, default `3000`)
- `TELEGRAM_BOT_TOKEN`: token de `@BotFather`
- `TELEGRAM_CHAT_ID`: ID numérico único permitido
- `DATABASE_HOST`, `DATABASE_PORT`, `DATABASE_NAME`, `DATABASE_USER`, `DATABASE_PASSWORD`
- Opcional: `OBSERVE_APP_KEY` y `OBSERVE_APP_SECRET` (mediante `npx @nestjs/observe link`)

### 2. Compilar, migrar y cargar hábitos iniciales
```bash
npm run build
node --env-file=.env ./node_modules/typeorm/cli.js migration:run -d dist/config/typeorm.config.js
node --env-file=.env dist/modules/journaling/infrastructure/persistence/seeds/seed-habits.js
```

> Nota: `src/config/typeorm.config.ts` debe exportar **un solo `DataSource`** para que el CLI de TypeORM funcione correctamente, y el CLI no carga `.env` por sí solo (por eso `--env-file=.env`).

### 3. Ejecutar en desarrollo
```bash
npm run start:dev
```

### 4. Ejecutar en producción (PM2)
El archivo `ecosystem.config.js` ya fija `instances: 1`, `exec_mode: 'fork'`, `max_memory_restart: '300M'` y `TZ: 'America/Asuncion'`:
```bash
npm run build
pm2 start ecosystem.config.js
```

### 5. Flujo de uso diario en Telegram
1. Enviá `/start` una vez para crear y fijar los mensajes de objetivos y dashboard.
2. Cargá tus objetivos del mes con `/meta <tus objetivos>`.
3. Cada día a las **21:30** (o cuando quieras con `/hoy` / `/ayer`), marcá hábitos desde los botones inline.
4. Escribí cualquier mensaje de texto para guardar una nota del día, o usá **📝 Anotar 1 línea** para responder a una fecha específica.
5. Revisá tu avance con `/resumen` o en el mensaje fijado. Los lunes a las **08:00** recibirás el cierre automático y comenzará la siguiente semana del ciclo.
