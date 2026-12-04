import type { SongAudio } from '../types/core/song.model';
import type { Provider } from '../validators/common.validators';
import { AppError } from './error.utils';
import { upgradeToHttps } from './url.utils';
import crypto from 'node:crypto';

const resolveDecryptionKey = (
    envVarName: 'GAANA_DECRYPTION_KEY' | 'SAAVN_DECRYPTION_KEY',
    expectedBytes: number,
    providerLabel: string
): Buffer => {
    const raw = process.env[envVarName]?.trim();
    if (!raw) {
        throw new AppError(`[${providerLabel}] Missing ${envVarName} environment variable`, 500);
    }

    const utf8Key = Buffer.from(raw, 'utf8');
    if (utf8Key.length === expectedBytes) {
        return utf8Key;
    }

    if (/^[A-Za-z0-9+/=]+$/.test(raw)) {
        const base64Key = Buffer.from(raw, 'base64');
        if (base64Key.length === expectedBytes) {
            return base64Key;
        }
    }

    throw new AppError(
        `[${providerLabel}] Invalid ${envVarName}: expected ${expectedBytes}-byte UTF-8 or base64 key`,
        500
    );
};

type AudioQuality = readonly [string, string, string, string];

const GAANA_QUALITIES: AudioQuality = ['16.mp4', '64.mp4', '128.mp4', '320.mp4'];
const SAAVN_QUALITIES: AudioQuality = ['_12', '_96', '_160', '_320'];

const buildAudioUrls = (baseUrl: string, pattern: string | RegExp, qualities: AudioQuality): SongAudio => ({
    very_low: baseUrl.replace(pattern, qualities[0]),
    low: baseUrl.replace(pattern, qualities[1]),
    medium: baseUrl.replace(pattern, qualities[2]),
    high: baseUrl.replace(pattern, qualities[3]),
});

const GAANA_BITRATE_PATTERN = /(?:16|64|128|320|f)\.mp4/;

const decryptGaana = (encrypted: string): SongAudio => {
    const key = resolveDecryptionKey('GAANA_DECRYPTION_KEY', 16, 'Gaana');
    const trimmed = encrypted.trim();
    const ivPosition = Number(trimmed[0]);
    if (Number.isNaN(ivPosition)) {
        throw new AppError('[Gaana] Invalid IV position in encrypted string', 400);
    }

    try {
        const iv = Buffer.from(trimmed.slice(ivPosition, ivPosition + 16), 'utf8');
        const cipherText = Buffer.from(trimmed.slice(ivPosition + 16), 'base64');

        const decipher = crypto.createDecipheriv('aes-128-cbc', key, iv);
        const baseUrl = (decipher.update(cipherText, undefined, 'utf8') + decipher.final('utf8'))
            .replace(/\0+$/, '')
            .trim();

        return buildAudioUrls(baseUrl, GAANA_BITRATE_PATTERN, GAANA_QUALITIES);
    } catch {
        throw new AppError('[Gaana] Failed to decrypt audio URL', 500);
    }
};

const decryptSaavn = (encrypted: string): SongAudio => {
    const saavnKey = resolveDecryptionKey('SAAVN_DECRYPTION_KEY', 8, 'Saavn');
    // 3DES in ECB mode with 3 identical 8-byte keys is mathematically identical to single DES-ECB,
    // which is natively supported in OpenSSL 3.0+ without legacy crypto flags or third-party packages.
    const saavn3DesKey = Buffer.concat([saavnKey, saavnKey, saavnKey]);

    try {
        const decipher = crypto.createDecipheriv('des-ede3-ecb', saavn3DesKey, null);
        const cipherText = Buffer.from(encrypted, 'base64');
        const baseUrl = decipher.update(cipherText, undefined, 'utf8') + decipher.final('utf8');

        return buildAudioUrls(upgradeToHttps(baseUrl), '_96', SAAVN_QUALITIES);
    } catch {
        throw new AppError('[Saavn] Failed to decrypt audio URL', 500);
    }
};

export const decryptAudio = (provider: Provider, encrypted?: string): SongAudio => {
    if (!encrypted) {
        throw new AppError(`[${provider}] Encrypted string is required`, 400);
    }

    switch (provider) {
        case 'gaana':
            return decryptGaana(encrypted);
        case 'saavn':
            return decryptSaavn(encrypted);
        default:
            throw new AppError(`Unsupported provider: ${provider}`, 400);
    }
};
