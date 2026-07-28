const { Op } = require('sequelize');

/**
 * Shared period/percentage helpers for the stats & overview endpoints.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

const PERIOD_DAYS = {
    '7d': 7,
    '14d': 14,
    '21d': 21,
    '30d': 30,
    '60d': 60,
    '90d': 90,
};

const DEFAULT_PERIODS = ['30d', '60d', '90d', 'overall'];

/** Percentage change between two counts, rounded to one decimal. */
const percentChange = (current, previous) => {
    if (previous === 0 && current === 0) return 0;
    if (previous === 0) return 100;
    return parseFloat((((current - previous) / previous) * 100).toFixed(1));
};

/**
 * Validate a period string and derive the current/previous window boundaries.
 * All boundaries are null for 'overall' (no date filtering).
 * @param {string} period
 * @param {Object} [opts]
 * @param {string[]} [opts.allowed] Accepted period strings.
 * @param {string} [opts.fallback] Period used when the input is not allowed.
 * @returns {{ period: string, days: number|null, periodStart: Date|null, previousPeriodStart: Date|null, previousPeriodEnd: Date|null }}
 */
const resolvePeriodRange = (period, { allowed = DEFAULT_PERIODS, fallback = '30d' } = {}) => {
    const safePeriod = allowed.includes(period) ? period : fallback;
    const days = PERIOD_DAYS[safePeriod] || null;
    if (!days) {
        return {
            period: safePeriod,
            days: null,
            periodStart: null,
            previousPeriodStart: null,
            previousPeriodEnd: null,
        };
    }
    const now = Date.now();
    const periodStart = new Date(now - days * DAY_MS);
    return {
        period: safePeriod,
        days,
        periodStart,
        previousPeriodStart: new Date(now - 2 * days * DAY_MS),
        previousPeriodEnd: periodStart,
    };
};

/**
 * Where-clause fragment restricting `field` to the [start, end) window.
 * Omits the field entirely when both bounds are null.
 */
const buildDateRangeWhere = (field, start, end) => {
    if (start && end) {
        return { [field]: { [Op.between]: [start, end] } };
    }
    if (start) {
        return { [field]: { [Op.gte]: start } };
    }
    if (end) {
        return { [field]: { [Op.lt]: end } };
    }
    return {};
};

module.exports = {
    DAY_MS,
    PERIOD_DAYS,
    percentChange,
    resolvePeriodRange,
    buildDateRangeWhere,
};
