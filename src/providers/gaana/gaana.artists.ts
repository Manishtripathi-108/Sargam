import type { GaanaArtistResponse, GaanaArtistTrackResponse } from '../../types/gaana';
import { safeParseNumber } from '../../utils/common.utils';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { gaanaClient } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';
import { sanitizeGaanaArtistEntities } from './gaana.sanitizer';

export async function getById(id: string) {
    const res = await gaanaClient.post<GaanaArtistResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.ARTIST.DETAILS,
            seokey: id,
        },
    });

    return assertData(res.data, '[Gaana] Artist not found');
}

export async function getByLink(link: string) {
    const seokey = extractId(link, 'gaana', 'artist');

    const res = await gaanaClient.post<GaanaArtistResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.ARTIST.DETAILS,
            seokey,
        },
    });

    return assertData(res.data, '[Gaana] Artist not found');
}

export async function getSongs({
    id,
    limit,
    offset,
    sortBy = 'popularity',
    sortOrder = 'desc',
}: PaginationInput & {
    sortBy?: string;
    sortOrder?: string;
}) {
    const fetchLimit = limit ?? 10;
    const { page, limit: safeLimit, offset: safeOffset } = normalizePagination(fetchLimit, offset);

    const res = await gaanaClient.post<GaanaArtistTrackResponse>('/', null, {
        params: {
            id,
            page: page - 1,
            sortBy,
            order: sortOrder === 'asc' ? '0' : '1',
            type: GAANA_ROUTES.ARTIST.TRACKS,
        },
    });

    const data = assertData(res.data, '[Gaana] Artist tracks not found');

    return createPaginatedResponse({
        items: sanitizeGaanaArtistEntities(data.entities),
        offset: safeOffset,
        limit: safeLimit,
        total: safeParseNumber(data.count),
        hasNext: !data.eof,
    });
}

export async function getAlbums({
    id,
    limit,
    offset,
    sortBy = 'popularity',
    sortOrder = 'desc',
}: PaginationInput & {
    sortBy?: string;
    sortOrder?: string;
}) {
    const fetchLimit = limit ?? 10;
    const { page, limit: safeLimit, offset: safeOffset } = normalizePagination(fetchLimit, offset);
    // Todo: GAANA has different sort by options for albums, need to map accordingly (release-date and popularity)

    const res = await gaanaClient.post<GaanaArtistTrackResponse>('/', null, {
        params: {
            id,
            page: page - 1,
            sortBy,
            order: sortOrder === 'asc' ? '0' : '1',
            type: GAANA_ROUTES.ARTIST.ALBUMS,
        },
    });

    const data = assertData(res.data, '[Gaana] Artist albums not found');

    return createPaginatedResponse({
        items: data.entities ?? [],
        offset: safeOffset,
        limit: safeLimit,
        total: safeParseNumber(data.count),
        hasNext: !data.eof,
    });
}

export async function getSimilar(_params: PaginationInput): Promise<never> {
    throw new AppError('[Gaana] Similar artists are not supported by this provider', 501);
}
