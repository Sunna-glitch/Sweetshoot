# Configurar Supabase (base de datos, cuentas y correos)

Sweetshot usa **Supabase** para:

- **Cuentas**: registro, inicio de sesión y recuperación de contraseña (Google, Apple y teléfono son opcionales).
- **Base de datos**: productos, imágenes del sitio, pedidos, perfiles y solicitudes de contacto.
- **Almacenamiento**: las fotos que sube el administrador (máximo 5 MB, solo imágenes).
- **Tareas programadas**: los pedidos pendientes caducan solos a las 24 h y devuelven el stock.
- **Edge Functions**: correos de pedido (con **Brevo**) y gestión de cuentas del admin.

Tiempo aproximado: 20 minutos.

---

## 1. Crear el proyecto

1. Entra en <https://supabase.com> y crea una cuenta (gratis).
2. **New project** → nombre `sweetshot`, elige la región más cercana y guarda la contraseña de la base de datos en un lugar seguro.
3. Espera a que termine de crearse (1-2 minutos).

## 2. Crear las tablas (SQL, en orden)

En **SQL Editor → New query**, pega el contenido **completo** de cada archivo y pulsa **Run**, uno detrás de otro y en este orden:

| # | Archivo | Qué hace |
|---|---|---|
| 1 | [`20261124000000_inicial.sql`](../supabase/migrations/20261124000000_inicial.sql) | Tablas, permisos, imágenes y productos de ejemplo |
| 2 | [`20261125000000_admin_carrito_pedidos.sql`](../supabase/migrations/20261125000000_admin_carrito_pedidos.sql) | Roles desde la app, cancelar pedidos, productos ocultos |
| 3 | [`20261128000000_seguridad_y_funciones.sql`](../supabase/migrations/20261128000000_seguridad_y_funciones.sql) | Caducidad de pedidos (pg_cron), límites, notas y hora de recogida, teléfono, contacto, límites de imágenes y permisos |

Cada uno debe decir *Success*.

> Cada script se ejecuta **una sola vez** y en orden. Si lo vuelves a ejecutar dará errores de "ya existe". Los cambios nuevos van siempre en un archivo nuevo.

## 3. Conectar la app

1. **Project Settings → API Keys** (o **Data API**). Copia:
   - **Project URL**
   - la clave **publishable** / **anon public** (la pública; **nunca** la `service_role` ni la `secret`).
2. En la carpeta del proyecto crea **`.env.local`** (puedes copiar `.env.example`):

   ```
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=sb_publishable_...
   VITE_AUTH_PROVIDERS=
   ```

3. Reinicia la app (`npm run dev`). `.env.local` no se sube a GitHub; pásale los mismos valores a tu compañero por privado.

## 4. Ajustes de inicio de sesión

En **Authentication**:

- **URL Configuration**
  - *Site URL*: `http://localhost:5173` (al publicar, la dirección real).
  - *Redirect URLs*: añade `http://localhost:5173/**` (y, al publicar, `https://tudominio.com/**`). Sin esto, el enlace de **recuperar contraseña** no funciona.
- **Sign In / Providers → Email → Confirm email**: puede estar desactivado mientras desarrolláis, pero **actívalo antes de publicar** (ver `docs/PUBLICAR.md`).
- **SMTP Settings** (*Authentication → Emails*): activa *Custom SMTP* con Brevo (`smtp-relay.brevo.com`, puerto `587`, el usuario y una clave SMTP de *Brevo → SMTP y API → SMTP*). Sin esto, los correos de registro y de recuperar contraseña salen del servidor de Supabase, que solo permite unos pocos por hora.
- **CAPTCHA** (recomendado al publicar), para frenar registros automáticos. La app ya trae la casilla de Cloudflare Turnstile en login, registro y recuperar contraseña:
  1. En <https://dash.cloudflare.com> → **Turnstile** → **Add widget**: nombre `Sweetshot`, dominios `localhost` y el de la web publicada, modo *Managed*. Te da una **Site Key** (pública) y una **Secret Key**.
  2. Pon la Site Key en `VITE_TURNSTILE_SITE_KEY` (en `.env.local` y en las variables de Vercel) y vuelve a publicar.
  3. Solo después, en Supabase → **Authentication → Attack Protection** → activa *CAPTCHA protection*, elige *Turnstile* y pega la **Secret Key**.

  > El orden importa: si activas el CAPTCHA en Supabase antes de que la web publicada tenga la Site Key, nadie podrá iniciar sesión.

## 5. Crear el primer administrador

Todas las cuentas nuevas son **clientes**. Para el primer administrador:

1. Regístrate en la app (o crea el usuario en **Authentication → Users → Add user**, marcando *Auto Confirm User*).
2. En **SQL Editor**:

   ```sql
   update public.profiles set role = 'admin' where email = 'tu-correo@ejemplo.com';
   ```

3. Cierra sesión y vuelve a entrar → irás a `/admin`.

Después, **todo lo demás se hace desde la app**: *Administración → Equipo* (crear cuentas, cambiar roles, desactivar). Nadie puede cambiarse el rol a sí mismo.

| Rol | Al entrar va a… |
|---|---|
| Cliente (`buyer`) | La tienda |
| Empleado (`seller`) | `/pedidos` |
| Administrador (`admin`) | `/admin` (y puede ver `/pedidos`) |

## 6. Edge Functions

Hay dos funciones en `supabase/functions/`. Publícalas desde **Edge Functions → Deploy a new function → Via Editor** (nombre exacto + pegar el código + *Deploy*) o desde la terminal (sección 9).

> **Después de publicar cada una**: entra en la función → **Settings** → desactiva **Verify JWT with legacy secret** → *Save changes*.
> Ese filtro solo deja pasar tokens firmados con la clave antigua del proyecto, y las sesiones se firman con la clave nueva (ECC). Con él activado, cualquier usuario con sesión recibiría *Invalid JWT*.
> Las funciones no quedan abiertas: las dos comprueban la sesión y el rol por su cuenta (401 sin sesión, 403 sin permiso). Es lo que recomienda el propio panel de Supabase.

### `admin-users` (gestión de cuentas)

Permite al administrador crear, editar y desactivar cuentas. No necesita secretos: usa los que Supabase ya tiene. Comprueba que quien la llama es administrador antes de hacer nada.

### `order-email` (correos de pedido)

Envía al cliente: **confirmación al reservar**, **"tu pedido está listo"** y **aviso de cancelación**. Cada correo solo se envía en su estado y una vez. Los envía **Brevo** (plan gratis: 300 correos al día).

1. Crea una cuenta gratis en <https://www.brevo.com> y completa los datos que pide al empezar (sin eso no deja enviar).
2. **Verifica el remitente**: menú de tu cuenta (arriba a la derecha) → **Senders, Domains & Dedicated IPs** → **Senders** → **Add a sender**. Pon el nombre `Sweetshot` y el correo desde el que saldrán los avisos. Brevo manda un mensaje a ese correo para confirmarlo.
3. **Crea la clave API**: menú de tu cuenta → **SMTP & API** → pestaña **API Keys** → **Generate a new API key** (nombre `sweetshot`). Cópiala en ese momento: empieza por `xkeysib-` y no se vuelve a mostrar.
4. **Revisa el bloqueo de IP**: menú de tu cuenta → **Security** → **Authorised IPs**. Si está activado el bloqueo de IP desconocidas, desactívalo: Supabase envía desde direcciones que cambian y Brevo rechazaría los correos.
5. En Supabase, **Edge Functions → Secrets** → añade:
   - `BREVO_API_KEY` = la clave de Brevo
   - `EMAIL_FROM` = `Sweetshot <el-correo-que-verificaste@ejemplo.com>`
   - `TIME_ZONE` (opcional) = tu zona horaria, por ejemplo `America/Mexico_City`, para las horas del correo. Si no lo pones, usa `America/Santo_Domingo`.
   - `SITE_URL` (opcional) = la dirección de la web publicada, por ejemplo `https://sweetshoot.vercel.app`. Si está, el correo lleva un botón «Ver mis pedidos».

   El logo del correo es `images/branding/logo-email.png` en *Storage* (PNG, porque Gmail no muestra SVG). Para cambiarlo, sube otro con ese mismo nombre.
6. Publica la función con el nombre **`order-email`** y desactiva *Verify JWT with legacy secret* (ver arriba).

> **Remitente de Gmail, Hotmail…**: sirve para empezar, pero algunos correos pueden acabar en *spam*. Para vender de verdad conviene un dominio propio verificado en Brevo (ver `docs/PUBLICAR.md`).

Si un correo no sale, el panel de pedidos muestra el motivo (clave no válida, remitente sin verificar, IP bloqueada…). El detalle completo queda en **Edge Functions → order-email → Logs**.

> Si antes publicaste `order-ready`, puedes borrarla: `order-email` la sustituye.

## 7. (Opcional) Google, Apple y teléfono

Los botones solo aparecen si los activas en Supabase **y** los pones en `.env.local`:

1. **Authentication → Sign In / Providers**:
   - **Google**: necesita un *OAuth Client* de Google Cloud.
   - **Apple**: necesita una cuenta de Apple Developer (de pago).
   - **Teléfono**: necesita un proveedor de SMS (Twilio…), que cobra por mensaje. Ojo: quien entre solo con teléfono no tiene correo y no recibirá los avisos de pedido.
2. En `.env.local`: `VITE_AUTH_PROVIDERS=google,apple` (los que hayas activado).

## 8. Comprobar que todo está bien

- **Table Editor**: existen `profiles`, `products`, `site_settings`, `orders`, `order_items` y `contact_requests`.
- **Integrations → Cron** (o `select * from cron.job;`): existe la tarea `caducar-pedidos` cada 15 minutos.
- **Edge Functions**: aparecen `admin-users` y `order-email`, las dos con *Verify JWT with legacy secret* desactivado, y en *Secrets* están `BREVO_API_KEY` y `EMAIL_FROM`.
- En la app: haz un pedido de prueba → te llega la confirmación → márcalo como listo desde `/pedidos` → te llega el aviso.

## 9. Desde la terminal (opcional, recomendado para el equipo)

Con la herramienta oficial se aplican el SQL y las funciones sin copiar y pegar:

```bash
npx supabase login
npx supabase init            # solo la primera vez (crea supabase/config.toml)
npx supabase link --project-ref TU_PROJECT_REF
npx supabase db push         # aplica las migraciones que falten
npx supabase functions deploy admin-users --no-verify-jwt
npx supabase functions deploy order-email --no-verify-jwt
npx supabase secrets set BREVO_API_KEY=... EMAIL_FROM="Sweetshot <tucorreo@ejemplo.com>" TIME_ZONE=America/Santo_Domingo
```

`TU_PROJECT_REF` es la parte de la URL entre `https://` y `.supabase.co`.

`--no-verify-jwt` deja desactivado el filtro de la sección 6. Sin esa opción, cada despliegue desde la terminal lo vuelve a activar.

---

## Cómo funciona por dentro

| Qué | Dónde |
|---|---|
| Esquema, permisos (RLS), funciones y tareas | `supabase/migrations/*.sql` |
| Conexión con Supabase y Edge Functions | `src/lib/supabase.js`, `src/lib/functions.js` |
| Cuentas, perfil y contraseña | `src/auth/AuthProvider.jsx` |
| Productos e imágenes del sitio | `src/catalog/CatalogProvider.jsx` |
| Carrito (por cuenta) | `src/cart/CartProvider.jsx` |
| Pedidos | `src/orders/api.js` y las funciones `place_order`, `cancel_order`, `set_order_status` del SQL |
| Correos de pedido | `supabase/functions/order-email/index.ts` |
| Crear y editar cuentas (admin) | `supabase/functions/admin-users/index.ts` |

- **Precios y stock seguros**: `place_order` toma los precios de la base de datos y descuenta el stock en el mismo paso. Máximo 20 unidades por producto y 3 pedidos pendientes por cliente.
- **Caducidad**: los pedidos pendientes caducan a las 24 h (de la hora de recogida, si la hay) y devuelven el stock. Se cambia en la función `order_expiry_hours()`.
- **Tiempo real**: cambios de productos, imágenes, pedidos y solicitudes aparecen solos en todas las pantallas.
