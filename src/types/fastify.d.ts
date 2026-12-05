import type { Services } from '../services/types';
import 'fastify';

declare module 'fastify' {
    interface FastifyInstance {
        /** Service container decoration hook point (unused when importing services directly). */
        services: Services;
    }
    interface FastifyReply {
        /** Internal per-request flag set to `false` by `error-handler.ts` so `success.ts` skips wrapping errors. */
        success: boolean;
    }
}
