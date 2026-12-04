import {
    getPlaylistById,
    getPlaylistByLink,
    getPlaylistSongs,
    getPlaylistSuggestions,
} from '../services/playlist.service';
import { idParam, linkQuery, paginatedProviderQuery, providerQuery } from '../validators/common.validators';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

const playlistsRoutes: FastifyPluginAsync = async (app) => {
    const api = app.withTypeProvider<ZodTypeProvider>();

    api.get(
        '/playlists/resolve',
        {
            schema: {
                querystring: linkQuery,
                tags: ['playlists'],
                summary: 'Resolve playlist by provider link',
            },
        },
        async (req) => getPlaylistByLink((req.query.link ?? req.query.url)!, { provider: req.query.provider })
    );

    api.get(
        '/playlists/:id',
        {
            schema: {
                params: idParam,
                querystring: providerQuery,
                tags: ['playlists'],
                summary: 'Retrieve playlist by ID',
            },
        },
        async (req) => getPlaylistById(req.params.id, { provider: req.query.provider })
    );

    api.get(
        '/playlists/:id/songs',
        {
            schema: {
                params: idParam,
                querystring: paginatedProviderQuery,
                tags: ['playlists'],
                summary: 'Retrieve playlist songs',
            },
        },
        async (req) =>
            getPlaylistSongs({
                id: req.params.id,
                limit: req.query.limit,
                offset: req.query.offset,
                page: req.query.page,
                opts: { provider: req.query.provider },
            })
    );
    // GET /api/playlists/:id/suggestions?limit=10&offset=0&provider=saavn
    api.get(
        '/playlists/:id/suggestions',
        {
            schema: {
                params: idParam,
                querystring: paginatedProviderQuery,
                tags: ['playlists'],
                summary: 'Retrieve playlist suggestions',
            },
        },
        async (req) => {
            const { id } = req.params;
            const { limit, offset, page, provider } = req.query;
            return getPlaylistSuggestions({ id, limit, offset, page, opts: { provider } });
        }
    );
};

export default playlistsRoutes;
