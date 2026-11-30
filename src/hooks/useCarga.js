import { useCallback, useEffect, useRef, useState } from 'react'

// Carga datos del backend al abrir una pantalla y entrega { datos, cargando, error, recargar }.
export default function useCarga(fn, deps = []) {
  const [datos, setDatos] = useState(null)
  const [cargando, setCargando] = useState(true)
  const [error, setError] = useState('')
  const vivo = useRef(true)

  useEffect(() => {
    vivo.current = true
    return () => { vivo.current = false }
  }, [])

  const recargar = useCallback(async () => {
    try {
      const r = await fn()
      if (vivo.current) { setDatos(r); setError('') }
    } catch (e) {
      if (vivo.current) setError(e.message || 'No se pudo cargar la información.')
    } finally {
      if (vivo.current) setCargando(false)
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)

  useEffect(() => { recargar() }, [recargar])

  return { datos, cargando, error, recargar }
}
