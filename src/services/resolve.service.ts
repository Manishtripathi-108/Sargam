import { resolveProvider } from '../providers';
import { AppError, executeProvider } from '../utils/error.utils';
import { detectLinkTarget, type MusicEntity } from '../utils/url.utils';
import type { Provider } from '../validators/common.validators';

export async function resolveLink({
    link,
    provider,
    type,
}: {
    link: string;
    provider?: Provider;
    type?: Exclude<MusicEntity, 'label'>;
}) {
    let targetProvider = provider;
    let targetEntity = type;

    if (!targetProvider || !targetEntity) {
        const detected = detectLinkTarget(link);
        targetProvider = targetProvider ?? detected.provider;

        if (!targetEntity) {
            if (detected.entity === 'label') {
                throw new AppError('Label URLs are not supported by the universal resolver', 400);
            }
            targetEntity = detected.entity;
        }
    }

    const client = resolveProvider({ provider: targetProvider });

    switch (targetEntity) {
        case 'song':
            return executeProvider(() => client.songs.getByLink(link), 'Failed to resolve song link');
        case 'album':
            return executeProvider(() => client.albums.getByLink(link), 'Failed to resolve album link');
        case 'artist':
            return executeProvider(() => client.artists.getByLink(link), 'Failed to resolve artist link');
        case 'playlist':
            return executeProvider(() => client.playlists.getByLink(link), 'Failed to resolve playlist link');
    }
}
