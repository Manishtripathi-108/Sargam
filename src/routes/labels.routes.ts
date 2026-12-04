import { getLabelAlbums, getLabelById, getLabelByLink } from '../services/label.service';
import { idParam, linkQuery, paginatedProviderQuery, providerQuery } from '../validators/common.validators';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

const labelsRoutes: FastifyPluginAsync = async (fastify) => {
    const app = fastify.withTypeProvider<ZodTypeProvider>();

    // GET /api/labels/link?link=...&provider=saavn|qobuz
    app.get(
        '/labels/link',
        {
            schema: {
                querystring: linkQuery,
                tags: ['labels'],
                summary: 'Resolve label by provider link',
            },
        },
        async (req) => {
            const { link, url, provider } = req.query;
            return getLabelByLink((link || url)!, { provider });
        }
    );

    // GET /api/labels/:id?provider=saavn|qobuz
    app.get(
        '/labels/:id',
        {
            schema: {
                params: idParam,
                querystring: providerQuery,
                tags: ['labels'],
                summary: 'Retrieve label by ID',
            },
        },
        async (req) => {
            const { id } = req.params;
            const { provider } = req.query;
            return getLabelById(id, { provider });
        }
    );

    // GET /api/labels/:id/albums?limit=10&offset=0&provider=saavn|qobuz
    app.get(
        '/labels/:id/albums',
        {
            schema: {
                params: idParam,
                querystring: paginatedProviderQuery,
                tags: ['labels'],
                summary: 'Retrieve label albums',
            },
        },
        async (req) => {
            const { id } = req.params;
            const { limit, offset, page, provider } = req.query;
            return getLabelAlbums({ id, limit, offset, page, opts: { provider } });
        }
    );
};

export default labelsRoutes;
