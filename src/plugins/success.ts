import type { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';

const successPlugin: FastifyPluginAsync = async (app) => {
    // runtime decorator. keep type augmentation in your types file.
    app.decorateReply('success', true);

    // reset default for each incoming request
    app.addHook('onRequest', (_req, reply, done) => {
        reply.success = true;
        done();
    });

    // transform successful payloads into a uniform `{ success: true, data: T }` envelope
    app.addHook('preSerialization', async (req, reply, payload) => {
        try {
            // Do not wrap error responses or non-JSON binary streams/buffers
            if (reply.statusCode >= 400 || !reply.success) {
                return payload;
            }

            const isBuffer = Buffer.isBuffer(payload);
            const isStream =
                payload !== null &&
                typeof payload === 'object' &&
                'pipe' in payload &&
                typeof (payload as { pipe?: unknown }).pipe === 'function';

            if (isBuffer || isStream) {
                return payload;
            }

            // Avoid double-wrapping if a handler already constructed the envelope
            if (
                payload !== null &&
                typeof payload === 'object' &&
                !Array.isArray(payload) &&
                'success' in payload &&
                'data' in payload
            ) {
                return payload;
            }

            return {
                success: true,
                data: payload,
            };
        } catch (err) {
            // never throw from hooks. log and return a minimal safe shape
            app.log.debug({ err, url: req.url, method: req.method }, 'success-plugin:wrap-failed');
            return { success: false, data: payload };
        }
    });
};

export default fp(successPlugin);
