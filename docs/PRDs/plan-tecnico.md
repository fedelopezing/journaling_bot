# Plan Técnico: Metas 2027 Bot (NestJS + TypeORM + Telegram)

**Basado en:** `prd---metas-2027-bot-telegram.md` (v1.1)  
**Stack:** NestJS + TypeScript · TypeORM · PostgreSQL 14.19 · Telegram Bot API (Long Polling) · `@nestjs/schedule` · PM2 (Linode VPS)

---

## 1. Decisiones Técnicas Clave

| Área | Decisión | Motivo |
| :--- | :--- | :--- |
| **Framework** | NestJS + TypeScript | Estructura modular, DI nativa, `@nestjs/schedule` integrado y familiaridad del equipo. |
| **Cliente Telegram** | `grammy` encapsulado en `TelegramModule` | Tipado estricto en TypeScript, Long Polling estable con manejo de reconexiones y sin acoplamiento de versiones con NestJS (evita conflictos de peer dependencies). |
| **Transporte** | Long Polling | Bot personal de 1 usuario; evita configurar dominio, TLS y proxy inverso en el Linode VPS. |
| **Persistencia** | PostgreSQL 14.19 + TypeORM | Entidades tipadas, migraciones versionadas (`typeorm migration:run`) y seed idempotente para los 3 hábitos del Ciclo 1. |
| **Fechas y Zona Horaria** | `America/Asuncion` (`luxon` o `date-fns-tz`) | Evita desfasajes UTC vs hora local (especialmente entre 21:00 y 00:00 hs). Todas las `log_date` se calculan siempre en `America/Asuncion`. |
| **Proceso en Producción** | PM2 (`ecosystem.config.js`, `instances: 1`) | Long Polling **debe** correr en una sola instancia (`fork`, no `cluster`) para evitar errores `409 Conflict` de Telegram. |

---

## 2. Estructura de Carpetas Propuesta

```text
src/
├── main.ts                          # Bootstrap NestJS (ApplicationContext o HTTP mínimo con /health)
├── app.module.ts                    # ConfigModule, TypeOrmModule, ScheduleModule, módulos de dominio
├── config/
│   ├── env.validation.ts            # Validación de .env (TELEGRAM_BOT_TOKEN, TELEGRAM_CHAT_ID, DATABASE_URL, TZ)
│   └── typeorm.config.ts            # DataSource para app y CLI de migraciones
├── database/
│   ├── entities/
│   │   ├── bot-state.entity.ts      # Tabla bot_state
│   │   ├── habit.entity.ts          # Tabla habits
│   │   ├── daily-log.entity.ts      # Tabla daily_logs
│   │   └── daily-note.entity.ts     # Tabla daily_notes
│   ├── migrations/
│   │   └── 1700000000000-InitSchema.ts
│   └── seeds/
│       └── seed-habits.ts           # Inserta trabajo, entreno, ingles (weekly_target = 5) de forma idempotente
├── common/
│   └── date.utils.ts                # Helpers en America/Asuncion: todayStr(), yesterdayStr(), weekBounds(date), dayIndexMon0(date)
├── journaling/
│   ├── journaling.module.ts
│   ├── habits.service.ts            # Consultas de hábitos activos y toggle en daily_logs
│   ├── notes.service.ts             # Upsert con append (\n) en daily_notes y consulta de últimas notas
│   ├── state.service.ts             # Lectura/escritura de bot_state (pinned_goals_msg_id, pinned_week_msg_id, current_week)
│   ├── dashboard.service.ts         # Cálculo de grilla L–D, conteos, % semanal (con tope en weekly_target) y render del texto
│   └── dashboard.service.spec.ts    # Tests unitarios de cálculo de %, tope por meta y render de grilla
├── telegram/
│   ├── telegram.module.ts
│   ├── telegram.service.ts          # Ciclo de vida de grammy (start/stop), middleware de chat_id y registro de handlers
│   ├── telegram.keyboards.ts        # Construcción de InlineKeyboard (toggle:YYYY-MM-DD:slug y note:YYYY-MM-DD)
│   └── handlers/
│       ├── commands.handler.ts      # /start, /meta, /hoy, /ayer, /resumen
│       ├── callbacks.handler.ts     # toggle:YYYY-MM-DD:slug y note:YYYY-MM-DD
│       └── messages.handler.ts      # ForceReply (con fecha embebida) y texto libre (fecha actual)
└── scheduler/
    ├── scheduler.module.ts
    └── journaling.cron.ts           # Cron diario 21:30 y cierre semanal lunes 08:00 (America/Asuncion)
```

---

## 3. Modelo de Datos (TypeORM)

Las 4 entidades mapean 1:1 con el SQL del PRD:

1. **`BotState`** (`bot_state`)
   - `key: string` (`@PrimaryColumn('text')`) — claves: `pinned_goals_msg_id`, `pinned_week_msg_id`, `current_week`, `goals_text` (opcional para respaldo si se recrea el fijado).
   - `value: string` (`@Column('text')`)
   - `updatedAt: Date` (`@UpdateDateColumn({ name: 'updated_at' })`)
2. **`Habit`** (`habits`)
   - `id: number` (`@PrimaryGeneratedColumn()`)
   - `slug: string` (`@Column({ type: 'text', unique: true })`)
   - `label: string` (`@Column('text')`)
   - `weeklyTarget: number` (`@Column({ name: 'weekly_target', type: 'int' })`)
   - `active: boolean` (`@Column({ type: 'boolean', default: true })`)
   - `sortOrder: number` (opcional o usar `ORDER BY id ASC` para mantener orden fijo `Trabajo`, `Entreno`, `Inglés`).
3. **`DailyLog`** (`daily_logs`)
   - `id: number` (`@PrimaryGeneratedColumn()`)
   - `logDate: string` (`@Column({ name: 'log_date', type: 'date' })`) — formato `YYYY-MM-DD`.
   - `habitId: number` (`@Column({ name: 'habit_id', type: 'int' })`) + `@ManyToOne(() => Habit)`.
   - `completed: boolean` (`@Column({ type: 'boolean', default: true })`)
   - `@Unique(['logDate', 'habitId'])`
4. **`DailyNote`** (`daily_notes`)
   - `logDate: string` (`@PrimaryColumn({ name: 'log_date', type: 'date' })`)
   - `note: string` (`@Column('text')`)
   - `createdAt: Date` (`@CreateDateColumn({ name: 'created_at' })`)

---

## 4. Diseño de Interacciones y Edge Cases

### 4.1 Seguridad (`chat_id` middleware)
- Primer middleware registrado en `grammy`:
  - Verifica `String(ctx.chat?.id) === process.env.TELEGRAM_CHAT_ID`.
  - Si no coincide, retorna inmediatamente sin llamar a `next()` (no responde ni revela que el bot existe).

### 4.2 Callback Data y Corrección Post-Medianoche
- Formato de `callback_data` (límite de Telegram: 64 bytes):
  - Toggle hábito: `t:2027-01-05:trabajo` (~20 bytes).
  - Pedir nota: `n:2027-01-05` (~12 bytes).
- Al recibir `t:<date>:<slug>`:
  1. Invierte `completed` (si no existe fila en `daily_logs`, inserta `completed = true`; si existe, invierte el booleano).
  2. Responde inmediatamente con `answerCallbackQuery({ text: completed ? 'Guardado ✓' : 'Desmarcado' })`.
  3. Reconstruye y edita el teclado inline del mensaje donde se tocó el botón (ej. `[✅ Trabajo]` ↔ `[⬜ Trabajo]`).
  4. Comprueba si `<date>` pertenece a la semana actual (`lunes..domingo` en `America/Asuncion`). Si pertenece, recalcula y edita el **Mensaje Fijado 2** (ignorando el error benigno `message is not modified` de Telegram).

### 4.3 Notas Diarias (ForceReply + Texto Libre + Append)
- **Via botón `[📝 Anotar 1 línea]` (`n:<date>`):**
  - El bot responde con un mensaje `ForceReply` cuyo texto incluye la fecha, ej.: `📝 Nota del 2027-01-05 — respondé a este mensaje:` (y guarda opcionalmente en memoria/DB el `message_id` → `date` o parsea la fecha del `reply_to_message.text`).
  - Al responder, guarda en `daily_notes` para `<date>`.
- **Via mensaje de texto libre (sin comando `/` y sin ser reply a un prompt de fecha):**
  - Toma `todayStr()` en `America/Asuncion` y guarda en `daily_notes`.
- **Regla de append:**
  - Si no existe registro para `log_date`, inserta `note`.
  - Si ya existe registro para `log_date`, actualiza `note = existing.note + '\n' + newText`.
  - Confirma con una respuesta breve o reacción (`✍️ Guardado en 2027-01-05`) para no llenar el chat.

### 4.4 Formato del Dashboard Semanal (Mensaje Fijado 2)
- Renderizado con bloque monoespaciado (`<pre>...</pre>` en `parse_mode: 'HTML'`) para que las columnas `L M X J V S D` queden perfectamente alineadas en móvil y desktop:
  ```text
  📊 DASHBOARD — Semana 1/12 (05/01 - 11/01)

             L  M  X  J  V  S  D
  Trabajo   🟩 🟩 🟩 ⬜ ⬜ ⬜ ⬜  (3/5)
  Entreno   🟩 ⬜ 🟩 🟩 ⬜ ⬜ ⬜  (3/5)
  Inglés    🟩 🟩 ⬜ 🟩 ⬜ ⬜ ⬜  (3/5)

  🎯 Ejecución: 60% (9/15) — Meta: 85%+
  ```
- **Regla de cálculo del `%`:**
  - Para cada hábito activo: `effective = Math.min(completedCountInWeek, habit.weeklyTarget)`.
  - `totalEffective = sum(effective)`, `totalTarget = sum(habit.weeklyTarget)`.
  - `percentage = totalTarget > 0 ? Math.round((totalEffective / totalTarget) * 100) : 0`.
  - El conteo individual sigue mostrando el real (ej. `(6/5)`) aunque el `%` tenga tope en la meta para no inflar otros hábitos incompletos.

### 4.5 Cierre Semanal (Lunes 08:00 `America/Asuncion`)
1. Calcula el rango de la semana recién terminada (lunes a domingo anteriores).
2. Genera el mensaje de cierre con:
   - Encabezado: `🏁 Cierre Semana X/12 (dd/mm - dd/mm)`
   - Grilla final + `%` final (con indicador visual si superó `85%+`).
   - Lista de notas diarias de esa semana (o *"Sin notas esta semana"*).
3. Envía el cierre como mensaje normal en el chat (queda en el historial).
4. Incrementa `current_week` en `bot_state` (si estaba en `12`, agrega aviso de fin de ciclo de 12 semanas y pasa a `1` o espera confirmación).
5. Edita el **Mensaje Fijado 2** con la grilla limpia de la nueva semana.

### 4.6 Manejo de `/start` Idempotente
- Si `pinned_goals_msg_id` y `pinned_week_msg_id` ya existen en `bot_state`, `/start` no duplica mensajes fijados: solo actualiza el dashboard y confirma que el bot está activo (o permite recrearlos si el usuario borró manualmente un mensaje fijado y Telegram devuelve `message to edit not found`).

---

## 5. Variables de Entorno (`.env.example`)

```env
NODE_ENV=production
TZ=America/Asuncion

# Telegram
TELEGRAM_BOT_TOKEN=123456:ABC-DEF...
TELEGRAM_CHAT_ID=123456789

# PostgreSQL 14.19
DATABASE_HOST=127.0.0.1
DATABASE_PORT=5432
DATABASE_NAME=metas_2027
DATABASE_USER=postgres
DATABASE_PASSWORD=changeme
```

---

## 6. Configuración de PM2 (`ecosystem.config.js`)

- `name: 'metas-2027-bot'`
- `script: 'dist/main.js'`
- `instances: 1` y `exec_mode: 'fork'` (crítico para Long Polling)
- `autorestart: true`, `max_memory_restart: '300M'`
- `env: { NODE_ENV: 'production', TZ: 'America/Asuncion' }`

---

## 7. Orden de Implementación Sugerido (Checklist)

1. **Fase 1 — Bootstrap y DB**
   - Inicializar proyecto NestJS + TypeScript, instalar `grammy`, `@nestjs/typeorm`, `typeorm`, `pg`, `@nestjs/config`, `@nestjs/schedule`, `luxon`.
   - Configurar `typeorm.config.ts`, las 4 entidades, la migración inicial y el seed idempotente de los 3 hábitos (`Trabajo`, `Entreno`, `Inglés`, meta 5).
2. **Fase 2 — Dominio y Tests Unitarios**
   - Implementar `date.utils.ts` (`America/Asuncion`), `habits.service.ts`, `notes.service.ts`, `state.service.ts` y `dashboard.service.ts`.
   - Escribir tests unitarios con Jest para: cálculo de `%` con tope por meta, límites de semana lunes–domingo, comportamiento post-medianoche y append de notas.
3. **Fase 3 — Integración Telegram**
   - Implementar `TelegramService` con Long Polling y middleware de `TELEGRAM_CHAT_ID`.
   - Conectar comandos (`/start`, `/meta`, `/hoy`, `/ayer`, `/resumen`), callbacks (`t:...`, `n:...`) y captura de notas (ForceReply + texto libre).
4. **Fase 4 — Crons y Despliegue en Linode**
   - Implementar `journaling.cron.ts` (`30 21 * * *` y `0 8 * * 1` en `America/Asuncion`).
   - Agregar `ecosystem.config.js`, correr migración + seed en PostgreSQL 14.19, levantar con `pm2 start ecosystem.config.js` y `pm2 save`.
   - Validar flujo completo en Telegram (`/start`, `/meta`, `/hoy`, `/ayer`, nota libre y cierre semanal manual de prueba).
