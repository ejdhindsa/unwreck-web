import { describe, expect, it, vi } from 'vitest'
import { createApiClient } from './apiClient'

describe('createApiClient', () => {
    it('returns typed healthy payload from GET /health', async () => {
        const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
            new Response(
                JSON.stringify({
                    status: 'ok',
                    database: 'ok',
                    timestamp: '2026-12-08T00:00:00.000Z',
                }),
                { status: 200, headers: { 'content-type': 'application/json' } },
            ),
        )

        const client = createApiClient({
            baseUrl: 'https://next.unwreck.dev',
            fetch: mockFetch,
        })

        const result = await client.GET('/health')

        expect(mockFetch).toHaveBeenCalledTimes(1)
        const request = mockFetch.mock.calls[0]?.[0] as Request
        expect(request.url).toBe('https://next.unwreck.dev/health')
        expect(result.data).toEqual({
            status: 'ok',
            database: 'ok',
            timestamp: '2026-12-08T00:00:00.000Z',
        })
        expect(result.error).toBeUndefined()
    })

    it('surfaces typed degraded error payload on 503', async () => {
        const mockFetch = vi.fn<typeof fetch>().mockResolvedValue(
            new Response(
                JSON.stringify({
                    status: 'degraded',
                    database: 'unreachable',
                    timestamp: '2026-12-08T00:00:00.000Z',
                }),
                { status: 503, headers: { 'content-type': 'application/json' } },
            ),
        )

        const client = createApiClient({
            baseUrl: 'https://next.unwreck.dev',
            fetch: mockFetch,
        })

        const result = await client.GET('/health')

        expect(result.response.status).toBe(503)
        expect(result.data).toBeUndefined()
        expect(result.error).toEqual({
            status: 'degraded',
            database: 'unreachable',
            timestamp: '2026-12-08T00:00:00.000Z',
        })
    })
})
