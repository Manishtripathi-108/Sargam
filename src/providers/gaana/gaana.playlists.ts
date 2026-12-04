import type { GaanaPlaylistResponse } from '../../types/gaana';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { gaanaClient } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';

export async function getById(id: string, limit = 100, offset = 0) {
    const { page, limit: safeLimit } = normalizePagination(limit, offset);

    const res = await gaanaClient.post<GaanaPlaylistResponse>('/', null, {
        params: {
            seokey: id,
            page: page - 1,
            limit: safeLimit,
            type: GAANA_ROUTES.PLAYLIST.DETAILS,
        },
    });

    return assertData(res.data, '[Gaana] Playlist not found', (d) => !d.playlist?.playlist_id);
}

export async function getByLink(link: string, limit = 100, offset = 0) {
    const seokey = extractId(link, 'gaana', 'playlist');
    return getById(seokey, limit, offset);
}

export async function getSongs({ id, limit, offset }: { id: string; limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const playlist = await getById(id, safeLimit, safeOffset);
    const tracks = assertData(playlist.tracks, '[Gaana] Playlist tracks not found');
    const paginated = tracks.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: tracks.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: safeOffset + paginated.length < tracks.length,
    });
}

export async function getSuggestions(_params: PaginationInput): Promise<never> {
    throw new AppError('[Gaana] Playlist suggestions are not supported by this provider', 501);
}
