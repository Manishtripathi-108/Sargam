import type { Song, SongAudio, SongAudioQuality, SongLyrics, SongStream } from '../../types/core/song.model';
import type { SaavnLyrics, SaavnSongResponse, SaavnSongSuggestionResponse } from '../../types/saavn';
import { AppError, assertData } from '../../utils/error.utils';
import { extractId } from '../../utils/url.utils';
import { saavnClient } from './saavn.client';
import { mapSong } from './saavn.mapper';
import SAAVN_ROUTES from './saavn.routes';

const pickAudioUrl = (audio: SongAudio, quality: SongAudioQuality): string | null => {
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

export async function getById(id: string): Promise<Song> {
    const res = await saavnClient.get<{ songs: SaavnSongResponse[] }>('/', {
        params: {
            pids: id,
            __call: SAAVN_ROUTES.SONG.ID,
        },
    });

    return assertData(
        res.data?.songs,
        '[Saavn] Song not found',
        () => !res.data?.songs || res.data.songs.length === 0
    ).map(mapSong)[0];
}

export async function getByIds(ids: string | string[]): Promise<Song[]> {
    const pids = Array.isArray(ids) ? ids.join(',') : ids;

    const res = await saavnClient.get<{ songs: SaavnSongResponse[] }>('/', {
        params: {
            pids,
            __call: SAAVN_ROUTES.SONG.ID,
        },
    });

    return assertData(
        res.data?.songs,
        '[Saavn] Song not found',
        () => !res.data?.songs || res.data.songs.length === 0
    ).map(mapSong);
}

export async function getByLink(link: string): Promise<Song> {
    const token = extractId(link, 'saavn', 'song');

    const res = await saavnClient.get<{ songs: SaavnSongResponse[] }>('/', {
        params: {
            token,
            type: 'song',
            __call: SAAVN_ROUTES.SONG.LINK,
        },
    });

    return mapSong(
        assertData(res.data?.songs, '[Saavn] Song not found', () => !res.data?.songs || res.data.songs.length === 0)[0]
    );
}

export async function getStation(songId: string): Promise<string> {
    const encoded = JSON.stringify([encodeURIComponent(songId)]);

    const res = await saavnClient.get<{ stationid: string }>('/', {
        params: {
            entity_id: encoded,
            entity_type: 'queue',
            ctx: 'android',
            __call: SAAVN_ROUTES.SONG.STATION,
        },
    });

    const stationId = res.data?.stationid;
    if (!stationId) {
        throw new AppError('[Saavn] Failed to create song station', 502);
    }

    return stationId;
}

export async function getSuggestions(id: string, limit = 10): Promise<Song[]> {
    const stationId = await getStation(id);

    const res = await saavnClient.get<SaavnSongSuggestionResponse>('/', {
        params: {
            stationid: stationId,
            k: limit,
            ctx: 'android',
            __call: SAAVN_ROUTES.SONG.SUGGESTIONS,
        },
    });

    const data = assertData(res.data, '[Saavn] No suggestions found');

    return Object.values(data)
        .map((entry) => {
            if (typeof entry === 'object' && entry.song) {
                return mapSong(entry.song);
            }
            return null;
        })
        .filter((s): s is Song => s !== null)
        .slice(0, limit);
}

export async function getStreamUrl(id: string, quality: SongAudioQuality = 'high'): Promise<SongStream> {
    const song = await getById(id);
    if (!song.audio) {
        throw new AppError('[Saavn] Stream audio URLs unavailable for this song', 404);
    }

    return {
        url: pickAudioUrl(song.audio, quality),
        urls: song.audio,
        quality,
        source: 'saavn',
    };
}

export async function getLyrics(songId: string): Promise<SongLyrics> {
    const res = await saavnClient.get<SaavnLyrics>('/', {
        params: {
            lyrics_id: songId,
            __call: SAAVN_ROUTES.SONG.LYRICS,
        },
    });

    const lyrics = assertData(res.data?.lyrics, '[Saavn] Lyrics not found');
    return {
        lyrics,
        source: 'saavn',
    };
}
