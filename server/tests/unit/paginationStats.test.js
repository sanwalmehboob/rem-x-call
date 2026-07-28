const { resolvePagination, buildPaginationMeta, normalizeText } = require('../../src/utils/pagination');
const { percentChange, resolvePeriodRange } = require('../../src/utils/stats');

describe('pagination utils', () => {
    it('falls back to the configured default page size', () => {
        expect(resolvePagination({})).toEqual({ page: 1, pageSize: 20, offset: 0 });
        expect(resolvePagination({}, { defaultPageSize: 5 })).toEqual({ page: 1, pageSize: 5, offset: 0 });
    });

    it('caps the page size and computes the offset', () => {
        expect(resolvePagination({ page: '3', pageSize: '500' })).toEqual({ page: 3, pageSize: 100, offset: 200 });
        expect(resolvePagination({ page: '2', pageSize: '10' })).toEqual({ page: 2, pageSize: 10, offset: 10 });
    });

    it('derives the page from a legacy limit/offset pair', () => {
        expect(resolvePagination({ limit: '10', offset: '20' })).toEqual({ page: 3, pageSize: 10, offset: 20 });
    });

    it('ignores invalid values', () => {
        expect(resolvePagination({ page: '-1', pageSize: 'abc' })).toEqual({ page: 1, pageSize: 20, offset: 0 });
    });

    it('builds pagination metadata with at least one page', () => {
        expect(buildPaginationMeta({ page: 1, pageSize: 20, totalItems: 0 })).toEqual({
            page: 1,
            pageSize: 20,
            totalItems: 0,
            totalPages: 1,
        });
        expect(buildPaginationMeta({ page: 2, pageSize: 20, totalItems: 41 }).totalPages).toBe(3);
    });

    it('normalizes text input', () => {
        expect(normalizeText('  hi  ')).toBe('hi');
        expect(normalizeText(null)).toBe('');
        expect(normalizeText(42)).toBe('42');
    });
});

describe('stats utils', () => {
    it('computes percentage change', () => {
        expect(percentChange(0, 0)).toBe(0);
        expect(percentChange(5, 0)).toBe(100);
        expect(percentChange(150, 100)).toBe(50);
        expect(percentChange(50, 100)).toBe(-50);
    });

    it('resolves period windows and falls back for unsupported periods', () => {
        const range = resolvePeriodRange('7d', { allowed: ['7d', '30d'] });
        expect(range.period).toBe('7d');
        expect(range.days).toBe(7);
        expect(range.previousPeriodEnd).toEqual(range.periodStart);

        expect(resolvePeriodRange('nope').period).toBe('30d');
        expect(resolvePeriodRange('all', { allowed: ['all'], fallback: 'all' })).toEqual({
            period: 'all',
            days: null,
            periodStart: null,
            previousPeriodStart: null,
            previousPeriodEnd: null,
        });
    });
});
