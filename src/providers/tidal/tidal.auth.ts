import { AppError } from '../../utils/error.utils';
import TIDAL_ROUTES from './tidal.routes';
import axios, { type AxiosError } from 'axios';

let cachedToken: { accessToken: string; expiresAt: number } | null = null;
let refreshPromise: Promise<string> | null = null;

const TOKEN_REFRESH_BUFFER_MS = 5 * 60 * 1000;

const getConfig = () => {
    const clientId = process.env.TIDAL_CLIENT_ID;
    const clientSecret = process.env.TIDAL_CLIENT_SECRET;

    if (!clientId || !clientSecret) {
        throw new AppError('[Tidal] Missing TIDAL_CLIENT_ID or TIDAL_CLIENT_SECRET environment configuration', 503);
    }

    return { clientId, clientSecret };
};

export function resetToken(): void {
    cachedToken = null;
}

async function fetchAccessToken(): Promise<string> {
    const { clientId, clientSecret } = getConfig();
    const now = Date.now();

    try {
        const response = await axios.post(TIDAL_ROUTES.AUTH, 'grant_type=client_credentials', {
            timeout: 10_000,
            headers: {
                'Content-Type': 'application/x-www-form-urlencoded',
            },
            auth: {
                username: clientId,
                password: clientSecret,
            },
        });

        const { access_token, expires_in } = response.data as {
            access_token: string;
            expires_in: number;
            token_type: string;
        };

        cachedToken = {
            accessToken: access_token,
            expiresAt: now + expires_in * 1000,
        };

        return access_token;
    } catch (err: unknown) {
        resetToken();
        const axiosErr = err as AxiosError<{
            error?: string;
            error_description?: string;
            userMessage?: string;
        }>;
        const details =
            axiosErr.response?.data?.error_description ||
            axiosErr.response?.data?.userMessage ||
            axiosErr.response?.data?.error ||
            axiosErr.message;

        throw new AppError(
            `[Tidal] Authentication failed: ${details}. Please verify TIDAL_CLIENT_ID and TIDAL_CLIENT_SECRET in your .env file`,
            401
        );
    }
}

export async function getAccessToken(): Promise<string> {
    const now = Date.now();

    if (cachedToken && cachedToken.expiresAt > now + TOKEN_REFRESH_BUFFER_MS) {
        return cachedToken.accessToken;
    }

    // Deduplicate concurrent token refreshes to prevent auth stampede
    if (!refreshPromise) {
        refreshPromise = fetchAccessToken().finally(() => {
            refreshPromise = null;
        });
    }

    return refreshPromise;
}
