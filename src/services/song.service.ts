import { resolveProvider, type PaginationInput, type ServiceOptions } from '../providers';
import type { SongStreamResponse, SongStreamsResponse, StreamQuality } from '../types/core/song.model';
import { executeProvider } from '../utils/error.utils';

export const getSongById = (id: string, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getById(id), 'Failed to fetch song');

export const getSongsByIds = (ids: string | string[], opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getByIds(ids), 'Failed to fetch songs');

export const getSongByLink = (link: string, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getByLink(link), 'Failed to fetch song');

export const getSongSuggestions = (id: string, limit: number, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getSuggestions(id, limit), 'Failed to fetch suggestions');

export const getRelatedSongs = (params: PaginationInput & { by?: 'artist' | 'actor'; opts: ServiceOptions }) =>
    executeProvider(() => resolveProvider(params.opts).songs.getRelated(params), 'Failed to fetch related songs');

export const getSongStream = async (
    id: string,
    quality: StreamQuality | undefined,
    opts: ServiceOptions
): Promise<SongStreamResponse> => {
    const stream = await executeProvider(
        () => resolveProvider(opts).songs.getStreamUrl(id, quality),
        'Failed to fetch stream URL'
    );

    return {
        provider: opts.provider,
        song_id: id,
        requested_quality: quality ?? null,
        stream,
    };
};

export const getSongStreams = async (id: string, opts: ServiceOptions): Promise<SongStreamsResponse> => {
    const streams = await executeProvider(
        () => resolveProvider(opts).songs.getStreams(id),
        'Failed to fetch stream URLs'
    );

    return {
        provider: opts.provider,
        song_id: id,
        streams,
    };
};

export const getSongLyrics = (id: string, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getLyrics(id), 'Failed to fetch lyrics');
