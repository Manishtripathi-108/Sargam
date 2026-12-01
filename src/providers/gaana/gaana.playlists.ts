import type { GaanaPlaylistResponse } from '../../types/gaana';
import { assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import { gaanaClient } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';
import { sanitizeGaanaPlaylistResponse, sanitizeGaanaTracks } from './gaana.sanitizer';

async function fetchRawPlaylist(id: string, limit = 100, offset = 0): Promise<GaanaPlaylistResponse> {
    const { page, limit: safeLimit } = normalizePagination(limit, offset);

    const res = await gaanaClient.post<GaanaPlaylistResponse>('/', null, {
        params: {
            seokey: id,
            page: page - 1,
            limit: safeLimit,
            type: GAANA_ROUTES.PLAYLIST.DETAILS,
        },
    });

    return assertData(res.data, '[Gaana] Playlist not found');
}

export async function getById(id: string, limit = 100, offset = 0) {
    const raw = await fetchRawPlaylist(id, limit, offset);
    return sanitizeGaanaPlaylistResponse(raw);
}

export async function getByLink(link: string, limit = 100, offset = 0) {
    const seokey = extractId(link, 'gaana', 'playlist');
    return getById(seokey, limit, offset);
}

export async function getSongs({ id, limit, offset }: { id: string; limit?: number; offset?: number }) {
    const playlist = await fetchRawPlaylist(id, limit ?? 100, offset ?? 0);
    const tracks = sanitizeGaanaTracks(playlist.tracks);

    if (limit === undefined) {
        return createPaginatedResponse({
            items: tracks,
            total: tracks.length,
            offset: 0,
            limit: tracks.length,
            hasNext: false,
        });
    }

    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const paginated = tracks.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: tracks.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: safeOffset + paginated.length < tracks.length,
    });
}
