import { resolveProvider, type ServiceOptions } from '../providers';
import type { SongAudioQuality } from '../types/core/song.model';
import { executeProvider } from '../utils/error.utils';

export const getSongById = (id: string, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getById(id), 'Failed to fetch song');

export const getSongsByIds = (ids: string | string[], opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getByIds(ids), 'Failed to fetch songs');

export const getSongByLink = (link: string, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getByLink(link), 'Failed to fetch song');

export const getSongSuggestions = (id: string, limit = 10, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getSuggestions(id, limit), 'Failed to fetch suggestions');

export const getSongStream = (id: string, quality: SongAudioQuality | undefined, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getStreamUrl(id, quality), 'Failed to fetch stream URL');

export const getSongLyrics = (id: string, opts: ServiceOptions) =>
    executeProvider(() => resolveProvider(opts).songs.getLyrics(id), 'Failed to fetch lyrics');
