// Configuración de la conexión con el backend en producción (Render).
const env = import.meta.env || {}

export const API_URL = (env.VITE_API_URL || 'https://snkrs-backend-wm1l.onrender.com').replace(/\/$/, '')
export const PREFIJO_API = env.VITE_API_PREFIJO || '/api/v1'

// Siempre conectado al backend real por defecto (a menos que VITE_USAR_MOCK sea 'true').
export const USAR_MOCK = env.VITE_USAR_MOCK === 'true'
