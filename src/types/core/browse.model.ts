import type { BrowseEntity } from '../../validators/common.validators';
import type { Album } from './album.model';
import type { ImageAsset } from './image.model';
import type { Paginated } from './pagination.model';
import type { PlaylistBase } from './playlist.model';
import type { Song, SongBase } from './song.model';

export type BrowseEntityType = BrowseEntity;

export type BrowseCategory = {
    id: string;
    name: string;
    type: 'genre' | 'mood' | 'channel';
    slug?: string | null;
    image?: ImageAsset;
    url?: string | null;
};

export type BrowseStation = {
    id: string;
    name: string;
    description: string | null;
    type: 'radio_station';
    language: string | null;
    station_type: string | null;
    image: ImageAsset;
    url: string | null;
};

export type TopSearchItem = {
    id: string;
    name: string;
    type: string;
    subtitle: string | null;
    image: ImageAsset;
    url: string | null;
};

export type BrowseModulesOverview = {
    trending?: unknown[];
    charts?: PlaylistBase[];
    new_releases?: Array<Omit<Album, 'songs'>>;
    featured_playlists?: PlaylistBase[];
    genres?: BrowseCategory[];
    stations?: BrowseStation[];
    artist_radios?: BrowseStation[];
    raw?: unknown;
};

export type Label = {
    id: string;
    name: string;
    type: 'label';
    description: string | null;
    image: ImageAsset;
    albums_count: number | null;
    url: string | null;
    albums?: Paginated<Omit<Album, 'songs'>>;
    top_songs?: Paginated<SongBase | Song>;
};

export type GenreDetail = {
    category: BrowseCategory;
    playlists: PlaylistBase[];
    songs: Song[];
    albums: Array<Omit<Album, 'songs'>>;
};
