import { construirJwtDemo, decodificarJwt, expiracionJwt, jwtExpirado } from '../lib/jwt'
import { destinoInicial, puede } from '../lib/permisos'
import { normalizarRol } from '../api/adaptadores'
import { manejarMock } from '../api/mock'

const ahora = () => Math.floor(Date.now() / 1000)

describe('JWT en el frontend', () => {
  it('lee el contenido del token', () => {
    const t = construirJwtDemo({ sub: 'a@b.cl', nombre: 'Año Ñandú', rol: 'ADMIN', exp: ahora() + 60 })
    expect(decodificarJwt(t).rol).toBe('ADMIN')
    expect(decodificarJwt(t).nombre).toBe('Año Ñandú')
  })

  it('detecta un token vencido, uno vigente y uno inválido', () => {
    expect(jwtExpirado(construirJwtDemo({ exp: ahora() - 10 }))).toBe(true)
    expect(jwtExpirado(construirJwtDemo({ exp: ahora() + 600 }))).toBe(false)
    expect(jwtExpirado('esto-no-es-un-jwt')).toBe(true)
  })

  it('entrega la fecha de expiración en milisegundos', () => {
    const exp = ahora() + 120
    expect(expiracionJwt(construirJwtDemo({ exp }))).toBe(exp * 1000)
  })
})

describe('Roles y permisos', () => {
  it('el administrador tiene acceso a todo el panel', () => {
    ['resumen:ver', 'productos:editar', 'pedidos:editar', 'usuarios:gestionar'].forEach((p) => expect(puede('admin', p)).toBe(true))
  })

  it('el vendedor solo ve productos y pedidos, sin editar', () => {
    expect(puede('vendedor', 'productos:ver')).toBe(true)
    expect(puede('vendedor', 'pedidos:ver')).toBe(true)
    expect(puede('vendedor', 'productos:editar')).toBe(false)
    expect(puede('vendedor', 'usuarios:gestionar')).toBe(false)
  })

  it('el cliente no tiene acceso al panel y cada rol cae en su pantalla', () => {
    expect(puede('cliente', 'panel:ver')).toBe(false)
    expect(destinoInicial('admin')).toBe('/admin')
    expect(destinoInicial('vendedor')).toBe('/admin/productos')
    expect(destinoInicial('cliente')).toBe('/')
  })

  it('normaliza el rol que envía el backend y ante la duda deja el de menos permisos', () => {
    expect(normalizarRol('ROLE_ADMIN')).toBe('admin')
    expect(normalizarRol([{ authority: 'ROLE_VENDEDOR' }])).toBe('vendedor')
    expect(normalizarRol('Administrador')).toBe('admin')
    expect(normalizarRol('algo raro')).toBe('cliente')
  })
})

describe('Backend simulado (mismas reglas que el contrato)', () => {
  beforeEach(() => localStorage.clear())

  const entrar = async (email, password) => (await manejarMock('POST', '/auth/login', { email, password })).datos.token

  it('inicia sesión y rechaza credenciales incorrectas', async () => {
    const ok = await manejarMock('POST', '/auth/login', { email: 'admin@snkrs.cl', password: 'Admin123' })
    expect(ok.status).toBe(200)
    expect(decodificarJwt(ok.datos.token).rol).toBe('ADMIN')
    const mal = await manejarMock('POST', '/auth/login', { email: 'admin@snkrs.cl', password: 'otra' })
    expect(mal.status).toBe(401)
  })

  it('responde 401 sin token y 403 si el rol no corresponde', async () => {
    expect((await manejarMock('GET', '/boletas', undefined, null)).status).toBe(401)
    const vendedor = await entrar('vendedor@snkrs.cl', 'Vendedor123')
    expect((await manejarMock('GET', '/boletas', undefined, vendedor)).status).toBe(200)
    expect((await manejarMock('DELETE', '/productos/1', undefined, vendedor)).status).toBe(403)
    expect((await manejarMock('GET', '/usuarios', undefined, vendedor)).status).toBe(403)
  })

  it('rechaza un token vencido', async () => {
    const vencido = construirJwtDemo({ sub: 'admin@snkrs.cl', uid: 1, rol: 'ADMIN', exp: ahora() - 5 })
    expect((await manejarMock('GET', '/usuarios', undefined, vencido)).status).toBe(401)
  })
})
