// Configuración de la conexión con el backend (se cambia en el archivo .env, ver .env.example).
const env = import.meta.env || {}

export const API_URL = (env.VITE_API_URL || 'http://localhost:8080').replace(/\/$/, '')
export const PREFIJO_API = env.VITE_API_PREFIJO || '/api/v1'

// Si no hay VITE_API_URL se usa el backend simulado, para que el proyecto funcione solo.
// Con VITE_USAR_MOCK=false se fuerza el backend real.
export const USAR_MOCK = env.VITE_USAR_MOCK ? env.VITE_USAR_MOCK !== 'false' : !env.VITE_API_URL
