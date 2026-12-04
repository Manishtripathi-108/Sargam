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

    app.get(
        '/browse/modules',
        {
            schema: {
                querystring: providerQuery,
                tags: ['browse'],
                summary: 'Retrieve browse overview modules',
            },
        },
        async (req) => {
            return getBrowseModules({ provider: req.query.provider });
        }
    );

    app.get(
        '/browse/trending',
        {
            schema: {
                querystring: browseTrendingQuery,
                tags: ['browse'],
                summary: 'Retrieve trending songs, albums, or playlists',
            },
        },
        async (req) => {
            const { type, language, limit, offset, page, provider } = req.query;
            return getTrending({ type, language, limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/charts',
        {
            schema: {
                querystring: paginatedProviderQuery,
                tags: ['browse'],
                summary: 'Retrieve music charts',
            },
        },
        async (req) => {
            const { limit, offset, page, provider } = req.query;
            return getCharts({ limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/new-releases',
        {
            schema: {
                querystring: browsePaginatedQuery,
                tags: ['browse'],
                summary: 'Retrieve new album releases',
            },
        },
        async (req) => {
            const { language, limit, offset, page, provider } = req.query;
            return getNewReleases({ language, limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/albums',
        {
            schema: {
                querystring: browsePaginatedQuery,
                tags: ['browse'],
                summary: 'Retrieve browse albums',
            },
        },
        async (req) => {
            const { language, limit, offset, page, provider } = req.query;
            return getBrowseAlbums({ language, limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/albums/year/:year',
        {
            schema: {
                params: yearParam,
                querystring: albumsByYearQuery,
                tags: ['browse'],
                summary: 'Retrieve top albums by release year',
            },
        },
        async (req) => {
            const { year } = req.params;
            const { language, limit, offset, page, provider } = req.query;
            return getAlbumsByYear({ year, language, limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/featured-playlists',
        {
            schema: {
                querystring: paginatedProviderQuery,
                tags: ['browse'],
                summary: 'Retrieve featured playlists',
            },
        },
        async (req) => {
            const { limit, offset, page, provider } = req.query;
            return getFeaturedPlaylists({ limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/genres',
        {
            schema: {
                querystring: paginatedProviderQuery,
                tags: ['browse'],
                summary: 'Retrieve browse genres',
            },
        },
        async (req) => {
            const { limit, offset, page, provider } = req.query;
            return getGenres({ limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/genres/:id',
        {
            schema: {
                params: idParam,
                querystring: paginatedProviderQuery,
                tags: ['browse'],
                summary: 'Retrieve genre details by ID',
            },
        },
        async (req) => {
            const { id } = req.params;
            const { limit, offset, page, provider } = req.query;
            return getGenreById({ id, limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/moods',
        {
            schema: {
                querystring: paginatedProviderQuery,
                tags: ['browse'],
                summary: 'Retrieve browse moods',
            },
        },
        async (req) => {
            const { limit, offset, page, provider } = req.query;
            return getMoods({ limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/stations',
        {
            schema: {
                querystring: paginatedProviderQuery,
                tags: ['browse'],
                summary: 'Retrieve radio stations',
            },
        },
        async (req) => {
            const { limit, offset, page, provider } = req.query;
            return getStations({ limit, offset, page, opts: { provider } });
        }
    );

    app.get(
        '/browse/stations/:id/songs',
        {
            schema: {
                params: idParam,
                querystring: stationSongsQuery,
                tags: ['browse'],
                summary: 'Retrieve radio station songs',
            },
        },
        async (req) => {
            const { id } = req.params;
            const { language, limit, provider } = req.query;
            return getStationSongs({ id, language, limit, opts: { provider } });
        }
    );

    app.get(
        '/browse/top-searches',
        {
            schema: {
                querystring: providerQuery,
                tags: ['browse'],
                summary: 'Retrieve top trending search terms',
            },
        },
        async (req) => {
            return getTopSearches({ provider: req.query.provider });
        }
    );

    app.get(
        '/browse/shows',
        {
            schema: {
                querystring: paginatedProviderQuery,
                tags: ['browse'],
                summary: 'Retrieve top shows and podcasts',
            },
        },
        async (req) => {
            const { limit, offset, page, provider } = req.query;
            return getTopShows({ limit, offset, page, opts: { provider } });
        }
    );
};

export default browseRoutes;
