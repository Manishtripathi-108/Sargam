import type { BrowseEntityType } from '../../types/core/browse.model';
import type { GaanaAlbumListResponse, GaanaEntityListResponse, GaanaGenreListResponse } from '../../types/gaana';
import { safeParseNumber } from '../../utils/common.utils';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { gaanaClient, gaanaV2Client } from './gaana.client';
import GAANA_ROUTES from './gaana.routes';

export async function getTrending({
    language,
    limit = 20,
    offset = 0,
}: {
    type?: BrowseEntityType;
    language?: string;
    limit?: number;
    offset?: number;
}) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaClient.post<GaanaEntityListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.TRENDING.SONGS,
        },
        headers: language ? { Cookie: `__ul=${language};` } : undefined,
    });

    const data = assertData(
        res.data,
        '[Gaana] Trending songs not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const entities = data.entities!;
    const paginated = entities.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: safeParseNumber(data.count) || entities.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: !data.eof && safeOffset + paginated.length < entities.length,
    });
}

export async function getCharts({ limit = 20, offset = 0 }: { limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(GAANA_ROUTES.PLAYLIST.CHARTS, {
        params: {
            view: 'all',
            limit: `${safeOffset},${safeLimit}`,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Charts not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const entities = data.entities!;

    return createPaginatedResponse({
        items: entities,
        total: safeParseNumber(data.count) || entities.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: !data.eof,
    });
}

export async function getNewReleases({
    language = 'Hindi',
    limit = 20,
    offset = 0,
}: {
    language?: string;
    limit?: number;
    offset?: number;
}) {
    const { page, limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaClient.post<GaanaEntityListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.BROWSE.NEW_RELEASES,
            page: page - 1,
            language,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] New releases not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const entities = data.entities!;
    const paginated = entities.slice(0, safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: safeParseNumber(data.count) || entities.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: !data.eof,
    });
}

export async function getAlbums({
    language = 'hindi',
    limit = 20,
    offset = 0,
}: {
    language?: string;
    limit?: number;
    offset?: number;
}) {
    const { page, limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaClient.post<GaanaAlbumListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.BROWSE.ALBUMS,
            language: language.toLowerCase(),
            page: page - 1,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Albums not found',
        (d) => !Array.isArray(d.album) || d.album.length === 0
    );
    const albums = data.album!;
    const paginated = albums.slice(0, safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: data.count ?? albums.length,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getGenres({ limit = 50, offset = 0 }: { limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaClient.post<GaanaGenreListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.BROWSE.GENRES,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Genres not found',
        (d) => !Array.isArray(d.genre) || d.genre.length === 0
    );
    const genres = data.genre!;
    const paginated = genres.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: genres.length,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getStations({ limit = 20, offset = 0 }: { limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(GAANA_ROUTES.BROWSE.RADIO);
    const data = assertData(
        res.data,
        '[Gaana] Radio stations not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const entities = data.entities!;
    const paginated = entities.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: safeParseNumber(data.count) || entities.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: !data.eof && safeOffset + paginated.length < entities.length,
    });
}

export async function getModules() {
    const [trending, charts, newReleases, genres] = await Promise.all([
        getTrending({ limit: 10, offset: 0 }).catch(() => null),
        getCharts({ limit: 10, offset: 0 }).catch(() => null),
        getNewReleases({ limit: 10, offset: 0 }).catch(() => null),
        getGenres({ limit: 20, offset: 0 }).catch(() => null),
    ]);

    return {
        trending: trending?.items ?? [],
        charts: charts?.items ?? [],
        new_releases: newReleases?.items ?? [],
        genres: genres?.items ?? [],
    };
}

/* ------------------------- Not Supported functions ------------------------ */

export async function getFeaturedPlaylists(): Promise<never> {
    throw new AppError('[Gaana] Featured playlists are not separated from charts; use /api/browse/charts', 501);
}

export async function getAlbumsByYear(): Promise<never> {
    throw new AppError('[Gaana] Top albums by year is not supported by this provider', 501);
}

export async function getGenreById(): Promise<never> {
    throw new AppError('[Gaana] Genre details are not supported by this provider', 501);
}

export async function getMoods(): Promise<never> {
    throw new AppError('[Gaana] Moods are not supported by this provider', 501);
}

export async function getStationSongs(): Promise<never> {
    throw new AppError('[Gaana] Station tracks are not supported by this provider', 501);
}

export async function getTopSearches(): Promise<never> {
    throw new AppError('[Gaana] Top searches are not supported by this provider', 501);
}

export async function getTopShows(): Promise<never> {
    throw new AppError('[Gaana] Top shows are not supported by this provider', 501);
}
