import { MemoryRouter } from 'react-router-dom'
import { ToastProvider } from '../../context/ToastContext'
import { AuthProvider } from '../../context/AuthContext'
import { TiendaProvider } from '../../context/TiendaContext'
import { construirJwtDemo } from '../../lib/jwt'

// Envuelve un componente con router y contextos, igual que en App.jsx.
export function Proveedores({ children, ruta = '/' }) {
  return (
    <MemoryRouter initialEntries={[ruta]}>
      <ToastProvider>
        <AuthProvider>
          <TiendaProvider>{children}</TiendaProvider>
        </AuthProvider>
      </ToastProvider>
    </MemoryRouter>
  )
}

// Deja una sesión iniciada (token JWT de prueba + usuario) como la guarda AuthContext.
export const guardarSesion = (rol) => {
  const usuario = { id: 1, nombre: 'Ana Prueba', email: 'ana@test.cl', rol }
  const token = construirJwtDemo({ sub: usuario.email, uid: usuario.id, rol: rol.toUpperCase(), exp: Math.floor(Date.now() / 1000) + 3600 })
  localStorage.setItem('snkrs_sesion', JSON.stringify({ token, usuario }))
}

export const productoEjemplo = {
  id: 'px', nombre: 'Jordan Test', marca: 'Jordan', precio: 140, stock: 5,
  imagen: '', color: '#ff0000', acento: '#00ff00', activo: true, destacado: false,
}

// Cada prueba parte con el almacenamiento vacío.
beforeEach(() => {
  localStorage.clear()
})
