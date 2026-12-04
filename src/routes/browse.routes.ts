import {
    getAlbumsByYear,
    getBrowseAlbums,
    getBrowseModules,
    getCharts,
    getFeaturedPlaylists,
    getGenreById,
    getGenres,
    getMoods,
    getNewReleases,
    getStations,
    getStationSongs,
    getTopSearches,
    getTopShows,
    getTrending,
} from '../services/browse.service';
import {
    albumsByYearQuery,
    browsePaginatedQuery,
    browseTrendingQuery,
    idParam,
    paginatedProviderQuery,
    providerQuery,
    stationSongsQuery,
    yearParam,
} from '../validators/common.validators';
import type { FastifyPluginAsync } from 'fastify';
import type { ZodTypeProvider } from 'fastify-type-provider-zod';

const browseRoutes: FastifyPluginAsync = async (fastify) => {
    const app = fastify.withTypeProvider<ZodTypeProvider>();

    // GET /api/browse/modules?provider=saavn|gaana|tidal|qobuz
    app.get('/browse/modules', { schema: { querystring: providerQuery } }, async (req) => {
        return getBrowseModules({ provider: req.query.provider });
    });

    // GET /api/browse/trending?type=song|album|playlist&language=hindi&limit=10&offset=0&provider=...
    app.get('/browse/trending', { schema: { querystring: browseTrendingQuery } }, async (req) => {
        const { type, language, limit, offset, page, provider } = req.query;
        return getTrending({ type, language, limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/charts?limit=10&offset=0&provider=saavn|gaana|qobuz
    app.get('/browse/charts', { schema: { querystring: paginatedProviderQuery } }, async (req) => {
        const { limit, offset, page, provider } = req.query;
        return getCharts({ limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/new-releases?language=Hindi&limit=10&offset=0&provider=...
    app.get('/browse/new-releases', { schema: { querystring: browsePaginatedQuery } }, async (req) => {
        const { language, limit, offset, page, provider } = req.query;
        return getNewReleases({ language, limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/albums?language=hindi&limit=10&offset=0&provider=...
    app.get('/browse/albums', { schema: { querystring: browsePaginatedQuery } }, async (req) => {
        const { language, limit, offset, page, provider } = req.query;
        return getBrowseAlbums({ language, limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/albums/year/:year?language=hindi&limit=10&offset=0&provider=saavn
    app.get(
        '/browse/albums/year/:year',
        { schema: { params: yearParam, querystring: albumsByYearQuery } },
        async (req) => {
            const { year } = req.params;
            const { language, limit, offset, page, provider } = req.query;
            return getAlbumsByYear({ year, language, limit, offset, page, opts: { provider } });
        }
    );

    // GET /api/browse/featured-playlists?limit=10&offset=0&provider=...
    app.get('/browse/featured-playlists', { schema: { querystring: paginatedProviderQuery } }, async (req) => {
        const { limit, offset, page, provider } = req.query;
        return getFeaturedPlaylists({ limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/genres?limit=10&offset=0&provider=...
    app.get('/browse/genres', { schema: { querystring: paginatedProviderQuery } }, async (req) => {
        const { limit, offset, page, provider } = req.query;
        return getGenres({ limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/genres/:id?limit=10&offset=0&provider=saavn|tidal|qobuz
    app.get('/browse/genres/:id', { schema: { params: idParam, querystring: paginatedProviderQuery } }, async (req) => {
        const { id } = req.params;
        const { limit, offset, page, provider } = req.query;
        return getGenreById({ id, limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/moods?limit=10&offset=0&provider=saavn|tidal
    app.get('/browse/moods', { schema: { querystring: paginatedProviderQuery } }, async (req) => {
        const { limit, offset, page, provider } = req.query;
        return getMoods({ limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/stations?limit=10&offset=0&provider=saavn|gaana
    app.get('/browse/stations', { schema: { querystring: paginatedProviderQuery } }, async (req) => {
        const { limit, offset, page, provider } = req.query;
        return getStations({ limit, offset, page, opts: { provider } });
    });

    // GET /api/browse/stations/:id/songs?language=hindi&limit=10&provider=saavn
    app.get(
        '/browse/stations/:id/songs',
        { schema: { params: idParam, querystring: stationSongsQuery } },
        async (req) => {
            const { id } = req.params;
            const { language, limit, provider } = req.query;
            return getStationSongs({ id, language, limit, opts: { provider } });
        }
    );

    // GET /api/browse/top-searches?provider=saavn
    app.get('/browse/top-searches', { schema: { querystring: providerQuery } }, async (req) => {
        return getTopSearches({ provider: req.query.provider });
    });

    // GET /api/browse/shows?limit=10&offset=0&provider=saavn
    app.get('/browse/shows', { schema: { querystring: paginatedProviderQuery } }, async (req) => {
        const { limit, offset, page, provider } = req.query;
        return getTopShows({ limit, offset, page, opts: { provider } });
    });
};

export default browseRoutes;
