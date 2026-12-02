import { Configuration } from '../helpers/configuration.js'
import { Reporter } from '../helpers/reporter.js'

export interface ApiResponse<T = unknown> {
    status: number
    headers: Headers
    body: T
    durationMs: number
}

/**
 * Small HTTP client on top of Node's built-in fetch. Every call is a report step, and the request and
 * response are attached, so a failed API test shows exactly what was sent and what came back.
 * Used by API tests and by UI tests to create or clean up data without going through the UI.
 */
export class ApiClient {
    constructor(
        private readonly baseUrl = Configuration.apiBaseUrl(),
        private readonly defaultHeaders: Record<string, string> = { Accept: 'application/json' },
    ) {}

    get<T>(path: string): Promise<ApiResponse<T>> {
        return this.send<T>('GET', path)
    }

    post<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
        return this.send<T>('POST', path, body)
    }

    put<T>(path: string, body: unknown): Promise<ApiResponse<T>> {
        return this.send<T>('PUT', path, body)
    }

    delete<T>(path: string): Promise<ApiResponse<T>> {
        return this.send<T>('DELETE', path)
    }

    private async send<T>(method: string, path: string, body?: unknown): Promise<ApiResponse<T>> {
        const url = new URL(path, this.baseUrl).toString()
        return Reporter.step(`${method} ${url}`, async () => {
            const headers: Record<string, string> = { ...this.defaultHeaders }
            if (body !== undefined) {
                headers['Content-Type'] = 'application/json'
                Reporter.attachJson('Request body', body)
            }
            const started = performance.now()
            const response = await fetch(url, {
                method,
                headers,
                body: body === undefined ? undefined : JSON.stringify(body),
                signal: AbortSignal.timeout(Configuration.timeoutMs()),
            })
            const durationMs = Math.round(performance.now() - started)
            const text = await response.text()
            const parsed = parseJson(text)
            Reporter.attachText('Response', `HTTP ${response.status} in ${durationMs} ms\n\n${text}`)
            return { status: response.status, headers: response.headers, body: parsed as T, durationMs }
        })
    }
}

function parseJson(text: string): unknown {
    if (text === '') {
        return undefined
    }
    try {
        return JSON.parse(text)
    } catch {
        return text
    }
}
