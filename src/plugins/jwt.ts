import { env } from '../config/env';
import jwt from '@fastify/jwt';
import type { FastifyPluginAsync } from 'fastify';
import fp from 'fastify-plugin';

const jwtPlugin: FastifyPluginAsync = async (app) => {
    await app.register(jwt, {
        secret: env.JWT_SECRET,
        sign: { expiresIn: '15m' },
    });
};

export default fp(jwtPlugin);
