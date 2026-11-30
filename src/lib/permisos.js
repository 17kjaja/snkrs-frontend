// Qué puede hacer cada rol en la interfaz.
// IMPORTANTE: esto solo decide qué se muestra. La seguridad real la aplica el backend
// (Spring Security responde 403 si un rol intenta algo que no le corresponde).

export const PERMISOS = {
  admin: ['panel:ver', 'resumen:ver', 'productos:ver', 'productos:editar', 'pedidos:ver', 'pedidos:editar', 'usuarios:gestionar'],
  vendedor: ['panel:ver', 'productos:ver', 'pedidos:ver'],
  cliente: [],
}

export const puede = (rol, permiso) => (PERMISOS[rol] || []).includes(permiso)

// Dónde cae cada rol después de iniciar sesión.
export const destinoInicial = (rol) => {
  if (rol === 'admin') return '/admin'
  if (rol === 'vendedor') return '/admin/productos'
  return '/'
}
