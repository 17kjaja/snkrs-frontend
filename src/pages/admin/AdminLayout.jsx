import { NavLink, Outlet } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'

// El menú solo muestra lo que el rol puede usar: el vendedor no ve Resumen ni Usuarios.
export default function AdminLayout() {
  const { esAdmin, puede } = useAuth()
  return (
    <div className="contenedor admin">
      <aside className="admin-menu">
        <p className="admin-titulo">{esAdmin ? 'Administración' : 'Panel vendedor'}</p>
        <nav aria-label={esAdmin ? 'Panel de administración' : 'Panel de vendedor'}>
          {puede('resumen:ver') && <NavLink to="/admin" end>Resumen</NavLink>}
          {puede('productos:ver') && <NavLink to="/admin/productos">Productos</NavLink>}
          {puede('pedidos:ver') && <NavLink to="/admin/pedidos">Pedidos</NavLink>}
          {puede('usuarios:gestionar') && <NavLink to="/admin/usuarios">Usuarios</NavLink>}
        </nav>
      </aside>
      <section className="admin-contenido"><Outlet /></section>
    </div>
  )
}
