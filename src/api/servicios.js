import { ErrorApi, peticion } from './cliente'
import {
  comoLista, pedidoDesdeApi, productoDesdeApi, productoParaApi, rolParaApi, usuarioDesdeApi, usuarioDesdeToken,
} from './adaptadores'

// Endpoints del backend (todos cuelgan de /api/v1). El detalle está en docs/CONTRATO_API.md.

const sesionDesdeRespuesta = (r) => {
  const token = r?.token ?? r?.accessToken ?? r?.jwt
  if (!token) throw new ErrorApi(500, 'El servidor no entregó un token de sesión.')
  return { token, usuario: r.usuario ? usuarioDesdeApi(r.usuario) : usuarioDesdeToken(token) }
}

export const authApi = {
  async login(email, clave) {
    try {
      return sesionDesdeRespuesta(await peticion('POST', '/auth/login', { cuerpo: { email, password: clave }, auth: false }))
    } catch (e) {
      if (e.status === 401 || e.status === 403) e.message = 'Correo o contraseña incorrectos.'
      throw e
    }
  },
  async registrar({ nombre, email, clave }) {
    const r = await peticion('POST', '/auth/register', { cuerpo: { nombre, email, password: clave }, auth: false })
    // Si el backend no inicia sesión al registrar, se inicia aquí.
    return r?.token || r?.accessToken || r?.jwt ? sesionDesdeRespuesta(r) : authApi.login(email, clave)
  },
  // Renovación opcional: si el backend no la tiene, la sesión termina cuando vence el token.
  async renovar() {
    const r = await peticion('POST', '/auth/refresh')
    return sesionDesdeRespuesta(r).token
  },
}

export const productosApi = {
  listar: async () => comoLista(await peticion('GET', '/productos')).map(productoDesdeApi),
  obtener: async (id) => productoDesdeApi(await peticion('GET', `/productos/${id}`)),
  crear: async (f) => productoDesdeApi(await peticion('POST', '/productos', { cuerpo: productoParaApi(f) })),
  actualizar: async (id, f) => productoDesdeApi(await peticion('PUT', `/productos/${id}`, { cuerpo: productoParaApi(f) })),
  eliminar: (id) => peticion('DELETE', `/productos/${id}`),
}

export const categoriasApi = {
  listar: async () => comoLista(await peticion('GET', '/categorias')).map((c) => ({ id: c.id, nombre: c.nombre })),
}

export const boletasApi = {
  listar: async () => comoLista(await peticion('GET', '/boletas')).map(pedidoDesdeApi),
  mias: async () => comoLista(await peticion('GET', '/boletas/mias')).map(pedidoDesdeApi),
  obtener: async (id) => pedidoDesdeApi(await peticion('GET', `/boletas/${id}`)),
  // El servidor calcula precios y total, y descuenta el stock: el frontend solo manda qué se compra.
  crear: async ({ direccion, lineas }) =>
    pedidoDesdeApi(await peticion('POST', '/boletas', {
      cuerpo: { direccion, detalles: lineas.map((l) => ({ productoId: l.productoId, cantidad: l.cantidad, talla: l.talla })) },
    })),
  cambiarEstado: async (id, estado) => pedidoDesdeApi(await peticion('PATCH', `/boletas/${id}/estado`, { cuerpo: { estado } })),
}

export const usuariosApi = {
  listar: async () => comoLista(await peticion('GET', '/usuarios')).map(usuarioDesdeApi),
  cambiarRol: async (id, rol) => usuarioDesdeApi(await peticion('PATCH', `/usuarios/${id}/rol`, { cuerpo: { rol: rolParaApi(rol) } })),
  eliminar: (id) => peticion('DELETE', `/usuarios/${id}`),
}
