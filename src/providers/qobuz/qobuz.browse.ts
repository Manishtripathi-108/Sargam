import type { BrowseEntityType } from '../../types/core/browse.model';
import { AppError } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import * as QobuzFeatured from './qobuz.featured';

export async function getModules() {
    return QobuzFeatured.getDiscoveryContent();
}

export async function getTrending({
    type = 'album',
    limit = 20,
    offset = 0,
}: {
    type?: BrowseEntityType;
    language?: string;
    limit?: number;
    offset?: number;
}) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    if (type === 'playlist') {
        const res = await QobuzFeatured.getFeaturedPlaylists({ limit: safeLimit, offset: safeOffset });
        return createPaginatedResponse({
            items: res.playlists.items,
            total: res.playlists.total,
            offset: safeOffset,
            limit: safeLimit,
        });
    }
    if (type === 'song') {
        throw new AppError('[Qobuz] Trending songs are not supported; use type=album or type=playlist', 501);
    }

    const res = await QobuzFeatured.getFeaturedAlbums('most-streamed', {
        limit: safeLimit,
        offset: safeOffset,
    });
    return createPaginatedResponse({
        items: res.albums.items,
        total: res.albums.total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getNewReleases({
    limit = 20,
    offset = 0,
}: {
    language?: string;
    limit?: number;
    offset?: number;
}) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const res = await QobuzFeatured.getFeaturedAlbums('new-releases-full', {
        limit: safeLimit,
        offset: safeOffset,
    });
    return createPaginatedResponse({
        items: res.albums.items,
        total: res.albums.total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getAlbums({ limit = 20, offset = 0 }: { language?: string; limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const res = await QobuzFeatured.getFeaturedAlbums('new-releases', {
        limit: safeLimit,
        offset: safeOffset,
    });
    return createPaginatedResponse({
        items: res.albums.items,
        total: res.albums.total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getFeaturedPlaylists({ limit = 20, offset = 0 }: { limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const res = await QobuzFeatured.getFeaturedPlaylists({ limit: safeLimit, offset: safeOffset });
    return createPaginatedResponse({
        items: res.playlists.items,
        total: res.playlists.total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getCharts({ limit = 20, offset = 0 }: { limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const res = await QobuzFeatured.getFeaturedAlbums('best-sellers', {
        limit: safeLimit,
        offset: safeOffset,
    });
    return createPaginatedResponse({
        items: res.albums.items,
        total: res.albums.total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getGenres({ limit = 50, offset = 0 }: { limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const res = await QobuzFeatured.getGenres({ limit: safeLimit, offset: safeOffset });
    return createPaginatedResponse({
        items: res.genres.items,
        total: res.genres.total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getGenreById({ id, limit = 20, offset = 0 }: { id: string; limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const [genre, albums] = await Promise.all([
        QobuzFeatured.getGenreById(Number(id)),
        QobuzFeatured.getAlbumsByGenre(Number(id), 'new-releases', { limit: safeLimit, offset: safeOffset }).catch(
            () => null
        ),
    ]);

    return {
        genre,
        albums: albums?.albums ?? null,
    };
}

export async function getAlbumsByYear(): Promise<never> {
    throw new AppError('[Qobuz] Top albums by year is not supported by this provider', 501);
}

export async function getMoods(): Promise<never> {
    throw new AppError('[Qobuz] Moods are not supported by this provider', 501);
}

export async function getStations(): Promise<never> {
    throw new AppError('[Qobuz] Radio stations are not supported by this provider', 501);
}

export async function getStationSongs(): Promise<never> {
    throw new AppError('[Qobuz] Radio stations are not supported by this provider', 501);
}

export async function getTopSearches(): Promise<never> {
    throw new AppError('[Qobuz] Top searches are not supported by this provider', 501);
}

export async function getTopShows(): Promise<never> {
    throw new AppError('[Qobuz] Top shows are not supported by this provider', 501);
}
