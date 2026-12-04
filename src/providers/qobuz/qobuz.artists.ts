import type {
    QobuzArtist,
    QobuzArtistPage,
    QobuzPaginatedList,
    QobuzReleaseItem,
    QobuzSimilarArtist,
    QobuzTopTrack,
} from '../../types/qobuz';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { qobuzClient } from './qobuz.client';
import QOBUZ_ROUTES from './qobuz.routes';

export async function getById(id: string) {
    const res = await qobuzClient.get<QobuzArtist>(QOBUZ_ROUTES.ARTIST.GET, {
        params: { artist_id: id },
    });

    return assertData(res.data, '[Qobuz] Artist not found');
}

export async function getByLink(link: string) {
    const id = extractId(link, 'qobuz', 'artist');
    return getById(id);
}

export async function getPage(id: string) {
    const res = await qobuzClient.get<QobuzArtistPage>(QOBUZ_ROUTES.ARTIST.PAGE, {
        params: { artist_id: id },
    });

    return assertData(res.data, '[Qobuz] Artist page not found');
}

export async function getTopTracks({
    id,
    limit,
    offset,
}: PaginationInput): Promise<ReturnType<typeof createPaginatedResponse<QobuzTopTrack>>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const artistPage = await getPage(id);
    const topTracks = assertData(artistPage.top_tracks, '[Qobuz] Top tracks not found');
    const total = topTracks.length;

    // Apply pagination to top tracks
    const paginatedTracks = topTracks.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginatedTracks,
        total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export const getSongs = getTopTracks;

export async function getAlbums({
    id,
    limit,
    offset,
    releaseType,
}: PaginationInput & {
    releaseType?: string;
}): Promise<ReturnType<typeof createPaginatedResponse<QobuzReleaseItem>>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const artistPage = await getPage(id);

    // Flatten all releases or filter by type
    let allReleases: QobuzReleaseItem[] = [];

    for (const release of artistPage.releases ?? []) {
        if (!releaseType || release.type === releaseType) {
            allReleases = allReleases.concat(release.items);
        }
    }

    const validReleases = assertData(allReleases, '[Qobuz] Artist albums not found');
    const total = validReleases.length;

    // Apply pagination
    const paginatedReleases = validReleases.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginatedReleases,
        total,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getSimilar({
    id,
    limit = 10,
    offset = 0,
}: PaginationInput): Promise<ReturnType<typeof createPaginatedResponse<QobuzSimilarArtist | QobuzArtist>>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    try {
        const artistPage = await getPage(id);
        const pageItems = artistPage.similar_artists?.items ?? [];
        if (pageItems.length > 0) {
            const paginated = pageItems.slice(safeOffset, safeOffset + safeLimit);
            return createPaginatedResponse({
                items: paginated,
                total: pageItems.length,
                offset: safeOffset,
                limit: safeLimit,
                hasNext: artistPage.similar_artists?.has_more || safeOffset + paginated.length < pageItems.length,
            });
        }
    } catch {
        // Fall through to dedicated similar-artists endpoint
    }

    const res = await qobuzClient.get<{ artists: QobuzPaginatedList<QobuzArtist> }>(QOBUZ_ROUTES.ARTIST_EXTRA.SIMILAR, {
        params: {
            artist_id: id,
            limit: safeLimit,
            offset: safeOffset,
        },
    });

    const data = assertData(
        res.data,
        '[Qobuz] Similar artists not found',
        (d) => !Array.isArray(d.artists?.items) || d.artists.items.length === 0
    );
    const items = data.artists.items;
    return createPaginatedResponse({
        items,
        total: data.artists.total ?? items.length,
        offset: safeOffset,
        limit: safeLimit,
    });
}

export async function getPlaylists({ id, limit = 10, offset = 0 }: PaginationInput) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const artistPage = await getPage(id);
    const items = assertData(artistPage.playlists?.items, '[Qobuz] Artist playlists not found');
    const paginated = items.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: items.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: Boolean(artistPage.playlists?.has_more) || safeOffset + paginated.length < items.length,
    });
}

export async function getRadio(_params: PaginationInput): Promise<never> {
    throw new AppError('[Qobuz] Artist radio is not supported by this provider', 501);
}
