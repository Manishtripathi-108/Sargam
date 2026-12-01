import { resolveLink } from '../services/resolve.service';
import { resolveQuery } from '../validators/common.validators';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

const resolveRoutes: FastifyPluginAsync = async (app) => {
    const api = app.withTypeProvider<ZodTypeProvider>();

    api.get(
        '/resolve',
        {
            schema: {
                querystring: resolveQuery,
                tags: ['resolve'],
                summary: 'Auto-detect and resolve any supported provider streaming URL',
            },
        },
        async (req) =>
            resolveLink({
                link: (req.query.link ?? req.query.url)!,
                provider: req.query.provider,
                type: req.query.type,
            })
    );
};

export default resolveRoutes;
