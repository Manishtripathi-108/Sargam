import {
    getArtistAlbums,
    getArtistById,
    getArtistByLink,
    getArtistPlaylists,
    getArtistRadio,
    getArtistSongs,
    getSimilarArtists,
} from '../services/artist.service';
import { idParam, linkQuery, listQuery, paginatedProviderQuery, providerQuery } from '../validators/common.validators';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

const artistRoutes: FastifyPluginAsync = async (app) => {
    const api = app.withTypeProvider<ZodTypeProvider>();

    api.get(
        '/artists/resolve',
        {
            schema: {
                querystring: linkQuery,
                tags: ['artists'],
                summary: 'Resolve artist by provider link',
            },
        },
        async (req) => getArtistByLink((req.query.link ?? req.query.url)!, { provider: req.query.provider })
    );

    api.get(
        '/artists/:id',
        {
            schema: {
                params: idParam,
                querystring: providerQuery,
                tags: ['artists'],
                summary: 'Retrieve artist by ID',
            },
        },
        async (req) => getArtistById(req.params.id, { provider: req.query.provider })
    );

    api.get(
        '/artists/:id/songs',
        {
            schema: {
                params: idParam,
                querystring: listQuery,
                tags: ['artists'],
                summary: 'Retrieve artist songs',
            },
        },
        async (req) =>
            getArtistSongs({
                id: req.params.id,
                ...req.query,
                opts: { provider: req.query.provider },
            })
    );

    api.get(
        '/artists/:id/albums',
        {
            schema: {
                params: idParam,
                querystring: listQuery,
                tags: ['artists'],
                summary: 'Retrieve artist albums',
            },
        },
        async (req) =>
            getArtistAlbums({
                id: req.params.id,
                ...req.query,
                opts: { provider: req.query.provider },
            })
    );

    api.get(
        '/artists/:id/similar',
        {
            schema: {
                params: idParam,
                querystring: paginatedProviderQuery,
                tags: ['artists'],
                summary: 'Retrieve similar artists',
            },
        },
        async (req) =>
            getSimilarArtists({
                id: req.params.id,
                limit: req.query.limit,
                offset: req.query.offset,
                page: req.query.page,
                opts: { provider: req.query.provider },
            })
    );

    api.get(
        '/artists/:id/playlists',
        {
            schema: {
                params: idParam,
                querystring: listQuery,
                tags: ['artists'],
                summary: 'Retrieve artist playlists',
            },
        },
        async (req) =>
            getArtistPlaylists({
                id: req.params.id,
                ...req.query,
                opts: { provider: req.query.provider },
            })
    );

    api.get(
        '/artists/:id/radio',
        {
            schema: {
                params: idParam,
                querystring: paginatedProviderQuery,
                tags: ['artists'],
                summary: 'Retrieve artist radio songs',
            },
        },
        async (req) =>
            getArtistRadio({
                id: req.params.id,
                limit: req.query.limit,
                offset: req.query.offset,
                page: req.query.page,
                opts: { provider: req.query.provider },
            })
    );
};

export default artistRoutes;
