/**
 * Shared query-normalisation and pagination helpers for list endpoints.
 */

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 100;

/** Trimmed string for any input (non-strings become ''). */
const normalizeText = (value) => (typeof value === 'string' ? value.trim() : String(value ?? '').trim());

const toPositiveInt = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed <= 0) return fallback;
    return parsed;
};

const toNonNegativeInt = (value, fallback) => {
    const parsed = Number.parseInt(value, 10);
    if (Number.isNaN(parsed) || parsed < 0) return fallback;
    return parsed;
};

/**
 * Clamp page/pageSize query params and derive the SQL offset.
 * `offset` may be supplied instead of `page` (legacy clients).
 * @returns {{ page: number, pageSize: number, offset: number }}
 */
const resolvePagination = (
    { page, pageSize, limit, offset } = {},
    { defaultPageSize = DEFAULT_PAGE_SIZE, maxPageSize = MAX_PAGE_SIZE } = {}
) => {
    const safePageSize = Math.min(toPositiveInt(pageSize, toPositiveInt(limit, defaultPageSize)), maxPageSize);
    const fallbackPage = Math.floor(toNonNegativeInt(offset, 0) / safePageSize) + 1;
    const safePage = toPositiveInt(page, fallbackPage);
    return {
        page: safePage,
        pageSize: safePageSize,
        offset: (safePage - 1) * safePageSize,
    };
};

/**
 * Pagination envelope returned alongside list results.
 */
const buildPaginationMeta = ({ page, pageSize, totalItems }) => ({
    page,
    pageSize,
    totalItems,
    totalPages: Math.max(1, Math.ceil(totalItems / pageSize)),
});

module.exports = {
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE,
    normalizeText,
    toPositiveInt,
    toNonNegativeInt,
    resolvePagination,
    buildPaginationMeta,
};
