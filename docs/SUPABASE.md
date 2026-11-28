# Configurar Supabase (base de datos, cuentas y correos)

Sweetshot usa **Supabase** para:

- **Cuentas**: registro e inicio de sesión (correo; Google, Apple y teléfono son opcionales).
- **Base de datos**: productos, precios, cantidades, imágenes del sitio y pedidos.
- **Almacenamiento**: las fotos que sube el administrador.
- **Función de correo**: avisa al cliente cuando su pedido está listo (con **Resend**).

Tiempo aproximado: 15 minutos.

---

## 1. Crear el proyecto

1. Entra en <https://supabase.com> y crea una cuenta (gratis).
2. **New project** → nombre `sweetshot`, elige la región más cercana y guarda la contraseña de la base de datos en un lugar seguro.
3. Espera a que termine de crearse (1-2 minutos).

## 2. Crear las tablas

1. En el menú de la izquierda: **SQL Editor** → **New query**.
2. Copia **todo** el contenido de [`supabase/migrations/20261124000000_inicial.sql`](../supabase/migrations/20261124000000_inicial.sql), pégalo y pulsa **Run**.
3. Debe decir *Success*. En **Table Editor** verás `profiles`, `products`, `site_settings`, `orders` y `order_items`, con los 7 productos de ejemplo.

4. Repite lo mismo, en una consulta nueva, con [`supabase/migrations/20261125000000_admin_carrito_pedidos.sql`](../supabase/migrations/20261125000000_admin_carrito_pedidos.sql) (gestión de roles desde la app, cancelar pedidos y productos ocultos).

> Cada script se ejecuta **una sola vez** y en orden. Si lo vuelves a ejecutar dará errores de "ya existe".

## 3. Conectar la app

1. **Project Settings → API** (o **Data API**). Copia:
   - **Project URL**
   - **anon public** key (la pública; **nunca** la `service_role`).
2. En la carpeta del proyecto crea el archivo **`.env.local`** (puedes copiar `.env.example`):

   ```
   VITE_SUPABASE_URL=https://xxxxxxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJhbGciOi...
   ```

3. Reinicia la app (`npm run dev`). `.env.local` no se sube a GitHub; pásale los mismos valores a tu compañero por privado.

## 4. Ajustes de inicio de sesión

En **Authentication**:

- **URL Configuration** → *Site URL*: `http://localhost:5173` (cuando publiquéis la web, cambia esto por la dirección real y añádela también en *Redirect URLs*).
- **Sign In / Providers → Email**: mientras desarrolláis podéis desactivar **Confirm email** para entrar sin confirmar el correo. En producción conviene dejarlo activado.

## 5. Crear el administrador y los empleados

Todas las cuentas nuevas son **clientes**. Para dar otro rol:

1. Regístrate en la app con el correo que será administrador (y los de los empleados).
2. En **SQL Editor** ejecuta, cambiando los correos:

   ```sql
   update public.profiles set role = 'admin'  where email = 'admin@tu-correo.com';
   update public.profiles set role = 'seller' where email = 'empleado@tu-correo.com';
   ```

3. Cierra sesión y vuelve a entrar:
   - **admin** → va a `/admin` (imágenes, precios y cantidades) y también puede ver `/pedidos`.
   - **seller** (empleado) → va a `/pedidos`.
   - **buyer** (cliente) → va a la tienda.

Una vez tengas el primer administrador, **los demás roles se cambian desde la app**: *Administración → pestaña Equipo*, elige el rol de cada cuenta en la lista.

> Desde la app nadie puede cambiarse el rol a sí mismo: lo impide la base de datos.

## 6. Gestión de cuentas desde el admin (función `admin-users`)

Para que el administrador pueda **crear usuarios, cambiar su correo o contraseña y desactivarlos** desde *Administración → Equipo*, publica la función `admin-users` (no necesita secretos: usa los que Supabase ya tiene):

- **Desde el panel**: *Edge Functions → Deploy a new function → Via Editor*, nombre **`admin-users`**, pega el contenido de [`supabase/functions/admin-users/index.ts`](../supabase/functions/admin-users/index.ts) y pulsa *Deploy*.
- **Desde la terminal**: `npx supabase functions deploy admin-users --project-ref TU_PROJECT_REF`

> La función comprueba que quien la llama es administrador antes de hacer nada. La clave de servicio que usa vive solo en el servidor de Supabase.

## 7. Correo "tu pedido está listo" (Resend)

1. Crea una cuenta en <https://resend.com> → **API Keys** → crea una clave.
2. En Supabase: **Edge Functions → Secrets** y añade:
   - `RESEND_API_KEY` = la clave de Resend
   - `EMAIL_FROM` = `Sweetshot <onboarding@resend.dev>` (para pruebas)
3. Publica la función. Dos opciones:
   - **Desde el panel**: *Edge Functions → Deploy a new function → Via Editor*, nombre **`order-ready`**, pega el contenido de [`supabase/functions/order-ready/index.ts`](../supabase/functions/order-ready/index.ts) y pulsa *Deploy*.
   - **Desde la terminal** (necesita `npx` y tu cuenta):

     ```bash
     npx supabase login
     npx supabase functions deploy order-ready --project-ref TU_PROJECT_REF
     ```

> **Importante sobre Resend**: con `onboarding@resend.dev` solo puedes enviar correos **a tu propio correo** (el de tu cuenta de Resend). Para enviar a cualquier cliente hay que verificar un dominio propio en Resend (*Domains*) y poner, por ejemplo, `EMAIL_FROM = Sweetshot <pedidos@tudominio.com>`.

## 8. (Opcional) Google, Apple y teléfono

Los botones ya están conectados, pero cada método hay que activarlo en **Authentication → Sign In / Providers**:

- **Google**: necesita un *OAuth Client* de Google Cloud.
- **Apple**: necesita una cuenta de Apple Developer (de pago).
- **Teléfono**: necesita un proveedor de SMS (Twilio, MessageBird…), que cobra por mensaje.

Mientras no estén activados, al pulsarlos la app dice *"Este método de acceso aún no está activado"*.

---

## Cómo funciona por dentro

| Qué | Dónde |
|---|---|
| Esquema, permisos (RLS) y datos iniciales | `supabase/migrations/20261124000000_inicial.sql` |
| Conexión con Supabase | `src/lib/supabase.js` |
| Cuentas y roles | `src/auth/AuthProvider.jsx` |
| Productos e imágenes del sitio | `src/catalog/CatalogProvider.jsx` |
| Pedidos | `src/orders/api.js` y la función `place_order` del SQL |
| Correo de pedido listo | `supabase/functions/order-ready/index.ts` |
| Crear y editar cuentas (admin) | `supabase/functions/admin-users/index.ts` |

- **Precios y stock seguros**: el pedido se crea con la función `place_order`, que toma los precios de la base de datos (no del navegador) y descuenta el stock en el mismo paso, así no se vende más de lo que hay.
- **Tiempo real**: si el administrador cambia un precio o alguien compra, la tienda de todos los clientes se actualiza sola; los pedidos nuevos aparecen solos en el panel del empleado.
