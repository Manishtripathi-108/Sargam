import type {
    GaanaAlbumResponse,
    GaanaArtistEntity,
    GaanaPlaylistResponse,
    GaanaSongItem,
    GaanaSongResponse,
} from '../../types/gaana';

export type SanitizedGaanaSongItem = Omit<GaanaSongItem, 'urls' | 'preview_url' | 'rtmp' | 'http' | 'https' | 'rtsp'>;

const STREAM_ENTITY_KEYS = new Set(['url', 'urls', 'preview_url']);

/**
 * Strips raw/encrypted stream URLs from a single Gaana track item so song metadata
 * responses never leak playback URLs.
 */
export const sanitizeGaanaTrack = (track: GaanaSongItem): SanitizedGaanaSongItem => {
    const { urls: _urls, preview_url: _preview, rtmp: _rtmp, http: _http, https: _https, rtsp: _rtsp, ...rest } = track;
    return rest;
};

export const sanitizeGaanaTracks = (tracks?: GaanaSongItem[]): SanitizedGaanaSongItem[] =>
    tracks?.map(sanitizeGaanaTrack) ?? [];

export const sanitizeGaanaSongResponse = (data: GaanaSongResponse) => ({
    ...data,
    tracks: sanitizeGaanaTracks(data.tracks),
});

export const sanitizeGaanaAlbumResponse = (data: GaanaAlbumResponse) => ({
    ...data,
    tracks: sanitizeGaanaTracks(data.tracks),
});

export const sanitizeGaanaPlaylistResponse = (data: GaanaPlaylistResponse) => ({
    ...data,
    tracks: sanitizeGaanaTracks(data.tracks),
});

export const sanitizeGaanaArtistEntities = (entities?: GaanaArtistEntity[]): GaanaArtistEntity[] =>
    entities?.map((entity) => ({
        ...entity,
        entity_info: entity.entity_info?.filter((info) => !STREAM_ENTITY_KEYS.has(info.key)) ?? [],
    })) ?? [];

export const sanitizeGaanaSuggestions = (data: Record<string, unknown>): Record<string, unknown> => {
    const next: Record<string, unknown> = { ...data };
    if (Array.isArray(next.tracks)) {
        next.tracks = sanitizeGaanaTracks(next.tracks as GaanaSongItem[]);
    }
    if (Array.isArray(next.entities)) {
        next.entities = sanitizeGaanaArtistEntities(next.entities as GaanaArtistEntity[]);
    }
    return next;
};
