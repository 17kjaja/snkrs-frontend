// Utilidades para leer un JWT en el navegador.
// OJO: aquí solo se LEE el contenido (para saber el rol y cuándo vence).
// La firma la verifica el backend; el frontend nunca debe confiar en el token para seguridad real.

const aTexto = (base64url) => {
  const b64 = base64url.replace(/-/g, '+').replace(/_/g, '/')
  const bin = atob(b64 + '='.repeat((4 - (b64.length % 4)) % 4))
  return decodeURIComponent(Array.from(bin, (c) => '%' + c.charCodeAt(0).toString(16).padStart(2, '0')).join(''))
}

const aBase64Url = (obj) => {
  let bin = ''
  new TextEncoder().encode(JSON.stringify(obj)).forEach((b) => { bin += String.fromCharCode(b) })
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

export function decodificarJwt(token) {
  try {
    const partes = String(token).split('.')
    if (partes.length !== 3) return null
    return JSON.parse(aTexto(partes[1]))
  } catch {
    return null
  }
}

// Fecha de expiración en milisegundos, o null si el token no trae "exp".
export const expiracionJwt = (token) => {
  const p = decodificarJwt(token)
  return p?.exp ? p.exp * 1000 : null
}

export const jwtExpirado = (token) => {
  if (decodificarJwt(token) === null) return true
  const exp = expiracionJwt(token)
  return exp !== null && exp <= Date.now()
}

// Solo para el backend simulado y las pruebas: arma un token con el formato de un JWT (sin firma real).
export const construirJwtDemo = (payload) => `${aBase64Url({ alg: 'none', typ: 'JWT' })}.${aBase64Url(payload)}.demo`
