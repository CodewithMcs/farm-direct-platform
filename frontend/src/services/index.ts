import { apiServices } from './api'
import type { Services } from './contracts'
import { mockServices } from './mock'

/** Vite replaces VITE_APP_MODE at build time, so an API build drops the mock code and demo logins entirely. */
export const services: Services = import.meta.env.VITE_APP_MODE === 'api' ? apiServices : mockServices
