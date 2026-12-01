import { resolveProvider, type ServiceOptions } from '../providers';
import type { SearchParams } from '../types/core/search.model';
import { executeProvider } from '../utils/error.utils';
import type { SearchType } from '../validators/common.validators';

type SearchParamsWithOpts = SearchParams & {
    opts: ServiceOptions;
};

export function globalSearch(p: {
    query: string;
    type: SearchType;
    limit: number;
    offset: number;
    opts: ServiceOptions;
}) {
    const search = resolveProvider(p.opts).search;

    return executeProvider(() => {
        switch (p.type) {
            case 'song':
                return search.songs(p);
            case 'album':
                return search.albums(p);
            case 'artist':
                return search.artists(p);
            case 'playlist':
                return search.playlists(p);
            case 'all':
            default:
                return search.all(p);
        }
    }, 'Search failed');
}

export const searchSongs = (p: SearchParamsWithOpts) =>
    executeProvider(() => resolveProvider(p.opts).search.songs(p), 'Song search failed');

export const searchAlbums = (p: SearchParamsWithOpts) =>
    executeProvider(() => resolveProvider(p.opts).search.albums(p), 'Album search failed');

export const searchArtists = (p: SearchParamsWithOpts) =>
    executeProvider(() => resolveProvider(p.opts).search.artists(p), 'Artist search failed');

export const searchPlaylists = (p: SearchParamsWithOpts) =>
    executeProvider(() => resolveProvider(p.opts).search.playlists(p), 'Playlist search failed');
