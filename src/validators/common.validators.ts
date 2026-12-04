import { z } from 'zod';

/**
 * Non-empty string validation
 */
export const nonEmptyString = (msg = 'Required') => z.string(msg).trim().min(1, msg);

/**
 * Positive integer with configurable constraints
 */
export const positiveInt = (min = 1, max?: number) => {
    let schema = z.coerce.number().int().min(min);
    if (max !== undefined) {
        schema = schema.max(max);
    }
    return schema;
};

/**
 * Supported streaming provider enum
 */
export const providerEnum = z.enum(['saavn', 'gaana', 'qobuz', 'tidal']);

/**
 * Stream quality tier enum
 */
export const streamQualityEnum = z.enum(['very_low', 'low', 'medium', 'high', 'lossless', 'hi_res']);

/**
 * Search type enum
 */
export const searchTypeEnum = z.enum(['song', 'album', 'artist', 'playlist', 'all']);

/**
 * Supported link entity type enum for resolver
 */
export const resolveEntityEnum = z.enum(['song', 'album', 'artist', 'playlist', 'label']);

/**
 * Browse trending entity filter enum
 */
export const browseEntityEnum = z.enum(['song', 'album', 'playlist']);

/**
 * Song related relation mode enum
 */
export const songRelatedByEnum = z.enum(['artist', 'actor']);

/**
 * Sort order enum
 */
export const sortOrderEnum = z.enum(['asc', 'desc']);

/**
 * Sort by enum for artist content
 */
export const sortByEnum = z.enum(['popularity', 'alphabetical', 'latest']);

/**
 * Generic ID path parameter schema
 */
export const idParam = z.object({ id: nonEmptyString('ID required') });

/**
 * Provider query parameter with default
 */
export const providerQuery = z.object({
    provider: providerEnum.default('saavn'),
});

/**
 * Pagination query parameters
 */
export const paginationQuery = z.object({
    limit: positiveInt(1, 100).default(10),
    offset: positiveInt(0).default(0),
});

/**
 * Sorting query parameters
 */
export const sortingQuery = z.object({
    sortBy: sortByEnum.default('popularity'),
    sortOrder: sortOrderEnum.default('desc'),
});

/**
 * Combined list query (pagination + sorting + provider)
 */
export const listQuery = z.object({
    ...paginationQuery.shape,
    ...sortingQuery.shape,
    ...providerQuery.shape,
});

/**
 * Paginated list query with provider
 */
export const paginatedProviderQuery = z.object({
    ...paginationQuery.shape,
    ...providerQuery.shape,
});

/**
 * Search query base (includes pagination and provider)
 */
export const searchQuery = z.object({
    q: nonEmptyString('Query required'),
    limit: positiveInt(1, 100).default(10),
    offset: positiveInt(0).default(0),
    provider: providerEnum.default('saavn'),
});

/**
 * Global search query (includes type filter)
 */
export const globalSearchQuery = searchQuery.extend({
    type: searchTypeEnum.default('all'),
});

/**
 * Link query parameter with provider (accepts either `link` or `url`)
 */
export const linkQuery = z
    .object({
        link: z.string().trim().min(1).optional(),
        url: z.string().trim().min(1).optional(),
        ...providerQuery.shape,
    })
    .refine((v) => Boolean(v.link || v.url), {
        message: 'Either link or url query parameter is required',
        path: ['link'],
    });

/**
 * Universal link resolver query (auto-detects provider/type if omitted)
 */
export const resolveQuery = z
    .object({
        link: z.string().trim().min(1).optional(),
        url: z.string().trim().min(1).optional(),
        provider: providerEnum.optional(),
        type: resolveEntityEnum.optional(),
    })
    .refine((v) => Boolean(v.link || v.url), {
        message: 'Either link or url query parameter is required',
        path: ['link'],
    });

/**
 * Batch comma-separated IDs query with provider
 */
export const batchIdsQuery = z.object({
    ids: nonEmptyString('IDs are required')
        .transform((val) =>
            val
                .split(',')
                .map((id) => id.trim())
                .filter(Boolean)
        )
        .refine((arr) => arr.length > 0 && arr.length <= 50, {
            message: 'Provide between 1 and 50 comma-separated IDs',
        }),
    ...providerQuery.shape,
});

/**
 * Suggestions query (limit + provider)
 */
export const suggestionsQuery = z.object({
    limit: positiveInt(1, 100).default(10),
    ...providerQuery.shape,
});

/**
 * Stream query (optional quality + provider)
 */
export const streamQuery = z.object({
    quality: streamQualityEnum.optional(),
    ...providerQuery.shape,
});

export const songRelatedQuery = z.object({
    by: songRelatedByEnum.default('artist'),
    limit: positiveInt(1, 100).default(10),
    offset: positiveInt(0).default(0),
    ...providerQuery.shape,
});

export const browsePaginatedQuery = z.object({
    language: z.string().trim().min(1).optional(),
    limit: positiveInt(1, 100).default(20),
    offset: positiveInt(0).default(0),
    ...providerQuery.shape,
});

export const browseTrendingQuery = z.object({
    type: browseEntityEnum.default('song'),
    language: z.string().trim().min(1).optional(),
    limit: positiveInt(1, 100).default(20),
    offset: positiveInt(0).default(0),
    ...providerQuery.shape,
});

export const yearParam = z.object({
    year: positiveInt(1900, 2100),
});

export const albumsByYearQuery = z.object({
    year: positiveInt(1900, 2100).optional(),
    language: z.string().trim().min(1).default('hindi'),
    limit: positiveInt(1, 100).default(20),
    offset: positiveInt(0).default(0),
    ...providerQuery.shape,
});

export const stationSongsQuery = z.object({
    language: z.string().trim().min(1).default('hindi'),
    limit: positiveInt(1, 100).default(10),
    ...providerQuery.shape,
});

/* ------------------------------ Type Exports ------------------------------ */
export type Provider = z.infer<typeof providerEnum>;
export type SearchType = z.infer<typeof searchTypeEnum>;
export type SortOrder = z.infer<typeof sortOrderEnum>;
export type SortBy = z.infer<typeof sortByEnum>;
export type Pagination = z.infer<typeof paginationQuery>;
