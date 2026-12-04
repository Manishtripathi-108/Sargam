import type { Album } from '../../types/core/album.model';
import type {
    BrowseCategory,
    BrowseEntityType,
    BrowseModulesOverview,
    BrowseStation,
    TopSearchItem,
} from '../../types/core/browse.model';
import type { Paginated } from '../../types/core/pagination.model';
import type { PlaylistBase } from '../../types/core/playlist.model';
import type { Song } from '../../types/core/song.model';
import type {
    GaanaAlbumListResponse,
    GaanaEntityListResponse,
    GaanaFeaturedPlaylistsResponse,
    GaanaGenreListResponse,
} from '../../types/gaana';
import { safeParseNumber } from '../../utils/common.utils';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { gaanaApiClient, gaanaClient, gaanaV2Client } from './gaana.client';
import {
    mapAlbumBase,
    mapBrowseGenre,
    mapBrowseStation,
    mapEntityAlbumToAlbumBase,
    mapEntityPlaylistToPlaylistBase,
    mapEntityToTopSearchItem,
    mapEntityTrackToSong,
    mapPlaylistBase,
} from './gaana.mapper';
import GAANA_ROUTES from './gaana.routes';

const WEB_PAGE_SIZE = 40;

export async function getTrending({
    type = 'song',
    language,
    limit = 20,
    offset = 0,
}: {
    type?: BrowseEntityType;
    language?: string;
    limit?: number;
    offset?: number;
}): Promise<Paginated<Song>> {
    if (type !== 'song') {
        throw new AppError('[Gaana] Trending only supports songs; use /api/browse/albums or /api/browse/charts', 501);
    }

    if (language) {
        const res = await gaanaClient.post<GaanaEntityListResponse>('/', null, {
            params: {
                type: GAANA_ROUTES.WEB.TRENDING_SONGS,
            },
            headers: { Cookie: `__ul=${language};` },
        });

        const data = assertData(
            res.data,
            '[Gaana] Trending songs not found',
            (d) => !Array.isArray(d.entities) || d.entities.length === 0
        );
        const items = data.entities!.map(mapEntityTrackToSong);

        return createPaginatedResponse({
            items,
            total: safeParseNumber(data.count) || items.length,
            offset: 0,
            limit: items.length,
            hasNext: false,
        });
    }

    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const res = await gaanaV2Client.get<GaanaEntityListResponse>(GAANA_ROUTES.V2.BROWSE_TRENDING, {
        params: {
            limit: `${safeOffset},${safeLimit}`,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Trending songs not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const items = data.entities!.map(mapEntityTrackToSong);

    return createPaginatedResponse({
        items,
        total: items.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: items.length >= safeLimit,
    });
}

export async function getCharts({
    limit = 20,
    offset = 0,
}: {
    limit?: number;
    offset?: number;
}): Promise<Paginated<PlaylistBase>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(GAANA_ROUTES.V2.PLAYLIST_CHARTS, {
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
    const items = data.entities!.map(mapEntityPlaylistToPlaylistBase);
    const total = safeParseNumber(data.count) || items.length;

    return createPaginatedResponse({
        items,
        total,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: safeOffset + items.length < total,
    });
}

export async function getNewReleases({
    language,
    limit = 20,
    offset = 0,
}: {
    language?: string;
    limit?: number;
    offset?: number;
}): Promise<Paginated<Omit<Album, 'songs'> | Song>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    if (language) {
        const pageIndex = Math.floor(safeOffset / WEB_PAGE_SIZE);
        const res = await gaanaClient.post<GaanaEntityListResponse>('/', null, {
            params: {
                type: GAANA_ROUTES.WEB.NEW_RELEASES,
                page: pageIndex,
                language,
            },
        });

        const data = assertData(
            res.data,
            '[Gaana] New releases not found',
            (d) => !Array.isArray(d.entities) || d.entities.length === 0
        );

        const items = data.entities!.map((entity) =>
            entity.entity_type === 'TR' ? mapEntityTrackToSong(entity) : mapEntityAlbumToAlbumBase(entity)
        );

        return createPaginatedResponse({
            items,
            total: safeParseNumber(data.count) || items.length,
            offset: pageIndex * WEB_PAGE_SIZE,
            limit: items.length,
            hasNext: !data.eof && items.length >= WEB_PAGE_SIZE,
        });
    }

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(GAANA_ROUTES.V2.BROWSE_NEW_RELEASES, {
        params: {
            limit: `${safeOffset},${safeLimit}`,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] New releases not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );
    const items = data.entities!.map(mapEntityAlbumToAlbumBase);

    return createPaginatedResponse({
        items,
        total: items.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: items.length >= safeLimit,
    });
}

export async function getAlbums({
    language = 'hindi',
    offset = 0,
}: {
    language?: string;
    limit?: number;
    offset?: number;
}): Promise<Paginated<Omit<Album, 'songs'>>> {
    const safeOffset = Math.max(0, offset);
    const pageIndex = Math.floor(safeOffset / WEB_PAGE_SIZE);

    const res = await gaanaClient.post<GaanaAlbumListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.WEB.ALBUM_LIST,
            language: language.toLowerCase(),
            page: pageIndex,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Albums not found',
        (d) => !Array.isArray(d.album) || d.album.length === 0
    );

    const items = data.album!.map(mapAlbumBase);
    const total = safeParseNumber(data.count) || items.length;
    const effectiveOffset = pageIndex * WEB_PAGE_SIZE;

    return createPaginatedResponse({
        items,
        total,
        offset: effectiveOffset,
        limit: items.length,
        hasNext: effectiveOffset + items.length < total,
    });
}

export async function getFeaturedPlaylists({
    limit = 20,
    offset = 0,
}: {
    limit?: number;
    offset?: number;
}): Promise<Paginated<PlaylistBase>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaApiClient.get<GaanaFeaturedPlaylistsResponse>('/', {
        params: {
            ...GAANA_ROUTES.API.FEATURED_PLAYLISTS,
            limit: `${safeOffset},${safeLimit}`,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Featured playlists not found',
        (d) => !Array.isArray(d.playlist) || d.playlist.length === 0
    );

    const items = data.playlist!.map(mapPlaylistBase);
    const total = safeParseNumber(data.count) || items.length;

    return createPaginatedResponse({
        items,
        total,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: safeOffset + items.length < total,
    });
}

export async function getGenres(): Promise<Paginated<BrowseCategory>> {
    const res = await gaanaClient.post<GaanaGenreListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.WEB.GENRE_LIST,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Genres not found',
        (d) => !Array.isArray(d.genre) || d.genre.length === 0
    );

    const items = data.genre!.map(mapBrowseGenre);
    return createPaginatedResponse({
        items,
        total: items.length,
        offset: 0,
        limit: items.length,
        hasNext: false,
    });
}

export async function getStations({
    limit = 20,
    offset = 0,
}: {
    limit?: number;
    offset?: number;
}): Promise<Paginated<BrowseStation>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(GAANA_ROUTES.V2.BROWSE_RADIO, {
        params: {
            limit: `${safeOffset},${safeLimit}`,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Radio stations not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );

    const items = data.entities!.map(mapBrowseStation);
    return createPaginatedResponse({
        items,
        total: items.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: items.length >= safeLimit,
    });
}

export async function getTopSearches(): Promise<TopSearchItem[]> {
    const res = await gaanaClient.post<GaanaEntityListResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.WEB.SEARCH_TRENDING,
        },
    });

    const data = assertData(
        res.data,
        '[Gaana] Top searches not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );

    return data.entities!.map(mapEntityToTopSearchItem);
}

export async function getModules(): Promise<BrowseModulesOverview> {
    const [trending, charts, newReleases, featuredPlaylists, genres, stations] = await Promise.all([
        getTrending({ limit: 10, offset: 0 }).catch(() => null),
        getCharts({ limit: 10, offset: 0 }).catch(() => null),
        getNewReleases({ limit: 10, offset: 0 }).catch(() => null),
        getFeaturedPlaylists({ limit: 10, offset: 0 }).catch(() => null),
        getGenres().catch(() => null),
        getStations({ limit: 10, offset: 0 }).catch(() => null),
    ]);

    return {
        trending: trending?.items ?? [],
        charts: charts?.items ?? [],
        new_releases: (newReleases?.items ?? []) as Array<Omit<Album, 'songs'>>,
        featured_playlists: featuredPlaylists?.items ?? [],
        genres: genres?.items ?? [],
        stations: stations?.items ?? [],
    };
}

/* ------------------------- Not Supported functions ------------------------ */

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

export async function getTopShows(): Promise<never> {
    throw new AppError('[Gaana] Top shows are not supported by this provider', 501);
}
