import { AppError } from '../utils/error.utils';
import type { Provider } from '../validators/common.validators';
import { GaanaProvider } from './gaana/gaana.provider';
import type { MusicProvider } from './provider.types';
import { QobuzProvider } from './qobuz/qobuz.provider';
import { SaavnProvider } from './saavn/saavn.provider';
import { TidalProvider } from './tidal/tidal.provider';

export type ServiceOptions = {
    provider: Provider;
};

export const providerRegistry = {
    qobuz: QobuzProvider,
    saavn: SaavnProvider,
    gaana: GaanaProvider,
    tidal: TidalProvider,
} satisfies Record<Provider, MusicProvider>;

/**
 * Resolves a typed MusicProvider instance based on the given options.
 * @param opts - Service options containing the provider name.
 * @returns The provider instance conforming to `MusicProvider`.
 * @throws {AppError} If the provider is not found in the registry.
 */
export function resolveProvider(opts: ServiceOptions): MusicProvider {
    const provider = providerRegistry[opts.provider];
    if (!provider) {
        throw new AppError(`Unsupported provider: ${opts.provider}`, 400);
    }
    return provider;
}

export { GaanaProvider, QobuzProvider, SaavnProvider, TidalProvider };
export type * from './provider.types';
