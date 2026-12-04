import type { GaanaAlbumResponse } from '../../types/gaana';
import { assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { gaanaClient } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';

export async function getById(id: string) {
    const res = await gaanaClient.post<GaanaAlbumResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.ALBUM.DETAILS,
            seokey: id,
        },
    });

    return assertData(res.data, '[Gaana] Album not found', (d) => !d.album?.album_id);
}

export async function getByLink(link: string) {
    const seokey = extractId(link, 'gaana', 'album');
    return getById(seokey);
}

export async function getSongs({ id, limit, offset }: PaginationInput) {
    const album = await getById(id);
    const tracks = assertData(album.tracks, '[Gaana] Album tracks not found');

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

export async function getSuggestions({ id, limit = 10, offset = 0 }: PaginationInput) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    let albumId = id;
    if (!/^\d+$/.test(id)) {
        const albumDetails = await getById(id);
        albumId = assertData(albumDetails.album?.album_id, '[Gaana] Album ID not found for suggestions');
    }

    const res = await gaanaClient.post<{ album?: Record<string, unknown>[]; count?: number }>('/', null, {
        params: {
            type: GAANA_ROUTES.ALBUM_EXTRA.SIMILAR,
            id: albumId,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Suggested albums not found',
        (d) => !Array.isArray(d.album) || d.album.length === 0
    );
    const albums = data.album!;
    const paginated = albums.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: albums.length,
        offset: safeOffset,
        limit: safeLimit,
    });
}
