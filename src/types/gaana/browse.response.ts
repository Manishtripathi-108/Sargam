export type GaanaBrowseEntity = {
    entity_id: string;
    entity_type: string;
    seokey: string;
    name: string;
    language?: string;
    artwork?: string;
    atw?: string;
    atwj?: string;
    artwork_medium?: string;
    favorite_count?: number;
    entity_info?: Array<{ key?: string; value?: unknown }>;
    [key: string]: unknown;
};

export type GaanaEntityListResponse = {
    count?: number | string;
    status?: number | boolean;
    eof?: number;
    entities?: GaanaBrowseEntity[];
    entityDescription?: string;
};

export type GaanaAlbumListResponse = {
    album?: Record<string, unknown>[];
    count?: number;
    status?: number;
};

export type GaanaGenreListResponse = {
    genre?: Array<{
        genre_id: string;
        seokey: string;
        name: string;
        albumcount?: string;
        description?: string | null;
        artwork?: string;
        [key: string]: unknown;
    }>;
};
