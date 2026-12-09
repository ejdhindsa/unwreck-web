import createClient from 'openapi-fetch'
import type { paths } from './generatedSchema'

export interface ApiClientOptions {
    baseUrl?: string
    fetch?: typeof globalThis.fetch
}

export function createApiClient(options: ApiClientOptions = {}) {
    return createClient<paths>({
        baseUrl: options.baseUrl ?? '',
        fetch: options.fetch,
    })
}

export const apiClient = createApiClient({
    baseUrl: import.meta.env.VITE_API_BASE_URL ?? '',
})
