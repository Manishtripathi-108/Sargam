import type { SongAudio, SongAudioQuality, SongLyrics, SongStream } from '../../types/core/song.model';
import type { GaanaSongLyricsResponse, GaanaSongResponse } from '../../types/gaana';
import { decryptAudio } from '../../utils/decrypt.utils';
import { AppError, assertData } from '../../utils/error.utils';
import { extractId } from '../../utils/url.utils';
import { gaanaClient } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';

const pickGaanaAudioUrl = (audio: SongAudio, quality: SongAudioQuality): string | null => {
    switch (quality) {
        case 'very_low':
            return audio.very_low ?? audio.low ?? audio.medium ?? audio.high ?? null;
        case 'low':
            return audio.low ?? audio.very_low ?? audio.medium ?? audio.high ?? null;
        case 'medium':
            return audio.medium ?? audio.low ?? audio.high ?? audio.very_low ?? null;
        case 'high':
        case 'lossless':
        case 'hi_res':
        default:
            return audio.high ?? audio.medium ?? audio.low ?? audio.very_low ?? null;
    }
};

export async function getById(seokey: string) {
    const res = await gaanaClient.post<GaanaSongResponse>('/', null, {
        params: {
            seokey,
            type: GAANA_ROUTES.SONG.DETAILS,
        },
    });

    return assertData(res.data, '[Gaana] Song not found');
}

export async function getByIds(ids: string | string[]): Promise<GaanaSongResponse[]> {
    const seokey = Array.isArray(ids) ? ids.join(',') : ids;

    const res = await gaanaClient.post<GaanaSongResponse>('/', null, {
        params: {
            seokey,
            type: GAANA_ROUTES.SONG.DETAILS,
        },
    });

    const data = assertData(res.data, '[Gaana] Song not found');
    return [data];
}

export async function getByLink(link: string) {
    const seokey = extractId(link, 'gaana', 'song');
    return getById(seokey);
}

export async function getSuggestions(seokey: string, limit = 10) {
    const res = await gaanaClient.post<Record<string, unknown>>('/', null, {
        params: {
            seokey,
            limit,
            type: GAANA_ROUTES.SONG.SIMILAR,
        },
    });

    return assertData(res.data, '[Gaana] No suggestions found');
}

export async function getStreamUrl(seokey: string, quality: SongAudioQuality = 'high'): Promise<SongStream> {
    const data = await getById(seokey);
    const track = data.tracks?.[0];
    const encrypted = track?.urls?.high?.message ?? track?.urls?.medium?.message ?? track?.urls?.auto?.message;

    if (!encrypted) {
        throw new AppError('[Gaana] Stream audio URLs unavailable for this song', 404);
    }

    const urls = decryptAudio('gaana', encrypted);
    return {
        url: pickGaanaAudioUrl(urls, quality),
        urls,
        quality,
        source: 'gaana',
    };
}

export async function getLyrics(seokey: string): Promise<SongLyrics> {
    const res = await gaanaClient.post<GaanaSongLyricsResponse>('/', null, {
        params: {
            seokey,
            type: GAANA_ROUTES.SONG.LYRICS,
        },
    });

    const data = assertData(res.data, '[Gaana] Lyrics not found');
    const lyrics = assertData(data.lyrics_html, '[Gaana] Lyrics not found');

    return {
        lyrics,
        source: 'gaana',
    };
}
