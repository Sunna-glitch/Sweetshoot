# Sweetshot · Dulzura en un click

Tienda web de **postres hechos en casa** (dulces enchilados, flanes, galletitas, pedazos de bizcocho) y **pines** de edición limitada. El cliente reserva en línea, paga al recoger y recibe un correo cuando su pedido está listo.

## Qué hace

| Rol | Qué puede hacer |
|---|---|
| **Cliente** | Ver el catálogo, buscar, abrir la ficha de cada producto, usar el carrito, reservar (con notas y hora de recogida), ver y cancelar sus pedidos en "Mis pedidos", editar su perfil, pedir información de servicios. |
| **Empleado** | Panel de pedidos en tiempo real (con sonido al entrar uno nuevo), buscar y filtrar, marcar "Listo" (avisa al cliente por correo), "Entregado" o cancelar. |
| **Administrador** | Todo lo anterior más: resumen de ventas y poco stock, crear/editar/ocultar/ordenar productos, cambiar las imágenes del sitio (fondos y collage del login), bandeja de solicitudes de contacto y gestión de cuentas (crear, editar, desactivar). |

Los tres entran por el mismo login; cada rol va a su sitio.

## Tecnología

- **Vite + React 19 + Tailwind CSS 4 + React Router**
- **Supabase**: base de datos Postgres con permisos (RLS), cuentas, almacenamiento de imágenes, tiempo real, tareas programadas (`pg_cron`) y Edge Functions
- **Brevo** para los correos (plan gratis: 300 al día)

## Arrancar en tu ordenador

```bash
npm install
cp .env.example .env.local   # y rellena las claves de Supabase
npm run dev
```

Abre http://localhost:5173. Sin `.env.local` la app muestra una pantalla explicando qué falta.

La primera vez hay que preparar Supabase (tablas, funciones y correos): sigue **[docs/SUPABASE.md](docs/SUPABASE.md)**.

## Scripts

| Comando | Para qué |
|---|---|
| `npm run dev` | Servidor de desarrollo |
| `npm run build` | Versión de producción en `dist/` |
| `npm run preview` | Probar la versión de producción |
| `npm run lint` | Revisar el código (oxlint) |
| `npm test` | Pruebas automáticas (Vitest) |

## Estructura

```
src/
  auth/        cuentas y sesión (Supabase Auth)
  catalog/     productos e imágenes del sitio
  cart/        carrito (guardado por cuenta)
  orders/      pedidos y correos de pedido
  admin/       gestión de cuentas (función admin-users)
  components/  piezas de la interfaz (store/, admin/, login)
  pages/       una página por ruta
  data/        textos fijos, menú, imágenes por defecto
  lib/         conexión con Supabase y Edge Functions
  utils/       imágenes, foco en paneles
supabase/
  migrations/  SQL de la base de datos, en orden de fecha
  functions/   Edge Functions (order-email, admin-users)
docs/          guías de Supabase y de publicación
```

## Documentación

- [docs/SUPABASE.md](docs/SUPABASE.md): configurar la base de datos, las funciones y los correos
- [docs/PUBLICAR.md](docs/PUBLICAR.md): publicar la web y lista de comprobación antes de abrir
- [CONTRIBUTING.md](CONTRIBUTING.md): cómo trabajamos con Git (ramas, pull requests, mensajes)
