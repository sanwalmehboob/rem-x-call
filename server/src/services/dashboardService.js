const { Op, fn, col, literal } = require('sequelize');
const { CallLog, Contact, User, Company, SubscriptionPlan, Product } = require('../models');
const { getMediaUrl } = require('../utils/mediaUrl');
const { normalizeText, resolvePagination, buildPaginationMeta } = require('../utils/pagination');
const { percentChange, resolvePeriodRange, buildDateRangeWhere } = require('../utils/stats');
const { buildContactSearchWhere } = require('../utils/searchFilters');

const PRODUCT_OVERVIEW_PERIODS = ['7d', '14d', '21d', '30d', '60d', '90d', 'overall'];

/**
 * GET /dashboard/stats?period=30d
 */
const getStats = async ({ period = '30d' } = {}) => {
    const { period: safePeriod, periodStart, previousPeriodStart, previousPeriodEnd } = resolvePeriodRange(period);

    const callWhere = (start, end) => buildDateRangeWhere('startedAt', start, end);

    const totalCalls = await CallLog.count({ where: callWhere(periodStart, null) });
    const previousCalls = previousPeriodStart ? await CallLog.count({ where: callWhere(previousPeriodStart, previousPeriodEnd) }) : 0;

    const followUps = await CallLog.count({
        where: { ...callWhere(periodStart, null), outcome: 'Follow-up' },
    });
    const previousFollowUps = previousPeriodStart ? await CallLog.count({
        where: { ...callWhere(previousPeriodStart, previousPeriodEnd), outcome: 'Follow-up' },
    }) : 0;

    const totalCallsChangePercent = percentChange(totalCalls, previousCalls);
    const followUpsChangePercent = percentChange(followUps, previousFollowUps);

    // 2. Agents Overview
    const totalAgents = await User.count({ where: { role: 'user' } });
    const activeAgents = await User.count({ where: { role: 'user', isActive: true } });

    // 3. Subscriptions Overview
    const totalSubscriptions = await Company.count();
    const activeSubscriptions = await Company.count({ where: { subscriptionStatus: 'active' } });

    // 4. Contacts Overview
    const totalContacts = await Contact.count();
    const activeContacts = await Contact.count({ where: { status: 'active' } });

    return {
        totalCalls,
        totalCallsChangePercent,
        totalCallsChange: totalCallsChangePercent, // Keep compatibility
        followUps,
        followUpsChangePercent,
        followUpsChange: followUpsChangePercent, // Keep compatibility
        agents: { total: totalAgents, active: activeAgents },
        subscriptions: { total: totalSubscriptions, active: activeSubscriptions },
        contacts: { total: totalContacts, active: activeContacts },
        period: safePeriod,
    };
};

/**
 * GET /dashboard/recent-calls?page=1&pageSize=5&search=john
 */
const getRecentCalls = async ({ limit = 5, page = 1, pageSize, search = '', req } = {}) => {
    const { page: safePage, pageSize: safePageSize, offset } = resolvePagination(
        { page, pageSize, limit },
        { defaultPageSize: 5, maxPageSize: 50 }
    );
    const q = normalizeText(search);

    const contactInclude = {
        model: Contact,
        as: 'contact',
        attributes: ['id', 'fullName', 'phone', 'companyName', 'avatarUrl'],
        required: Boolean(q),
    };

    if (q) {
        contactInclude.where = buildContactSearchWhere(q);
    }

    const { rows: calls, count } = await CallLog.findAndCountAll({
        include: [
            contactInclude,
        ],
        order: [['startedAt', 'DESC']],
        limit: safePageSize,
        offset,
    });

    const data = calls.map((call) => {
        const c = call.contact;
        return {
            callId: call.id,
            id: call.id,
            contactId: call.contactId,
            contactName: c ? c.fullName : 'Unknown',
            contactAvatarUrl: c ? getMediaUrl(req, c.avatarUrl) : null,
            phone: c ? c.phone : 'Unknown',
            duration: call.durationSeconds,
            durationSeconds: call.durationSeconds,
            status: call.status,
            direction: 'outbound',
            recordingUrl: getMediaUrl(req, call.recordingUrl),
            calledAt: call.startedAt,
            contact: c ? {
                id: c.id,
                fullName: c.fullName,
                phone: c.phone,
                avatarUrl: getMediaUrl(req, c.avatarUrl),
            } : null,
        };
    });

    return {
        data,
        pagination: buildPaginationMeta({ page: safePage, pageSize: safePageSize, totalItems: count }),
    };
};

/**
 * GET /dashboard/follow-ups?limit=10
 *
 * Returns contacts whose most recent call outcome is "Follow-up" or who have a set followUpDate.
 */
const getFollowUps = async ({ limit = 10, page = 1, pageSize, req } = {}) => {
    const { page: safePage, pageSize: safePageSize, offset } = resolvePagination(
        { page, pageSize, limit },
        { defaultPageSize: 10, maxPageSize: 50 }
    );

    const where = {
        [Op.or]: [
            { followUpDate: { [Op.ne]: null } },
            {
                id: {
                    [Op.in]: literal("(SELECT contactId FROM CallLogs AS c1 WHERE c1.startedAt = (SELECT MAX(c2.startedAt) FROM CallLogs AS c2 WHERE c2.contactId = c1.contactId) AND c1.outcome = 'Follow-up')")
                }
            }
        ]
    };

    const { rows: contacts, count: totalFollowUps } = await Contact.findAndCountAll({
        where,
        order: [['followUpDate', 'DESC'], ['updatedAt', 'DESC']],
        limit: safePageSize,
        offset,
    });

    const data = await Promise.all(
        contacts.map(async (c) => {
            const lastCall = await CallLog.findOne({
                where: { contactId: c.id },
                order: [['startedAt', 'DESC']],
            });

            return {
                contactId: c.id,
                contactName: c.fullName,
                contactAvatarUrl: getMediaUrl(req, c.avatarUrl),
                phone: c.phone,
                followUpDate: c.followUpDate || (lastCall ? new Date(lastCall.startedAt.getTime() + 2 * 24 * 60 * 60 * 1000) : null),
                lastCallDate: lastCall ? lastCall.startedAt : null,
            };
        })
    );

    return {
        totalFollowUps,
        data,
        pagination: buildPaginationMeta({ page: safePage, pageSize: safePageSize, totalItems: totalFollowUps }),
    };
};

const getAgentPerformance = async ({ page = 1, limit = 10 } = {}) => {
    const { page: safePage, pageSize: safeLimit, offset } = resolvePagination(
        { page, limit },
        { defaultPageSize: 10, maxPageSize: 50 }
    );

    // Fetch total count of agents (users with role 'user')
    const totalItems = await User.count({ where: { role: 'user' } });

    // Fetch agents for current page
    const agents = await User.findAll({
        where: { role: 'user' },
        include: [{ model: Company, as: 'company', attributes: ['name'] }],
        limit: safeLimit,
        offset: offset,
    });

    const performance = await Promise.all(
        agents.map(async (agent) => {
            const today = new Date();
            today.setHours(0, 0, 0, 0);

            // Subquery for contacts assigned to this agent
            const contactSubquery = literal(
                `(SELECT id FROM Contacts WHERE assignedAgentId = ${agent.id})`
            );

            const totalCalls = await CallLog.count({
                where: {
                    contactId: { [Op.in]: contactSubquery },
                    startedAt: { [Op.gte]: today },
                },
            });

            const connectedCalls = await CallLog.count({
                where: {
                    contactId: { [Op.in]: contactSubquery },
                    startedAt: { [Op.gte]: today },
                    outcome: 'Connected',
                },
            });

            const connectedPercent = totalCalls > 0 ? (connectedCalls / totalCalls) * 100 : 0;

            return {
                id: agent.id,
                agentName: `${agent.firstName || ''} ${agent.lastName || ''}`.trim() || agent.username,
                company: agent.company?.name || 'N/A',
                callsToday: totalCalls,
                connectedPercent: parseFloat(connectedPercent.toFixed(1)),
                failedPercent: parseFloat((100 - connectedPercent).toFixed(1)),
            };
        })
    );

    return {
        items: performance,
        meta: {
            totalItems,
            itemCount: performance.length,
            itemsPerPage: safeLimit,
            totalPages: Math.ceil(totalItems / safeLimit),
            currentPage: safePage,
        },
    };
};

/**
 * GET /dashboard/product-overview
 * Returns totalProducts, totalProductsChangePercent, soldProducts, soldProductsChangePercent.
 */
const getProductOverview = async ({ period = '30d' } = {}) => {
    const { periodStart, previousPeriodStart, previousPeriodEnd } = resolvePeriodRange(period, {
        allowed: PRODUCT_OVERVIEW_PERIODS,
    });

    const totalProducts = await Product.count();
    const currentProductsAdded = periodStart ? await Product.count({
        where: { createdAt: { [Op.gte]: periodStart } }
    }) : totalProducts;

    const previousProductsAdded = previousPeriodStart ? await Product.count({
        where: { createdAt: { [Op.between]: [previousPeriodStart, previousPeriodEnd] } }
    }) : 0;

    const totalProductsChangePercent = percentChange(currentProductsAdded, previousProductsAdded);

    const soldProducts = await Product.sum('sold') || 0;
    const currentSoldAdded = periodStart ? await Product.sum('sold', {
        where: { updatedAt: { [Op.gte]: periodStart } }
    }) || 0 : soldProducts;

    const previousSoldAdded = previousPeriodStart ? await Product.sum('sold', {
        where: { updatedAt: { [Op.between]: [previousPeriodStart, previousPeriodEnd] } }
    }) || 0 : 0;

    const soldProductsChangePercent = percentChange(currentSoldAdded, previousSoldAdded);

    return {
        totalProducts,
        totalProductsChangePercent,
        soldProducts,
        soldProductsChangePercent,
    };
};

module.exports = {
    getStats,
    getRecentCalls,
    getFollowUps,
    getAgentPerformance,
    getProductOverview,
};
