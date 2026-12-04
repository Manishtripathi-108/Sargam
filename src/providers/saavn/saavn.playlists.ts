import type { Paginated } from '../../types/core/pagination.model';
import type { Playlist, PlaylistBase } from '../../types/core/playlist.model';
import type { Song } from '../../types/core/song.model';
import type { SaavnFeaturedPlaylistItem, SaavnPlaylistResponse } from '../../types/saavn';
import { assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { saavnClient } from './saavn.client';
import { mapPlaylist, mapPlaylistBase } from './saavn.mapper';
import SAAVN_ROUTES from './saavn.routes';

export async function getById(id: string, limit = 100, offset = 0): Promise<Playlist> {
    const { page, limit: safeLimit } = normalizePagination(limit, offset);

    const res = await saavnClient.get<SaavnPlaylistResponse>('/', {
        params: {
            listid: id,
            p: page,
            n: safeLimit,
            __call: SAAVN_ROUTES.PLAYLIST.DETAILS,
        },
    });

    return mapPlaylist(assertData(res.data, '[Saavn] Playlist not found', (d) => !d.id?.trim() || !d.title?.trim()));
}

export async function getByLink(link: string, limit = 100, offset = 0): Promise<Playlist> {
    const token = extractId(link, 'saavn', 'playlist');
    const { page, limit: safeLimit } = normalizePagination(limit, offset);

    const res = await saavnClient.get<SaavnPlaylistResponse>('/', {
        params: {
            token,
            type: 'playlist',
            p: page,
            n: safeLimit,
            __call: SAAVN_ROUTES.PLAYLIST.LINK,
        },
    });

    return mapPlaylist(assertData(res.data, '[Saavn] Playlist not found', (d) => !d.id?.trim() || !d.title?.trim()));
}

export async function getSongs({
    id,
    limit,
    offset,
}: {
    id: string;
    limit?: number;
    offset?: number;
}): Promise<Paginated<Song>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const playlist = await getById(id, safeLimit, safeOffset);
    const songs = assertData(playlist.songs, '[Saavn] Playlist songs not found');

    return createPaginatedResponse({
        items: songs,
        total: playlist.total_songs || songs.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: safeOffset + songs.length < (playlist.total_songs || songs.length),
    });
}

export async function getSuggestions({
    id,
    limit = 10,
    offset = 0,
}: PaginationInput): Promise<Paginated<PlaylistBase>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await saavnClient.get<SaavnFeaturedPlaylistItem[]>('/', {
        params: {
            listid: id,
            __call: SAAVN_ROUTES.PLAYLIST.SUGGESTIONS,
        },
    });

    const items = assertData(res.data, '[Saavn] Playlist suggestions not found').map(mapPlaylistBase);
    const paginated = items.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: items.length,
        offset: safeOffset,
        limit: safeLimit,
    });
}
