// Traduce entre lo que responde el backend y lo que usa la interfaz.
// Si el backend nombra distinto algún campo, el cambio se hace SOLO en este archivo.
import { TALLAS } from '../lib/datos'
import { decodificarJwt } from '../lib/jwt'

export const comoLista = (r) => (Array.isArray(r) ? r : r?.content ?? [])

// El rol puede venir como "ADMIN", "ROLE_ADMIN", "Administrador", ["ROLE_ADMIN"] o [{ authority }].
// Si no se reconoce, se asume el rol con menos permisos.
export const normalizarRol = (bruto) => {
  const primero = Array.isArray(bruto) ? bruto[0] : bruto
  const texto = String(primero?.authority ?? primero?.nombre ?? primero ?? '').toLowerCase().replace(/^role_/, '')
  if (texto.startsWith('admin')) return 'admin'
  if (texto.startsWith('vend')) return 'vendedor'
  return 'cliente'
}

export const rolParaApi = (rol) => String(rol).toUpperCase()

export const usuarioDesdeApi = (u) => ({
  id: u.id,
  nombre: u.nombre ?? u.name ?? '',
  email: u.email ?? u.correo ?? '',
  rol: normalizarRol(u.rol ?? u.role ?? u.roles ?? u.authorities),
  creado: u.creado ?? u.fechaCreacion ?? u.createdAt ?? null,
})

export const usuarioDesdeToken = (token) => {
  const p = decodificarJwt(token) || {}
  return {
    id: p.uid ?? p.id ?? p.sub ?? null,
    nombre: p.nombre ?? p.name ?? p.sub ?? '',
    email: p.email ?? p.sub ?? '',
    rol: normalizarRol(p.rol ?? p.role ?? p.roles ?? p.authorities),
  }
}

const comoTallas = (t) => {
  const lista = typeof t === 'string' ? t.split(',').map((x) => x.trim()).filter(Boolean) : t
  return lista?.length ? lista : TALLAS
}

export const productoDesdeApi = (p) => {
  const cat = p.categoria
  return {
    id: p.id,
    nombre: p.nombre ?? '',
    marca: typeof cat === 'string' ? cat : cat?.nombre ?? p.nombreCategoria ?? p.marca ?? '',
    categoriaId: cat?.id ?? p.categoriaId ?? p.idCategoria ?? null,
    precio: Number(p.precio ?? 0),
    stock: Number(p.stock ?? 0),
    imagen: p.imagen ?? p.imagenUrl ?? '',
    color: p.color ?? '#4429F2',
    acento: p.acento ?? '#FFFFFF',
    destacado: Boolean(p.destacado),
    activo: p.activo ?? true,
    tallas: comoTallas(p.tallas),
    descripcion: p.descripcion ?? '',
  }
}

export const productoParaApi = (f) => ({
  nombre: f.nombre,
  descripcion: f.descripcion,
  precio: f.precio,
  stock: f.stock,
  imagen: f.imagen,
  categoriaId: f.categoriaId,
  activo: f.activo,
  destacado: f.destacado,
  color: f.color,
  acento: f.acento,
  tallas: f.tallas,
})

export const pedidoDesdeApi = (b) => ({
  id: b.id,
  codigo: b.numero ?? b.codigo ?? `BOL-${b.id}`,
  usuarioId: b.usuario?.id ?? b.usuarioId ?? null,
  usuarioNombre: b.usuario?.nombre ?? b.nombreUsuario ?? b.usuarioNombre ?? '',
  usuarioEmail: b.usuario?.email ?? b.emailUsuario ?? '',
  direccion: b.direccion ?? '',
  total: Number(b.total ?? 0),
  estado: b.estado ?? 'Pagado',
  fecha: b.fecha ?? b.fechaCreacion ?? new Date().toISOString(),
  items: (b.detalles ?? []).map((d) => ({
    productoId: d.productoId ?? d.producto?.id,
    nombre: d.nombreProducto ?? d.producto?.nombre ?? 'Producto',
    marca: d.categoria ?? d.producto?.categoria?.nombre ?? '',
    talla: d.talla ?? '',
    cantidad: Number(d.cantidad ?? 0),
    precio: Number(d.precioUnitario ?? d.precio ?? d.producto?.precio ?? 0),
  })),
})
