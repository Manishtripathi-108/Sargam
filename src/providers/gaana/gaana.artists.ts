import type { GaanaArtistResponse, GaanaArtistTrackResponse, GaanaEntityListResponse } from '../../types/gaana';
import { safeParseNumber } from '../../utils/common.utils';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { gaanaClient, gaanaV2Client } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';

async function resolveArtistId(idOrSeokey: string): Promise<string> {
    if (/^\d+$/.test(idOrSeokey)) {
        return idOrSeokey;
    }
    const details = await getById(idOrSeokey);
    return assertData(details.artist?.[0]?.artist_id, '[Gaana] Artist ID not found');
}

export async function getById(id: string) {
    const res = await gaanaClient.post<GaanaArtistResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.ARTIST.DETAILS,
            seokey: id,
        },
    });

    return assertData(
        res.data,
        '[Gaana] Artist not found',
        (d) => !Array.isArray(d.artist) || d.artist.length === 0 || !d.artist[0]?.artist_id
    );
}

export async function getByLink(link: string) {
    const seokey = extractId(link, 'gaana', 'artist');

    const res = await gaanaClient.post<GaanaArtistResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.ARTIST.DETAILS,
            seokey,
        },
    });

    return assertData(
        res.data,
        '[Gaana] Artist not found',
        (d) => !Array.isArray(d.artist) || d.artist.length === 0 || !d.artist[0]?.artist_id
    );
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

    const data = assertData(
        res.data,
        '[Gaana] Artist tracks not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );

    return createPaginatedResponse({
        items: data.entities,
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

    const data = assertData(
        res.data,
        '[Gaana] Artist albums not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );

    return createPaginatedResponse({
        items: data.entities,
        offset: safeOffset,
        limit: safeLimit,
        total: safeParseNumber(data.count),
        hasNext: !data.eof,
    });
}

export async function getSimilar({ id, limit = 10, offset = 0 }: PaginationInput) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const artistId = await resolveArtistId(id);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(`${GAANA_ROUTES.ARTIST.SIMILAR}/${artistId}`);
    const data = assertData(
        res.data,
        '[Gaana] Similar artists not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const entities = data.entities!;
    const paginated = entities.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: safeParseNumber(data.count) || entities.length,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getPlaylists({ id, limit = 10, offset = 0 }: PaginationInput) {
    const { page, limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const artistId = await resolveArtistId(id);

    const res = await gaanaClient.post<GaanaEntityListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.ARTIST.PLAYLISTS,
            id: artistId,
            page: page - 1,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Artist playlists not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const items = data.entities!;

    return createPaginatedResponse({
        items,
        total: safeParseNumber(data.count) || items.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: !data.eof,
    });
}

export async function getRadio(_params: PaginationInput): Promise<never> {
    throw new AppError('[Gaana] Artist radio is not supported by this provider', 501);
}
