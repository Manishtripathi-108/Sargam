import type { Provider } from '../../validators/common.validators';
import type { Prettify } from '../helper.types';
import type { AlbumBase } from './album.model';
import type { ArtistBase } from './artist.model';
import type { ImageAsset } from './image.model';

export type QualityTag = 'STANDARD' | 'HIGH' | 'LOSSLESS' | 'HI_RES' | 'HIRES_LOSSLESS' | 'MQA';

export type AudioMode = 'DOLBY_ATMOS' | 'SPATIAL_AUDIO' | '360_REALITY_AUDIO';

export type StreamQuality = 'very_low' | 'low' | 'medium' | 'high' | 'lossless' | 'hi_res';

/**
 * Internal map of decrypted/resolved audio stream URLs keyed by quality tier.
 * Never included in song metadata responses; only consumed by stream endpoints.
 */
export type SongAudio = Partial<Record<StreamQuality, string>>;

/**
 * Single playable stream entry returned by `/songs/:id/stream` and `/songs/:id/streams`.
 */
export type StreamItem = {
    url: string;
    quality: StreamQuality;
    mime_type: string | null;
    bitrate_kbps: number | null;
    bit_depth: number | null;
    /** Audio sample rate in Hz (e.g., 44100, 96000, 192000) */
    sample_rate: number | null;
    is_preview: boolean;
    source: string;
};

/**
 * Response payload for `GET /api/songs/:id/stream` (one selected stream).
 */
export type SongStreamResponse = {
    provider: Provider;
    song_id: string;
    requested_quality: StreamQuality | null;
    stream: StreamItem;
};

/**
 * Response payload for `GET /api/songs/:id/streams` (all available stream qualities).
 */
export type SongStreamsResponse = {
    provider: Provider;
    song_id: string;
    streams: StreamItem[];
};

export type SongLyrics = {
    lyrics: string;
    source: string;
    type?: 'lrc' | 'text' | 'html';
    synced?: boolean;
};

export type SongBase = {
    id: string;
    name: string;
    type: 'song';
    duration_ms: number;
    explicit: boolean;
    language: string | null;
    image: ImageAsset;
    year: number | null;
    album: AlbumBase;
    artists: ArtistBase[];
    quality_tags?: QualityTag[];
    audio_quality?: QualityTag | null;
    isrc?: string | null;
    version?: string | null;
    popularity?: number | null;
};

export type Song = Prettify<
    SongBase & {
        disc_number: number | null;
        track_number: number | null;
        release_date: string | null;
        copyright: string | null;

        // Audiophile & Audio Quality
        quality_tags: QualityTag[];
        audio_quality: QualityTag | null;
        audio_modes: AudioMode[];
        is_dolby_atmos: boolean;
        bit_depth: number | null;
        /** Audio sample rate in Hz (e.g., 44100, 96000, 192000) */
        sample_rate: number | null;

        // Music Acoustics & Volume Normalization
        bpm: number | null;
        key: string | null;
        key_scale: 'major' | 'minor' | null;
        replay_gain: number | null;
        peak: number | null;

        // Industry & Catalog Metadata
        isrc: string | null;
        label: string | null;
        version: string | null;
        popularity: number | null;
        url: string | null;

        // Lyrics / Availability Flags
        has_lyrics: boolean;
        lyrics_id: string | null;
    }
>;
