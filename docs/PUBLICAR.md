# Publicar Sweetshot en internet

La app es una web estática (React) que habla con Supabase, así que se puede publicar gratis en **Vercel** o **Netlify**. El proyecto ya trae la configuración para las dos (`vercel.json` y `public/_redirects`), que hace que rutas como `/admin` o `/mis-pedidos` funcionen al recargar la página.

## 1. Publicar (Vercel, recomendado)

1. Entra en <https://vercel.com> con tu cuenta de GitHub.
2. **Add New → Project** → elige el repositorio `Sweetshoot` → **Import**.
3. Vercel detecta Vite solo (build `npm run build`, carpeta `dist`).
4. En **Environment Variables** añade las mismas de tu `.env.local`:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_AUTH_PROVIDERS` (vacía si solo usáis correo y contraseña)
   - `VITE_TURNSTILE_SITE_KEY` (la Site Key de Cloudflare Turnstile, para el CAPTCHA; ver `docs/SUPABASE.md`)
5. **Deploy**. En un minuto tendrás una dirección tipo `https://sweetshoot.vercel.app`.

Cada vez que se una algo a `main`, Vercel vuelve a publicar solo. Los pull requests tienen su propia dirección de prueba.

> Con Netlify es igual: *Add new site → Import from Git*, build `npm run build`, carpeta `dist` y las mismas variables.

## 2. Dominio propio (opcional, recomendado para los correos)

Brevo puede enviar desde cualquier correo que hayas verificado (incluso uno de Gmail). Con un dominio propio, además, los correos llegan mejor y no acaban en *spam*.

1. Compra el dominio (por ejemplo `sweetshot.com`) en cualquier registrador. Con **uno basta**: los subdominios (`admin.sweetshot.com`…) salen gratis de él.
2. En Vercel → **Settings → Domains** → añade el dominio y sigue las instrucciones de DNS.
3. En **Brevo** → menú de tu cuenta → **Senders, Domains & Dedicated IPs** → **Domains** → añade el mismo dominio y crea en tu registrador los registros DNS que pide.
4. Verifica un remitente con ese dominio (por ejemplo `pedidos@tudominio.com`) y cambia el secreto `EMAIL_FROM` a `Sweetshot <pedidos@tudominio.com>`.

## 3. Avisar a Supabase de la dirección nueva

En Supabase → **Authentication → URL Configuration**:

- *Site URL*: `https://tudominio.com` (o la de Vercel).
- *Redirect URLs*: añade `https://tudominio.com/**` (sin esto no funcionan el registro con confirmación ni la recuperación de contraseña).

## 4. Lista de comprobación antes de abrir al público

**Cuentas y seguridad**
- [ ] **Confirm email activado** (Authentication → Providers → Email).
- [ ] **CAPTCHA activado**: primero `VITE_TURNSTILE_SITE_KEY` en Vercel y publicar; después la Secret Key en Supabase → Authentication → Attack Protection.
- [ ] **SMTP de Brevo** activado para los correos de cuentas (Authentication → Emails → SMTP Settings).
- [ ] Solo las cuentas que deben ser **administrador** o **empleado** lo son (Administración → Equipo).
- [ ] Ninguna clave `service_role`/`secret` está en el código ni en Vercel.

**Correos**
- [ ] Remitente verificado en Brevo (mejor con dominio propio) y `EMAIL_FROM` con ese correo.
- [ ] Pedido de prueba: llega la confirmación, el "listo" y el aviso al cancelar.
- [ ] El plan gratis de Brevo permite **300 correos al día**. Si vendéis más, hay que cambiar de plan.

**Base de datos**
- [ ] Los 3 SQL de `supabase/migrations/` ejecutados en orden.
- [ ] Funciones `admin-users` y `order-email` publicadas, con *Verify JWT with legacy secret* desactivado.
- [ ] La tarea `caducar-pedidos` aparece en Integrations → Cron.

**Contenido**
- [ ] Fotos reales de los postres y los pines (Administración → Productos → Editar).
- [ ] Precios, cantidades y descripciones reales.
- [ ] Textos reales de los servicios (Fotos, Creador de páginas, Electricidad) en `src/data/products.js`.
- [ ] Decidido qué significan **Virtual / Presencial** y si habrá **pago en línea**.

**Plan de Supabase**
- [ ] El plan gratuito **pausa el proyecto tras unos días sin actividad** y sus copias de seguridad son limitadas. Antes de vender de verdad, valorad el plan Pro o, como mínimo, entrad al panel con regularidad y exportad la base de datos de vez en cuando (Database → Backups).
