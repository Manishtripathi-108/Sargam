import type { Paginated } from '../types/core/pagination.model';
import type { SearchParams } from '../types/core/search.model';
import type { SongLyrics, StreamItem, StreamQuality } from '../types/core/song.model';
import type { SortBy, SortOrder } from '../validators/common.validators';

export type PaginationInput = {
    id: string;
    limit?: number;
    offset?: number;
};

export type ArtistContentInput = PaginationInput & {
    sortBy?: SortBy;
    sortOrder?: SortOrder;
};

export interface ProviderSongsModule {
    getById(id: string): Promise<unknown>;
    getByIds(ids: string | string[]): Promise<unknown[]>;
    getByLink(link: string): Promise<unknown>;
    getSuggestions(id: string, limit?: number): Promise<unknown>;
    getStreamUrl(id: string, quality?: StreamQuality): Promise<StreamItem>;
    getStreams(id: string): Promise<StreamItem[]>;
    getLyrics(id: string): Promise<SongLyrics>;
}

export interface ProviderAlbumsModule {
    getById(id: string): Promise<unknown>;
    getByLink(link: string): Promise<unknown>;
    getSongs(params: PaginationInput): Promise<Paginated<unknown>>;
    getSuggestions(params: PaginationInput): Promise<Paginated<unknown>>;
}

export interface ProviderArtistsModule {
    getById(id: string): Promise<unknown>;
    getByLink(link: string): Promise<unknown>;
    getSongs(params: ArtistContentInput): Promise<Paginated<unknown>>;
    getAlbums(params: ArtistContentInput): Promise<Paginated<unknown>>;
    getSimilar(params: PaginationInput): Promise<Paginated<unknown>>;
}

export interface ProviderPlaylistsModule {
    getById(id: string): Promise<unknown>;
    getByLink(link: string): Promise<unknown>;
    getSongs(params: PaginationInput): Promise<Paginated<unknown>>;
}

export interface ProviderSearchModule {
    all(params: SearchParams): Promise<unknown>;
    songs(params: SearchParams): Promise<unknown>;
    albums(params: SearchParams): Promise<unknown>;
    artists(params: SearchParams): Promise<unknown>;
    playlists(params: SearchParams): Promise<unknown>;
}

export interface MusicProvider {
    songs: ProviderSongsModule;
    albums: ProviderAlbumsModule;
    artists: ProviderArtistsModule;
    playlists: ProviderPlaylistsModule;
    search: ProviderSearchModule;
}
