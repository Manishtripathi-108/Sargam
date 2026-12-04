import { createLoggerConfig } from './config/logger';
import corsPlugin from './plugins/cors';
import registerErrorHandler from './plugins/error-handler';
import jwtPlugin from './plugins/jwt';
import successPlugin from './plugins/success';
import apiRoutes from './routes/index';
import fastify from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';
import { serializerCompiler, validatorCompiler } from 'fastify-type-provider-zod';

const app = fastify({
    logger: createLoggerConfig(),
}).withTypeProvider<ZodTypeProvider>();

// Register plugins
app.register(corsPlugin);
app.register(jwtPlugin);
app.register(successPlugin);

// serializer & validator compilers (zod)
app.setSerializerCompiler(serializerCompiler);
app.setValidatorCompiler(validatorCompiler);

// Register API routes
app.register(apiRoutes, { prefix: '/api' });

registerErrorHandler(app);

export default app;
