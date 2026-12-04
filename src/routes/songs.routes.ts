import {
    getRelatedSongs,
    getSongById,
    getSongByLink,
    getSongLyrics,
    getSongsByIds,
    getSongStream,
    getSongStreams,
    getSongSuggestions,
} from '../services/song.service';
import {
    batchIdsQuery,
    idParam,
    linkQuery,
    providerQuery,
    songRelatedQuery,
    streamQuery,
    suggestionsQuery,
} from '../validators/common.validators';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

const songsRoutes: FastifyPluginAsync = async (app) => {
    const api = app.withTypeProvider<ZodTypeProvider>();

    api.get(
        '/songs/batch',
        {
            schema: {
                querystring: batchIdsQuery,
                tags: ['songs'],
                summary: 'Retrieve multiple songs by comma-separated IDs',
            },
        },
        async (req) => getSongsByIds(req.query.ids, { provider: req.query.provider })
    );

    api.get(
        '/songs/resolve',
        {
            schema: {
                querystring: linkQuery,
                tags: ['songs'],
                summary: 'Resolve song by provider link',
            },
        },
        async (req) => getSongByLink((req.query.link ?? req.query.url)!, { provider: req.query.provider })
    );

    api.get(
        '/songs/:id',
        {
            schema: {
                params: idParam,
                querystring: providerQuery,
                tags: ['songs'],
                summary: 'Retrieve song by ID',
            },
        },
        async (req) => getSongById(req.params.id, { provider: req.query.provider })
    );

    api.get(
        '/songs/:id/suggestions',
        {
            schema: {
                params: idParam,
                querystring: suggestionsQuery,
                tags: ['songs'],
                summary: 'Retrieve similar/suggested songs',
            },
        },
        async (req) => getSongSuggestions(req.params.id, req.query.limit, { provider: req.query.provider })
    );

    api.get(
        '/songs/:id/stream',
        {
            schema: {
                params: idParam,
                querystring: streamQuery,
                tags: ['songs'],
                summary: 'Retrieve one selected stream for a song',
            },
        },
        async (req) => getSongStream(req.params.id, req.query.quality, { provider: req.query.provider })
    );

    api.get(
        '/songs/:id/streams',
        {
            schema: {
                params: idParam,
                querystring: providerQuery,
                tags: ['songs'],
                summary: 'Retrieve all available stream qualities for a song',
            },
        },
        async (req) => getSongStreams(req.params.id, { provider: req.query.provider })
    );

    api.get(
        '/songs/:id/lyrics',
        {
            schema: {
                params: idParam,
                querystring: providerQuery,
                tags: ['songs'],
                summary: 'Retrieve song lyrics',
            },
        },
        async (req) => getSongLyrics(req.params.id, { provider: req.query.provider })
    );
    // GET /api/songs/:id/related?by=artist|actor&limit=10&offset=0&provider=saavn
    api.get(
        '/songs/:id/related',
        {
            schema: {
                params: idParam,
                querystring: songRelatedQuery,
                tags: ['songs'],
                summary: 'Retrieve related songs by same artist or actor',
            },
        },
        async (req) => {
            const { id } = req.params;
            const { by, limit, offset, page, provider } = req.query;
            return getRelatedSongs({ id, by, limit, offset, page, opts: { provider } });
        }
    );
};

export default songsRoutes;
