import type { SongLyrics, StreamItem, StreamQuality } from '../../types/core/song.model';
import type { GaanaSongLyricsResponse, GaanaSongResponse } from '../../types/gaana';
import { decryptAudio } from '../../utils/decrypt.utils';
import { AppError, assertData } from '../../utils/error.utils';
import { buildStreamItemsFromAudio, selectPreferredStream } from '../../utils/stream.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { getSongs as getArtistSongs } from './gaana.artists';
import { gaanaClient } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';

const GAANA_BITRATES: Record<'very_low' | 'low' | 'medium' | 'high', number> = {
    very_low: 16,
    low: 64,
    medium: 128,
    high: 320,
};

export async function getById(seokey: string) {
    const res = await gaanaClient.post<GaanaSongResponse>('/', null, {
        params: {
            seokey,
            type: GAANA_ROUTES.SONG.DETAILS,
        },
    });

    return assertData(
        res.data,
        '[Gaana] Song not found',
        (d) => !Array.isArray(d.tracks) || d.tracks.length === 0 || !d.tracks[0]?.track_id
    );
}

export async function getByIds(ids: string | string[]) {
    const seokey = Array.isArray(ids) ? ids.join(',') : ids;
    const data = await getById(seokey);
    return [data];
}

export async function getByLink(link: string) {
    const seokey = extractId(link, 'gaana', 'song');
    return getById(seokey);
}

export async function getSuggestions(seokey: string, limit = 10) {
    const res = await gaanaClient.post<{ tracks?: unknown[] }>('/', null, {
        params: {
            seokey,
            limit,
            type: GAANA_ROUTES.SONG.SIMILAR,
        },
    });

    return assertData(
        res.data,
        '[Gaana] No suggestions found',
        (d) => !Array.isArray(d.tracks) || d.tracks.length === 0
    );
}

export async function getStreams(seokey: string): Promise<StreamItem[]> {
    const data = await getById(seokey);
    const track = data.tracks?.[0];
    const encrypted = track?.urls?.high?.message ?? track?.urls?.medium?.message ?? track?.urls?.auto?.message;

    if (!encrypted) {
        throw new AppError('[Gaana] Stream audio URLs unavailable for this song', 404);
    }

    const audio = decryptAudio('gaana', encrypted);
    const streams = buildStreamItemsFromAudio({
        audio,
        bitrates: GAANA_BITRATES,
        mimeType: 'audio/mp4',
        source: 'gaana',
    });

    if (streams.length === 0) {
        throw new AppError('[Gaana] Stream audio URLs unavailable for this song', 404);
    }

    return streams;
}

export async function getStreamUrl(seokey: string, quality: StreamQuality = 'high'): Promise<StreamItem> {
    const streams = await getStreams(seokey);
    const selected = selectPreferredStream(streams, quality);

    if (!selected) {
        throw new AppError('[Gaana] Stream audio URLs unavailable for this song', 404);
    }

    return selected;
}

export async function getRelated({
    id,
    by = 'artist',
    limit = 10,
    offset = 0,
}: PaginationInput & { by?: 'artist' | 'actor' }) {
    if (by === 'actor') {
        throw new AppError('[Gaana] Actor-based related songs are not supported by this provider', 501);
    }

    const data = await getById(id);
    const artistId = data.tracks?.[0]?.artist?.[0]?.artist_id;
    if (!artistId) {
        throw new AppError('[Gaana] No primary artist found for related songs', 404);
    }

    return getArtistSongs({ id: artistId, limit, offset });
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
