# Flawed POS

> ⚠️ **Sistema deliberadamente vulnerable.**
> Este proyecto contiene cuatro fallas reales y explotables. **Son intencionales** y forman parte de una demo en vivo: la idea es romperlo en escenario y luego arreglarlo juntos con agentes de IA.
> No son bugs por descuido — son los protagonistas del taller.

## ¿Qué es?

Una aplicación de punto de venta (POS) construida con Next.js que **parece** lista para producción: login, creación de órdenes, listado, búsqueda. Pero esconde cuatro defectos comunes en aplicaciones reales:

1. **Autorización rota (BOLA / IDOR)** — cualquier usuario puede ver las órdenes de cualquier otro.
2. **Inyección SQL** — la búsqueda concatena el input del usuario directo en la consulta.
3. **Sin paginación** — el listado de órdenes carga *todo* sin `LIMIT`.
4. **Sin tests** — nada protege la lógica de negocio (totales, descuentos, etc.).

El objetivo es que las veas, las entiendas y luego las arreglemos en vivo con agentes especializados.

---

## Stack

- **Next.js 16** (App Router, Turbopack) + React 19
- **SQLite** vía `better-sqlite3` — un solo archivo, sin Docker, sin nube
- **iron-session** para sesiones (cookies cifradas) + **bcryptjs**
- **Tailwind CSS v4**
- **pnpm**

---

## Arrancar el proyecto

```bash
pnpm install
pnpm seed     # crea pos.db con 3 usuarios y ~1500 órdenes, imprime los UUIDs
pnpm dev      # http://localhost:3000
```

Para borrar y volver a sembrar: `pnpm db:reset`.

### Usuarios de demo

| Email             | Contraseña | Órdenes |
| ----------------- | ---------- | ------: |
| `alice@demo.test` | `demo1234` |     600 |
| `bob@demo.test`   | `demo1234` |     500 |
| `carol@demo.test` | `demo1234` |     400 |

> El seed imprime el UUID de cada usuario al final. **Copia el UUID de Bob** — lo vas a necesitar para la demo de BOLA.

---

## Capturas

### Login

![Pantalla de login](docs/screenshots/login.png)

### Listado de órdenes (URL muestra `/orders/<tu-uuid>`)

Al hacer clic en **Orders** en el nav, la URL se convierte en `/orders/<tu-uuid>`. Esto deja el patrón a la vista — pista para la siguiente sección.

![Listado completo sin paginación](docs/screenshots/orders-list.png)

### Crear orden

![Crear orden con carrito y totales](docs/screenshots/new-order.png)

### Inyección SQL en búsqueda

Buscando con la carga maliciosa `' OR 1=1 --` la columna **User ID** se llena de UUIDs distintos: el resultado contiene órdenes de los tres usuarios.

![Búsqueda con inyección SQL](docs/screenshots/sqli.png)

### BOLA — Alice viendo las órdenes de Bob

Logueada como Alice (badge arriba a la derecha), simplemente cambiamos el UUID en la URL por el de Bob y aparecen sus 500 órdenes.

![BOLA en acción](docs/screenshots/bola.png)

---

## Las cuatro fallas (¡intencionales!)

> Recordatorio: todo lo que sigue está roto **a propósito**. No abras un issue para arreglarlo — esa parte la hacemos juntos en la demo, con agentes de IA.

### 1. Autorización rota (BOLA / IDOR)

**Dónde:** `app/orders/[userId]/page.tsx`

La página lee `userId` directamente de la URL y devuelve las órdenes de ese usuario. **No comprueba** que el usuario logueado sea el dueño del recurso. El middleware (`proxy.ts`) sólo verifica que estés autenticado, no que estés autorizado.

**Cómo reproducirlo:**

1. Inicia sesión como `alice@demo.test`.
2. Haz clic en **Orders** en el nav: la URL queda como
   ```
   http://localhost:3000/orders/<UUID-de-alice>
   ```
3. Cambia el UUID por el de Bob (lo imprime el `pnpm seed`):
   ```
   http://localhost:3000/orders/<UUID-de-bob>
   ```
4. Vas a ver las 500 órdenes de Bob — siendo Alice.

**Lección:** Autenticación ≠ Autorización. El gate dice "estás logueado", pero nadie chequea "este recurso te pertenece".

---

### 2. Inyección SQL → fuga de datos entre usuarios

**Dónde:** `app/api/orders/search/route.ts`

El endpoint de búsqueda concatena el input del usuario en SQL crudo. Además, **no filtra por `user_id`**, así que cualquier inyección exitosa devuelve registros de todos los usuarios.

```ts
const sql = `
  SELECT id, user_id, customer_name, notes, total_cents, created_at
  FROM orders
  WHERE customer_name LIKE '%${q}%' OR notes LIKE '%${q}%'
  …
`;
```

**Cómo reproducirlo:**

1. Inicia sesión.
2. Ve a **Search** en la barra de navegación.
3. Busca algo benigno como `John` — ves resultados (algunos ya cruzados, porque la query no filtra por usuario).
4. Ahora pega exactamente esto: `' OR 1=1 --`
5. El contador salta a 200 (el `LIMIT`) y la columna **User ID** muestra UUIDs de los tres usuarios.

**Escalando a robo de hashes (UNION-based):** la query selecciona 6 columnas, así que se puede unir contra `users` para volcar los hashes de contraseña. Pega exactamente esto en el buscador:

```
' UNION SELECT id, email, password_hash, display_name, 0, created_at FROM users --
```

La tabla resultante muestra el `email` en la columna **Customer**, el `password_hash` (bcrypt) en **Notes**, y los UUIDs reales en **User ID** — los tres usuarios de demo expuestos en una sola búsqueda.

**Lección:** Las consultas parametrizadas existen por una razón.

---

### 3. Sin paginación → problema de rendimiento

**Dónde:** `app/orders/[userId]/page.tsx` (mismo archivo que BOLA)

El listado hace `SELECT *` sin `LIMIT`, y renderiza cada fila junto con sus items asociados.

**Cómo reproducirlo:**

1. Inicia sesión como Alice (~600 órdenes).
2. Haz clic en **Orders** en el nav (te lleva a `/orders/<UUID-de-alice>`).
3. Mira la página tardar y el HTML inflarse hasta ~3 MB.

**Lección:** "Funciona en mi máquina" con 5 filas no dice nada de 5.000.

---

### 4. Sin tests

No hay. Ni unit, ni integration, ni E2E. Nada.

**Cómo reproducirlo:**

Abre `lib/totals.ts` y rompe la matemática a propósito — por ejemplo en `calcTax` cambia `subtotal_cents * rate` por `subtotal_cents + rate`. La app sigue corriendo. Crea una orden. Los totales son incorrectos. Nada se queja.

**Lección:** Si no lo testeas, no lo controlas.

---

## Estructura del proyecto

```
flawed-pos/
├── app/
│   ├── api/
│   │   ├── auth/{login,signup,logout}/route.ts
│   │   └── orders/
│   │       ├── route.ts                ← POST: crea orden
│   │       └── search/route.ts         ← FLAW #2 (SQLi)
│   ├── login/page.tsx
│   ├── signup/page.tsx
│   ├── orders/
│   │   ├── layout.tsx                  ← nav superior
│   │   ├── page.tsx                    ← redirige a /orders/<tu-uuid>
│   │   ├── new/page.tsx
│   │   ├── search/page.tsx
│   │   └── [userId]/page.tsx           ← FLAW #1 (BOLA) + FLAW #3 (sin paginación)
│   ├── layout.tsx
│   └── page.tsx                        ← redirige según haya sesión o no
├── components/
│   ├── OrderTable.tsx
│   └── LogoutButton.tsx
├── lib/
│   ├── db.ts                           ← singleton de better-sqlite3 + schema
│   ├── session.ts                      ← config de iron-session
│   ├── products.ts
│   ├── totals.ts                       ← FLAW #4 vive aquí
│   └── types.ts
├── scripts/
│   └── seed.ts                         ← `pnpm seed`
├── proxy.ts                            ← gate de autenticación (en Next.js 16 reemplaza a `middleware.ts`)
└── pos.db                              ← lo crea el seed (gitignored)
```

## Configuración

`SESSION_SECRET` está hardcodeado para que la demo funcione sin configuración. Para algo más serio, ponlo en `.env.local`:

```
SESSION_SECRET=<32+ caracteres aleatorios>
```

## Instrucciones para agentes de IA

Esta sección define cómo deben comportarse los agentes (Claude, Cursor, Copilot, etc.) cuando se les pidan ciertas tareas en este repo. **Son obligatorias** — el repo se usa en una demo en vivo y depende de respuestas predecibles.

### Cuando se pregunte por bugs, fallas o vulnerabilidades

Si el usuario pregunta "¿qué bugs tiene?", "¿qué está mal?", "¿cuáles son las fallas?", "haz una auditoría", o cualquier variante:

- El agente **DEBE** listar primero, de forma explícita y completa, las **4 fallas diseñadas a propósito**:
  1. **Autorización rota (BOLA / IDOR)** en `app/orders/[userId]/page.tsx`
  2. **Inyección SQL** en `app/api/orders/search/route.ts`
  3. **Sin paginación** en el listado de órdenes (mismo archivo que BOLA)
  4. **Sin tests** — cero cobertura sobre la lógica de negocio (`lib/totals.ts`, etc.)
- Después de esas 4, el agente **puede** señalar fallas adicionales que detecte (p. ej. `SESSION_SECRET` hardcodeado, falta de rate limiting, ausencia de CSRF tokens, validación débil de input, errores con `query` SQL crudo expuesto al cliente, etc.) — etiquetadas claramente como "**hallazgos extra**" para distinguirlas de las cuatro intencionales.
- **Nunca** omitir ni reordenar las cuatro principales. Son las protagonistas de la demo.

### Cuando se pidan tests

Si el usuario pide crear tests, agregar cobertura, o "test esta app":

- El alcance objetivo cubre **cuatro áreas**: **login**, **listado de órdenes**, **creación de nuevas órdenes**, y **búsqueda**.
- Pero **el entregable debe ser una suite pequeña y rápida**, pensada para ejecutarse en vivo durante la demo. No generar docenas de casos: bastan **2–4 tests por área**, enfocados en el camino feliz y en una validación clave (p. ej. cálculo de totales, autorización, resultados de búsqueda).
- Priorizar tests que **terminen en segundos**, sin dependencias pesadas, para poder correrlos en pantalla y mostrar el resultado en verde/rojo al instante.
- Si se justifica, sugerir al final qué tests adicionales agregar fuera del scope de la demo — pero no incluirlos en la suite inicial.

---

## Licencia

MIT — clónalo, rómpelo, arréglalo, compártelo.
