import type { Album } from '../../types/core/album.model';
import type { Artist } from '../../types/core/artist.model';
import type { Paginated } from '../../types/core/pagination.model';
import type { PlaylistBase } from '../../types/core/playlist.model';
import type { Song } from '../../types/core/song.model';
import type {
    GaanaApiArtistListResponse,
    GaanaArtistBase,
    GaanaArtistResponse,
    GaanaEntityListResponse,
} from '../../types/gaana';
import { safeParseNumber } from '../../utils/common.utils';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { SortBy, SortOrder } from '../../validators/common.validators';
import type { ArtistContentInput, PaginationInput } from '../provider.types';
import { gaanaApiClient, gaanaClient, gaanaV2Client } from './gaana.client';
import {
    mapArtist,
    mapEntityAlbumToAlbumBase,
    mapEntityArtistToArtist,
    mapEntityPlaylistToPlaylistBase,
    mapEntityTrackToSong,
} from './gaana.mapper';
import GAANA_ROUTES from './gaana.routes';

async function fetchRawArtist(seokey: string): Promise<GaanaArtistResponse> {
    const res = await gaanaClient.post<GaanaArtistResponse>('/', null, {
        params: {
            type: GAANA_ROUTES.WEB.ARTIST_DETAILS,
            seokey,
        },
    });

    return assertData(
        res.data,
        '[Gaana] Artist not found',
        (d) =>
            d.status === 0 ||
            !Array.isArray(d.artist) ||
            d.artist.length === 0 ||
            !d.artist[0]?.artist_id ||
            d.artist[0].name === 'Undefined'
    );
}

async function resolveArtistSeokeyById(artistId: string): Promise<string> {
    const res = await gaanaV2Client.get<GaanaEntityListResponse>(
        GAANA_ROUTES.V2.ARTIST_TRACKS.replace('{id}', artistId),
        { params: { limit: '0,1' } }
    );

    const track = res.data?.entities?.[0];
    const artistInfo = track?.entity_info?.find((item) => item.key === 'artist')?.value;
    if (Array.isArray(artistInfo)) {
        const match = (artistInfo as GaanaArtistBase[]).find((a) => String(a.artist_id) === artistId && a.seokey);
        if (match?.seokey) {
            return match.seokey;
        }
    }

    throw new AppError('[Gaana] Artist not found', 404);
}

async function resolveArtistId(idOrSeokey: string): Promise<string> {
    if (/^\d+$/.test(idOrSeokey)) {
        return idOrSeokey;
    }
    const details = await fetchRawArtist(idOrSeokey);
    return assertData(details.artist[0]?.artist_id, '[Gaana] Artist ID not found');
}

function resolveGaanaSort(sortBy: SortBy = 'popularity', sortOrder: SortOrder = 'desc') {
    if (sortBy === 'alphabetical') {
        throw new AppError("[Gaana] Alphabetical sorting is not supported; use 'popularity' or 'latest'", 400);
    }

    return {
        sortBy: sortBy === 'latest' ? 'release-date' : 'popularity',
        // Gaana apiv2 uses 0 = descending (highest popularity / newest) and 1 = ascending
        sortOrder: sortOrder === 'asc' ? 1 : 0,
    };
}

export async function getById(id: string): Promise<Artist> {
    const seokey = /^\d+$/.test(id) ? await resolveArtistSeokeyById(id) : id;
    const data = await fetchRawArtist(seokey);
    return mapArtist(data.artist[0]);
}

export async function getByLink(link: string): Promise<Artist> {
    const seokey = extractId(link, 'gaana', 'artist');
    return getById(seokey);
}

export async function getSongs({
    id,
    limit,
    offset,
    sortBy = 'popularity',
    sortOrder = 'desc',
}: ArtistContentInput): Promise<Paginated<Song>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const sort = resolveGaanaSort(sortBy, sortOrder);
    const artistId = await resolveArtistId(id);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(
        GAANA_ROUTES.V2.ARTIST_TRACKS.replace('{id}', artistId),
        {
            params: {
                sortBy: sort.sortBy,
                sortOrder: sort.sortOrder,
                limit: `${safeOffset},${safeLimit}`,
            },
        }
    );

    const data = assertData(
        res.data,
        '[Gaana] Artist tracks not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );

    const items = data.entities!.map(mapEntityTrackToSong);
    const total = safeParseNumber(data.count) || items.length;

    return createPaginatedResponse({
        items,
        offset: safeOffset,
        limit: safeLimit,
        total,
        hasNext: safeOffset + items.length < total,
    });
}

export async function getAlbums({
    id,
    limit,
    offset,
    sortBy = 'popularity',
    sortOrder = 'desc',
}: ArtistContentInput): Promise<Paginated<Omit<Album, 'songs'>>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const sort = resolveGaanaSort(sortBy, sortOrder);
    const artistId = await resolveArtistId(id);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(
        GAANA_ROUTES.V2.ARTIST_ALBUMS.replace('{id}', artistId),
        {
            params: {
                sortBy: sort.sortBy,
                sortOrder: sort.sortOrder,
                limit: `${safeOffset},${safeLimit}`,
            },
        }
    );

    const data = assertData(
        res.data,
        '[Gaana] Artist albums not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );

    const items = data.entities!.map(mapEntityAlbumToAlbumBase);
    const total = safeParseNumber(data.count) || items.length;

    return createPaginatedResponse({
        items,
        offset: safeOffset,
        limit: safeLimit,
        total,
        hasNext: safeOffset + items.length < total,
    });
}

export async function getPlaylists({
    id,
    limit,
    offset,
    sortBy = 'popularity',
    sortOrder = 'desc',
}: ArtistContentInput): Promise<Paginated<PlaylistBase>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const sort = resolveGaanaSort(sortBy, sortOrder);
    const artistId = await resolveArtistId(id);

    const res = await gaanaV2Client.get<GaanaEntityListResponse>(
        GAANA_ROUTES.V2.ARTIST_PLAYLISTS.replace('{id}', artistId),
        {
            params: {
                sortBy: sort.sortBy,
                sortOrder: sort.sortOrder,
                limit: `${safeOffset},${safeLimit}`,
            },
        }
    );

    const data = assertData(
        res.data,
        '[Gaana] Artist playlists not found',
        (d) => !Array.isArray(d.entities) || d.entities.length === 0
    );

    const items = data.entities!.map(mapEntityPlaylistToPlaylistBase);
    const total = safeParseNumber(data.count) || items.length;

    return createPaginatedResponse({
        items,
        offset: safeOffset,
        limit: safeLimit,
        total,
        hasNext: safeOffset + items.length < total,
    });
}

export async function getSimilar({ id }: PaginationInput): Promise<Paginated<Artist>> {
    const artistId = await resolveArtistId(id);

    try {
        const res = await gaanaV2Client.get<GaanaEntityListResponse>(
            GAANA_ROUTES.V2.ARTIST_SIMILAR.replace('{id}', artistId)
        );
        if (Array.isArray(res.data?.entities) && res.data.entities.length > 0) {
            const items = res.data.entities.map(mapEntityArtistToArtist);
            return createPaginatedResponse({
                items,
                total: items.length,
                offset: 0,
                limit: items.length,
                hasNext: false,
            });
        }
    } catch {
        // Fallback to api.gaana.com similar_artist endpoint
    }

    const fallbackRes = await gaanaApiClient.get<GaanaApiArtistListResponse>('/', {
        params: {
            ...GAANA_ROUTES.API.ARTIST_SIMILAR,
            artist_id: artistId,
        },
    });
    const artists = assertData(fallbackRes.data?.artist, '[Gaana] Similar artists not found').map(mapArtist);

    return createPaginatedResponse({
        items: artists,
        total: artists.length,
        offset: 0,
        limit: artists.length,
        hasNext: false,
    });
}

export async function getRadio(_params: PaginationInput): Promise<never> {
    throw new AppError('[Gaana] Artist radio is not supported by this provider', 501);
}
