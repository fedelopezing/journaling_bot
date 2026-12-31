# PRD: Metas 2027 Bot (Telegram)

**Versión:** 1.1 (MVP — Definido)\
**Fecha:** 31 de diciembre de 2026\
**Estado:** Especificación cerrada — Listo para implementación\
**Objetivo principal:** Replicar la vista de "doble página" de una libreta física (objetivos del mes + grilla de hábitos) dentro de Telegram, con fricción casi nula para hacer check-ins diarios y medir el **% de ejecución semanal** bajo la metodología de *El año de 12 semanas*.

---

## 1. Problema y Propuesta de Valor

* **Problema:** Los trackers detallados (como Hevy) y las libretas físicas generan fricción al exigir registro constante durante el día o llevar papel encima, lo que provoca abandono.
* **Solución:** Un bot personal en Telegram con un **único chat fijado**, dos mensajes fijados actualizables en tiempo real y un check-in nocturno de 3 botones que toma menos de 5 segundos al día.

---

## 2. Alcance del MVP (Fuera vs. Dentro)

### Dentro del MVP (v1.0)

* **2 mensajes fijados separados**:
  * **Mensaje Fijado 1:** **Objetivos del Mes** (editable por comando `/meta`, soporta multilínea).
  * **Mensaje Fijado 2:** **Dashboard Semanal** con contador de ciclo (`Semana X/12`), **grilla de 7 días estilo libreta** (`L M X J V S D` con `🟩`/`⬜`), progreso por hábito (`3/5`) y `%` de ejecución semanal.
* Notificación programada diaria (**21:30 hs**, zona horaria `America/Asuncion`) con botones inline atados a la fecha del check-in: `Trabajo`, `Entreno`, `Inglés` y `Anotar 1 línea del día`.
* Comando `/ayer` para corregir o completar hábitos y nota del día anterior.
* Actualización automática del Mensaje Fijado 2 al tocar cada botón (evitando spam de mensajes).
* Cierre semanal automático los **lunes a las 08:00 hs** (resumen de la semana anterior, `%` final, notas de la semana, incremento automático de `Semana X/12` y reinicio de la grilla).
* Registro opcional de 1 línea diaria ("algo digno de ser contado"): funciona tanto al tocar `[📝 Anotar 1 línea]` (`ForceReply` atado a la fecha del check-in) como enviando **cualquier texto libre** en el chat (se guarda en el día actual; si ya existe nota ese día, se agrega en una nueva línea).
* Carga inicial de los 3 hábitos por seed en PostgreSQL (sin comandos CRUD de hábitos en el MVP).

### Fuera del MVP (v2.0+)

* Integración con IA / LLM para análisis de texto o coaching.
* Tracking granular de series/pesos de gimnasio o calorías.
* Soporte multi-usuario.
* Exportación a Notion o Google Sheets (se puede evaluar luego de 3 semanas de uso continuo).

---

## 3. Arquitectura Técnica Definida

Para mantenerlo mantenible, tipado y alineado con tu infraestructura actual:

* **Canal:** Telegram Bot API (creado vía `@BotFather`) usando **Long Polling** (sin necesidad de dominio público, HTTPS ni configuración de Nginx/Caddy; comportamiento idéntico en local y producción).
* **Backend:** **NestJS + TypeScript** corriendo bajo **PM2** en tu **Linode VPS**.
* **Base de datos y ORM:** **PostgreSQL 14.19** existente + **TypeORM** (entidades, migraciones y seed inicial).
* **Scheduler:** `@nestjs/schedule` configurado explícitamente en zona horaria `America/Asuncion` (`21:30` diario y `08:00` lunes).
* **Seguridad básica:** Middleware que valide `chat_id === TELEGRAM_CHAT_ID` para que nadie más pueda interactuar con el bot (otros chats se ignoran silenciosamente).

---

## 4. Modelo de Datos (PostgreSQL)

Solo 4 tablas mínimas:

```sql
-- 1. Configuración y estado de los mensajes fijados
CREATE TABLE bot_state (
    key TEXT PRIMARY KEY, -- 'pinned_goals_msg_id', 'pinned_week_msg_id', 'current_week'
    value TEXT NOT NULL,
    updated_at TIMESTAMP DEFAULT NOW()
);

-- 2. Definición de hábitos activos del ciclo (3 principales en Ciclo 1)
CREATE TABLE habits (
    id SERIAL PRIMARY KEY,
    slug TEXT UNIQUE NOT NULL,        -- 'trabajo', 'entreno', 'ingles'
    label TEXT NOT NULL,              -- 'Trabajo', 'Entreno', 'Inglés'
    weekly_target INT NOT NULL,       -- ej: 5
    active BOOLEAN DEFAULT TRUE
);

-- 3. Registro diario binario
CREATE TABLE daily_logs (
    id SERIAL PRIMARY KEY,
    log_date DATE NOT NULL,
    habit_id INT REFERENCES habits(id),
    completed BOOLEAN DEFAULT TRUE,
    UNIQUE (log_date, habit_id)
);

-- 4. Nota diaria (1 línea)
CREATE TABLE daily_notes (
    log_date DATE PRIMARY KEY,
    note TEXT NOT NULL,
    created_at TIMESTAMP DEFAULT NOW()
);
```

---

## 5. Flujos de Usuario y Comandos

| Comando / Acción | Qué hace el bot |
| :--- | :--- |
| `/start` | Valida tu `chat_id`, crea los 2 mensajes iniciales (Objetivos del Mes y Dashboard Semanal) y los fija por separado con `pinChatMessage`. |
| `/meta [texto]` | Actualiza el texto del **Mensaje Fijado 1** (Objetivos del Mes) usando `editMessageText` (soporta múltiples líneas). |
| `/hoy` | Envía manualmente el menú de check-in del día actual con botones inline (útil si te adelantaste a las 21:30). |
| `/ayer` | Envía el menú de check-in correspondiente a **ayer** con su estado actual para corregir o completar registros olvidados. |
| **Tap en `[✅ Trabajo]`** | Cada botón lleva embebida la fecha del check-in (`YYYY-MM-DD`), por lo que responder después de medianoche cuenta para ese día. Hace toggle en `daily_logs`, responde con `answerCallbackQuery` ("Guardado ✓"), actualiza el estado visual del botón y, si la fecha pertenece a la semana actual, edita el **Mensaje Fijado 2** recalculando la grilla `L–D` y el `%` semanal. |
| **Tap en `[📝 Anotar 1 línea]`** | Envía un prompt corto con `ForceReply` asociado a la fecha de ese check-in; tu respuesta se guarda en `daily_notes` (si ya había nota ese día, agrega una nueva línea). |
| **Mensaje de texto libre** | Cualquier texto que envíes al chat sin comando se guarda automáticamente como nota del día actual en `daily_notes` (anexando en una nueva línea si ya existía nota) y confirma con una reacción o acuse mínimo. |
| `/resumen` | Devuelve el estado actual de la semana y las últimas 5 notas diarias. |
| **Cron: Diario 21:30** | Envía el mensaje de check-in del día actual con los 3 botones + botón de nota. |
| **Cron: Lunes 08:00** | Publica el cierre de la semana anterior (`%` final + desglose + notas de la semana), incrementa `current_week` en `bot_state` (`Semana X/12`) y edita el **Mensaje Fijado 2** para la nueva semana en blanco. |

### Formato visual del Mensaje Fijado 2 (Dashboard Semanal)

```text
📊 DASHBOARD — Semana 1/12 (05/01 - 11/01)

           L  M  X  J  V  S  D
Trabajo   🟩 🟩 🟩 ⬜ ⬜ ⬜ ⬜  (3/5)
Entreno   🟩 ⬜ 🟩 🟩 ⬜ ⬜ ⬜  (3/5)
Inglés    🟩 🟩 ⬜ 🟩 ⬜ ⬜ ⬜  (3/5)

🎯 Ejecución: 60% (9/15) — Meta: 85%+
```

---

## 6. Lógica de Cálculo del Dashboard

Para evitar el "todo o nada", el porcentaje se calcula sobre las **metas semanales** (no sobre 7 días fijos):

$$
\text{Ejecución semanal (\%)} = \left( \frac{\sum \text{completed de la semana (tope en meta)}}{\sum \text{weekly\_target}} \right) \times 100
$$

* **Ejemplo Ciclo 1 (15 puntos semanales):**
  * Trabajo: 5 días (`weekly_target = 5`)
  * Entreno: 5 días (`weekly_target = 5`)
  * Inglés: 5 días (`weekly_target = 5`)
* **Umbral objetivo:** **85%+** (al menos 13 de 15 checks semanales).

---

## 7. Plan de Implementación (1 fin de semana)

1. **Setup (15 min):** Crear el bot en `@BotFather`, obtener `BOT_TOKEN` y tu `CHAT_ID`.
2. **DB & Mensajes (45 min):** Correr el SQL en PostgreSQL, insertar los 3 hábitos del Ciclo 1 e implementar `/start` y `/meta`.
3. **Interactividad (1 h):** Conectar el handler de `callback_query` para hacer toggle en `daily_logs`, generar la barra de emojis (`🟩`/`⬜`) y editar el mensaje fijado.
4. **Automatización (30 min):** Configurar los dos cron jobs (`21:30` diario y `08:00` lunes) en `America/Asuncion`.
5. **Prueba real:** Usar el bot 7 días seguidos antes de agregar cualquier feature extra (como notas con voz o IA).

---

## 8. Criterio de Éxito del MVP

* Responder el check-in diario en **menos de 10 segundos** desde la notificación.
* Mantener **85%+ de uso** durante las primeras 3 semanas consecutivas.
* Recién al cumplir ese hito, evaluar sumar features de v2 (resumen mensual automático, audio a texto para la nota del día o recordatorio de hitos).