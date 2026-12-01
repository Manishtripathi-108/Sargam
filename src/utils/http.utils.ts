import { getBrowserHeaders } from '../constants/user-agents.constants';
import axios, {
    type AxiosInstance,
    type AxiosResponse,
    type InternalAxiosRequestConfig,
    type RawAxiosRequestHeaders,
} from 'axios';

const DEFAULT_TIMEOUT_MS = 10_000;

export type HttpClientOptions = {
    /** Base URL for all requests made by this client */
    baseURL: string;
    /** Request timeout in milliseconds (default: 10,000 ms) */
    timeout?: number;
    /** Default headers applied to every request */
    headers?: RawAxiosRequestHeaders;
    /** Default query parameters merged into every request */
    params?: Record<string, unknown>;
    /**
     * Whether to inject randomized browser headers (User-Agent, Accept-Language, Sec-CH-UA, etc.)
     * on every outgoing request without overwriting explicit client or request headers.
     * @default true
     */
    browserHeaders?: boolean;
    /**
     * Optional dynamic request hook invoked on each request to inject dynamic headers or params
     * (e.g., auth tokens, app IDs, region codes).
     */
    onRequest?: (
        config: InternalAxiosRequestConfig
    ) => InternalAxiosRequestConfig | void | Promise<InternalAxiosRequestConfig | void>;
    /**
     * Optional response hook invoked on each fulfilled response to inspect, log,
     * validate, or transform the `AxiosResponse`.
     */
    onResponse?: (response: AxiosResponse) => AxiosResponse | void | Promise<AxiosResponse | void>;
    /**
     * Optional response error interceptor to transform or normalize upstream errors.
     */
    onResponseError?: (error: unknown) => unknown;
};

/**
 * Safely merges default query parameters onto an outgoing Axios request config
 * without overwriting explicit per-request parameters.
 *
 * @param config - The outgoing Axios request config.
 * @param defaults - Default query parameter key-value pairs to apply when absent.
 *
 * @example
 * ```ts
 * mergeRequestParams(config, { countryCode: 'US' });
 * ```
 */
export function mergeRequestParams(config: InternalAxiosRequestConfig, defaults: Record<string, unknown>): void {
    const currentParams = (config.params as Record<string, unknown> | undefined) ?? {};
    config.params = {
        ...defaults,
        ...currentParams,
    };
}

/**
 * Creates a pre-configured Axios client with default timeout, shared browser-header rotation,
 * and optional request/response hooks.
 *
 * @param options - Configuration for the HTTP client.
 * @returns A configured `AxiosInstance`.
 *
 * @example
 * ```ts
 * export const gaanaClient = createHttpClient({
 *     baseURL: GAANA_ROUTES.BASE,
 *     headers: { Origin: 'https://gaana.com', Referer: 'https://gaana.com/' },
 *     params: { country: 'IN' },
 * });
 * ```
 */
export function createHttpClient({
    baseURL,
    timeout = DEFAULT_TIMEOUT_MS,
    headers,
    params,
    browserHeaders = true,
    onRequest,
    onResponse,
    onResponseError,
}: HttpClientOptions): AxiosInstance {
    const client = axios.create({
        baseURL,
        timeout,
        headers,
        params,
    });

    if (browserHeaders || onRequest) {
        client.interceptors.request.use(async (config) => {
            const activeConfig = (await onRequest?.(config)) ?? config;

            if (browserHeaders) {
                const generated = getBrowserHeaders();
                for (const [key, value] of Object.entries(generated)) {
                    if (value !== undefined) {
                        // Preserve any explicit client/request header (e.g., Accept, Authorization)
                        activeConfig.headers.set(key, value, false);
                    }
                }
            }

            return activeConfig;
        });
    }

    if (onResponse || onResponseError) {
        client.interceptors.response.use(
            onResponse ? async (response) => (await onResponse(response)) ?? response : (response) => response,
            onResponseError
        );
    }

    return client;
}
