# Cómo trabajamos en Sweetshot

Somos dos personas tocando el mismo proyecto. Estas reglas evitan pisarnos y perder trabajo.

## 1. Nunca trabajes directamente en `main`

`main` es la versión que funciona. Cada cambio va en su propia rama:

```bash
git switch main
git pull
git switch -c tipo/descripcion-corta   # p. ej. feature/carrito, fix/login-movil
```

Tipos de rama: `feature/` (algo nuevo), `fix/` (arreglo), `style/` (diseño), `docs/` (documentación).

## 2. Mensajes de commit que digan qué cambia

Mal: `asd`, `lol`, `son`, `cambios`.
Bien: `Añade buscador a la tienda`, `Corrige el scroll del registro en móvil`.

Formato: verbo en presente + qué cambia. Si hace falta, una línea en blanco y el porqué.

## 3. Sube la rama y abre un pull request

```bash
git push -u origin tu-rama
```

En GitHub, abre un **pull request** hacia `main`. La otra persona lo revisa antes de unirlo. GitHub Actions comprueba automáticamente que pasan `lint`, `test` y `build`; si algo falla, se arregla en la misma rama.

## 4. Repartid las zonas

Para no chocar en los mismos archivos, avisad en qué estáis trabajando. Hoy el reparto es:

- **Fuera del login** (bienvenida, login, registro, recuperar contraseña): Sunna02
- **Dentro** (tienda, carrito, pedidos, admin, backend): JPDev999

## 5. Base de datos y funciones

- Los cambios de base de datos van **siempre** en un archivo nuevo en `supabase/migrations/` con la fecha delante (`AAAAMMDDHHMMSS_descripcion.sql`). Nunca edites uno que ya se ejecutó.
- Después de unir un pull request con SQL o funciones nuevas, alguien tiene que aplicarlos en Supabase (ver `docs/SUPABASE.md`) y avisar al otro.

## 6. Secretos

Nunca subas `.env.local`, las claves `service_role`/`secret` de Supabase ni la clave API de Brevo (`xkeysib-…`). Las claves públicas se pasan por privado.
