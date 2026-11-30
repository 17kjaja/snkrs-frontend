import { API_URL, PREFIJO_API, USAR_MOCK } from './config'
import { leerTokenGuardado } from '../lib/sesion'
import { manejarMock } from './mock'

export class ErrorApi extends Error {
  constructor(status, mensaje, detalle = null) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.status = status
    this.detalle = detalle
  }
}

// El AuthContext registra aquí qué hacer cuando el backend responde 401 (token vencido o inválido).
let alNoAutorizado = () => {}
export const configurarCliente = ({ noAutorizado }) => {
  if (noAutorizado) alNoAutorizado = noAutorizado
}

const MENSAJES = {
  400: 'Los datos enviados no son válidos.',
  401: 'Tu sesión no es válida. Inicia sesión de nuevo.',
  403: 'No tienes permiso para realizar esta acción.',
  404: 'No se encontró lo que buscabas.',
  409: 'La operación entra en conflicto con datos existentes.',
  500: 'El servidor tuvo un problema. Intenta de nuevo en unos minutos.',
}

const mensajeDeError = (status, datos) => {
  const delServidor = datos && (datos.mensaje || datos.message || datos.error)
  if (typeof delServidor === 'string' && delServidor.trim()) return delServidor
  return MENSAJES[status] || (status >= 500 ? MENSAJES[500] : 'No se pudo completar la operación.')
}

// Todas las llamadas al backend pasan por aquí: agrega el token JWT, interpreta los errores
// y avisa si la sesión dejó de ser válida.
export async function peticion(metodo, ruta, { cuerpo, auth = true } = {}) {
  const token = auth ? leerTokenGuardado() : null
  let status
  let datos = null

  if (USAR_MOCK) {
    ;({ status, datos } = await manejarMock(metodo, ruta, cuerpo, token))
  } else {
    let resp
    try {
      resp = await fetch(`${API_URL}${PREFIJO_API}${ruta}`, {
        method: metodo,
        headers: {
          Accept: 'application/json',
          ...(cuerpo !== undefined ? { 'Content-Type': 'application/json' } : {}),
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: cuerpo !== undefined ? JSON.stringify(cuerpo) : undefined,
      })
    } catch {
      throw new ErrorApi(0, 'No se pudo conectar con el servidor. Revisa que el backend esté encendido.')
    }
    status = resp.status
    datos = status === 204 ? null : await resp.json().catch(() => null)
  }

  if (status >= 200 && status < 300) return datos
  if (status === 401 && token) alNoAutorizado()
  throw new ErrorApi(status, mensajeDeError(status, datos), datos)
}

// Ejecuta una llamada y devuelve { ok, dato } o { ok: false, error } en vez de lanzar el error.
export async function intentar(fn) {
  try {
    return { ok: true, dato: await fn() }
  } catch (e) {
    return { ok: false, error: e.message || 'Ocurrió un error inesperado.' }
  }
}
