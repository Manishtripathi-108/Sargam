import { z } from 'zod';

/**
 * Non-empty string validation
 */
export const nonEmptyString = (msg = 'Required') => z.string(msg).trim().min(1, msg);

const DEFAULT_PAGINATION_LIMIT = 10;
const MAX_PAGINATION_LIMIT = 100;
const DEFAULT_PAGINATION_OFFSET = 0;

/**
 * Positive integer with configurable constraints
 */
export const positiveInt = (min = 1, max: number = Number.MAX_SAFE_INTEGER) =>
    z.coerce.number().int().min(min).max(max).refine(Number.isSafeInteger, 'Must be a safe integer');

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

const paginationFields = {
    limit: positiveInt(1, MAX_PAGINATION_LIMIT).default(DEFAULT_PAGINATION_LIMIT),
    offset: positiveInt(0).default(DEFAULT_PAGINATION_OFFSET),
};

const withPaginationPage = <T extends z.ZodRawShape>(extra: T) =>
    z
        .object({
            ...extra,
            ...paginationFields,
        })
        .transform((value) => {
            const parsed = value as z.output<z.ZodObject<T>> & { limit: number; offset: number };
            return {
                ...parsed,
                page: Math.floor(parsed.offset / parsed.limit) + 1,
            };
        });

/**
 * Pagination query parameters (validated with derived 1-based page)
 */
export const paginationQuery = z.object(paginationFields).transform((value) => ({
    ...value,
    page: Math.floor(value.offset / value.limit) + 1,
}));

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
export const listQuery = withPaginationPage({
    ...sortingQuery.shape,
    ...providerQuery.shape,
});

/**
 * Paginated list query with provider
 */
export const paginatedProviderQuery = withPaginationPage({
    ...providerQuery.shape,
});

/**
 * Search query base (includes pagination and provider)
 */
export const searchQuery = withPaginationPage({
    q: nonEmptyString('Query required'),
    ...providerQuery.shape,
});

/**
 * Global search query (includes type filter)
 */
export const globalSearchQuery = withPaginationPage({
    q: nonEmptyString('Query required'),
    type: searchTypeEnum.default('all'),
    ...providerQuery.shape,
});

const linkInputFields = {
    link: z.string().trim().min(1).optional(),
    url: z.string().trim().min(1).optional(),
};

const hasLinkOrUrl = (v: { link?: string; url?: string }) => Boolean(v.link || v.url);

const linkRequiredRefinement = {
    message: 'Either link or url query parameter is required',
    path: ['link'],
};

/**
 * Link query parameter with provider (accepts either `link` or `url`, normalized to `link`)
 */
export const linkQuery = z
    .object({
        ...linkInputFields,
        ...providerQuery.shape,
    })
    .refine(hasLinkOrUrl, linkRequiredRefinement)
    .transform(({ link, url, provider }) => ({
        link: (link ?? url)!,
        provider,
    }));

/**
 * Universal link resolver query (auto-detects provider/type if omitted, normalized to `link`)
 */
export const resolveQuery = z
    .object({
        ...linkInputFields,
        provider: providerEnum.optional(),
        type: resolveEntityEnum.optional(),
    })
    .refine(hasLinkOrUrl, linkRequiredRefinement)
    .transform(({ link, url, provider, type }) => ({
        link: (link ?? url)!,
        provider,
        type,
    }));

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
    limit: paginationFields.limit,
    ...providerQuery.shape,
});

/**
 * Stream query (optional quality + provider)
 */
export const streamQuery = z.object({
    quality: streamQualityEnum.optional(),
    ...providerQuery.shape,
});

export const songRelatedQuery = withPaginationPage({
    by: songRelatedByEnum.default('artist'),
    ...providerQuery.shape,
});

export const browsePaginatedQuery = withPaginationPage({
    language: z.string().trim().min(1).optional(),
    ...providerQuery.shape,
});

export const browseTrendingQuery = withPaginationPage({
    type: browseEntityEnum.default('song'),
    language: z.string().trim().min(1).optional(),
    ...providerQuery.shape,
});

export const yearParam = z.object({
    year: positiveInt(1900, 2100),
});

export const albumsByYearQuery = withPaginationPage({
    year: positiveInt(1900, 2100).optional(),
    language: z.string().trim().min(1).default('hindi'),
    ...providerQuery.shape,
});

export const stationSongsQuery = z.object({
    language: z.string().trim().min(1).default('hindi'),
    limit: paginationFields.limit,
    ...providerQuery.shape,
});

/* ------------------------------ Type Exports ------------------------------ */
export type Provider = z.infer<typeof providerEnum>;
export type SearchType = z.infer<typeof searchTypeEnum>;
export type SortOrder = z.infer<typeof sortOrderEnum>;
export type SortBy = z.infer<typeof sortByEnum>;
export type Pagination = z.infer<typeof paginationQuery>;
