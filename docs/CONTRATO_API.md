# Contrato de la API (frontend ↔ backend)

Lo que el frontend espera del backend Spring Boot. Si el backend usa otros nombres de campo,
el ajuste se hace en `src/api/adaptadores.js` (un solo archivo). Las rutas están en `src/api/servicios.js`.

- Base: `http://localhost:8080/api/v1` (se cambia en `.env`, ver `.env.example`).
- Formato: JSON. Fechas en ISO 8601.
- Autenticación: JWT en la cabecera `Authorization: Bearer <token>`.
- Errores: código HTTP + `{ "mensaje": "texto para mostrar al usuario" }`
  (`400` datos inválidos, `401` sin token o vencido, `403` rol sin permiso, `404` no existe, `409` conflicto).
- CORS: permitir el origen `http://localhost:5173`, los métodos GET/POST/PUT/PATCH/DELETE y la cabecera `Authorization`.

## Roles

`ADMIN`, `VENDEDOR`, `CLIENTE` (el frontend también acepta `ROLE_ADMIN`, `Administrador`, etc.).

| Rol | Puede |
|---|---|
| ADMIN | Todo |
| VENDEDOR | Ver lista y detalle de productos y de boletas. Nada más |
| CLIENTE | Comprar en la tienda y ver sus propias boletas |

El frontend oculta lo que cada rol no puede usar, pero **la seguridad real debe aplicarla el backend** (403).

## Endpoints

| Método | Ruta | Quién | Descripción |
|---|---|---|---|
| POST | `/auth/login` | público | `{ email, password }` → `{ token, usuario: { id, nombre, email, rol } }` |
| POST | `/auth/register` | público | `{ nombre, email, password }` → igual que login; crea un CLIENTE |
| POST | `/auth/refresh` | con token | Opcional. Devuelve `{ token }` nuevo |
| GET | `/productos` | público | Público: solo `activo = true`. Con token ADMIN/VENDEDOR: todos |
| GET | `/productos/{id}` | público | Detalle |
| POST | `/productos` | ADMIN | Crea |
| PUT | `/productos/{id}` | ADMIN | Actualiza (también sirve para ocultar/mostrar con `activo`) |
| DELETE | `/productos/{id}` | ADMIN | Elimina (`409` si ya tiene ventas) |
| GET | `/categorias` | público | `[ { id, nombre } ]` (en la tienda se muestran como "marca") |
| POST | `/boletas` | CLIENTE, ADMIN | Crea la compra (ver abajo) |
| GET | `/boletas` | ADMIN, VENDEDOR | Todas las boletas |
| GET | `/boletas/mias` | con token | Boletas del usuario autenticado |
| GET | `/boletas/{id}` | ADMIN, VENDEDOR, dueño | Detalle |
| PATCH | `/boletas/{id}/estado` | ADMIN | `{ estado }`. Si pasa a `Cancelado`, el stock vuelve a la tienda |
| GET | `/usuarios` | ADMIN | Lista |
| PATCH | `/usuarios/{id}/rol` | ADMIN | `{ rol }`. `409` si deja al sistema sin administradores |
| DELETE | `/usuarios/{id}` | ADMIN | `409` si es uno mismo o el último admin |

Las listas pueden venir como arreglo o como página de Spring (`{ content: [...] }`).

## JWT

El frontend lee del token el rol y el vencimiento: conviene incluir `exp` y el rol (`rol` o `roles`).
Si el login no devuelve `usuario`, lo arma desde el token (`uid`/`sub`, `nombre`, `rol`).
Al recibir `401` con un token guardado, cierra la sesión.

## Modelos

**Producto**: `{ id, nombre, descripcion, precio, stock, imagen, activo, destacado, categoria: { id, nombre } }`.
Al crear/actualizar el frontend envía `categoriaId` en vez de `categoria`.
Opcionales (si no existen en la base, el frontend usa valores por defecto): `color`, `acento`, `tallas`.

**Crear boleta** (`POST /boletas`): `{ direccion, detalles: [ { productoId, cantidad, talla } ] }`.
El backend calcula precios y total, valida stock, máximo 4 pares por compra, y descuenta el stock.
Respuesta `201`:

```json
{
  "id": 1001, "estado": "Pagado", "fecha": "2026-11-29T15:00:00Z", "total": 280,
  "direccion": "Calle 123", "usuario": { "id": 3, "nombre": "Ana", "email": "ana@test.cl" },
  "detalles": [ { "productoId": 1, "nombreProducto": "Jordan Sneak", "categoria": "Jordan", "talla": "8", "cantidad": 2, "precioUnitario": 140 } ]
}
```

Estados de boleta: `Pagado`, `Enviado`, `Entregado`, `Cancelado`.
