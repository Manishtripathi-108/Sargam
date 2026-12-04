import type { QobuzPlaylist } from '../../types/qobuz';
import { AppError, assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { qobuzClient } from './qobuz.client';
import QOBUZ_ROUTES from './qobuz.routes';

export async function getById(id: string) {
    const res = await qobuzClient.get<QobuzPlaylist>(QOBUZ_ROUTES.PLAYLIST.GET, {
        params: { playlist_id: id },
    });

    return assertData(res.data, '[Qobuz] Playlist not found');
}

export async function getByLink(link: string) {
    const id = extractId(link, 'qobuz', 'playlist');

    return getById(id);
}

export async function getSongs({ id, limit, offset }: { id: string; limit?: number; offset?: number }) {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    // Qobuz returns tracks in the playlist response
    const playlist = await getById(id);
    const trackData = assertData(
        playlist.tracks,
        '[Qobuz] Playlist tracks not found',
        (t) => !Array.isArray(t.items) || t.items.length === 0
    );

    // Apply pagination to tracks
    const paginatedTracks = trackData.items.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginatedTracks,
        total: trackData.total,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: safeOffset + paginatedTracks.length < trackData.total,
    });
}

export async function getSuggestions(_params: PaginationInput): Promise<never> {
    throw new AppError('[Qobuz] Playlist suggestions are not supported by this provider', 501);
}
