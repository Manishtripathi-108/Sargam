import { getAlbumById, getAlbumByLink, getAlbumSongs, getAlbumSuggestions } from '../services/album.service';
import {
    idParam,
    linkQuery,
    optionalPaginationQuery,
    paginatedProviderQuery,
    providerQuery,
} from '../validators/common.validators';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

const albumsRoutes: FastifyPluginAsync = async (app) => {
    const api = app.withTypeProvider<ZodTypeProvider>();

    api.get(
        '/albums/resolve',
        {
            schema: {
                querystring: linkQuery,
                tags: ['albums'],
                summary: 'Resolve album by provider link',
            },
        },
        async (req) => getAlbumByLink((req.query.link ?? req.query.url)!, { provider: req.query.provider })
    );

    api.get(
        '/albums/:id',
        {
            schema: {
                params: idParam,
                querystring: providerQuery,
                tags: ['albums'],
                summary: 'Retrieve album by ID',
            },
        },
        async (req) => getAlbumById(req.params.id, { provider: req.query.provider })
    );

    api.get(
        '/albums/:id/songs',
        {
            schema: {
                params: idParam,
                querystring: optionalPaginationQuery.extend(providerQuery.shape),
                tags: ['albums'],
                summary: 'Retrieve album songs (returns all songs when limit is omitted)',
            },
        },
        async (req) =>
            getAlbumSongs({
                id: req.params.id,
                limit: req.query.limit,
                offset: req.query.offset,
                opts: { provider: req.query.provider },
            })
    );

    api.get(
        '/albums/:id/suggestions',
        {
            schema: {
                params: idParam,
                querystring: paginatedProviderQuery,
                tags: ['albums'],
                summary: 'Retrieve suggested albums',
            },
        },
        async (req) =>
            getAlbumSuggestions({
                id: req.params.id,
                limit: req.query.limit,
                offset: req.query.offset,
                opts: { provider: req.query.provider },
            })
    );
};

export default albumsRoutes;
