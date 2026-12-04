import type { Album } from '../../types/core/album.model';
import type { Paginated } from '../../types/core/pagination.model';
import type { SongBase } from '../../types/core/song.model';
import type { SaavnAlbumResponse } from '../../types/saavn';
import { assertData } from '../../utils/error.utils';
import { createPaginatedResponse, normalizePagination } from '../../utils/pagination.utils';
import { extractId } from '../../utils/url.utils';
import type { PaginationInput } from '../provider.types';
import { saavnClient } from './saavn.client';
import { mapAlbum, mapAlbumBase } from './saavn.mapper';
import SAAVN_ROUTES from './saavn.routes';

export async function getById(id: string): Promise<Album> {
    const res = await saavnClient.get<SaavnAlbumResponse>('/', {
        params: {
            albumid: id,
            __call: SAAVN_ROUTES.ALBUM.DETAILS,
        },
    });

    return mapAlbum(assertData(res.data, '[Saavn] Album not found', (d) => !d.id?.trim() || !d.title?.trim()));
}

export async function getByLink(link: string): Promise<Album> {
    const token = extractId(link, 'saavn', 'album');

    const res = await saavnClient.get<SaavnAlbumResponse>('/', {
        params: {
            token,
            type: 'album',
            __call: SAAVN_ROUTES.ALBUM.LINK,
        },
    });

    return mapAlbum(assertData(res.data, '[Saavn] Album not found', (d) => !d.id?.trim() || !d.title?.trim()));
}

export async function getSongs({
    id,
    limit,
    offset,
}: {
    id: string;
    limit?: number;
    offset?: number;
}): Promise<Paginated<SongBase>> {
    const album = await getById(id);
    const songs = assertData(album.songs, '[Saavn] Album songs not found');

    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);
    const paginatedItems = songs.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginatedItems,
        total: songs.length,
        offset: safeOffset,
        limit: safeLimit,
        hasNext: safeOffset + paginatedItems.length < songs.length,
    });
}

export async function getSuggestions({
    id,
    limit = 10,
    offset = 0,
}: PaginationInput): Promise<Paginated<Omit<Album, 'songs'>>> {
    const { limit: safeLimit, offset: safeOffset } = normalizePagination(limit, offset);

    const res = await saavnClient.get<SaavnAlbumResponse[]>('/', {
        params: {
            albumid: id,
            __call: SAAVN_ROUTES.ALBUM.SUGGESTIONS,
        },
    });

    const albums = assertData(res.data, '[Saavn] Album suggestions not found').map(mapAlbumBase);
    const paginated = albums.slice(safeOffset, safeOffset + safeLimit);

    return createPaginatedResponse({
        items: paginated,
        total: albums.length,
        offset: safeOffset,
        limit: safeLimit,
    });
}
