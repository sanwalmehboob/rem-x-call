const { Op } = require('sequelize');
const { User } = require('../models');
const { buildLikeOrWhere } = require('../utils/searchFilters');

const AGENT_SEARCH_FIELDS = ['username', 'email', 'firstName', 'lastName'];

/**
 * Company ids whose agent account matches the search term, so companies can be
 * found by their agent's name/email as well as by company name.
 * @param {string} search
 * @returns {Promise<number[]>}
 */
const findCompanyIdsMatchingAgentSearch = async (search) => {
    if (!search) return [];
    const agentRows = await User.findAll({
        where: {
            role: 'user',
            companyId: { [Op.ne]: null },
            ...buildLikeOrWhere(AGENT_SEARCH_FIELDS, search),
        },
        attributes: ['companyId'],
        raw: true,
    });
    return [...new Set(agentRows.map((r) => r.companyId).filter(Boolean))];
};

/**
 * Where clause matching companies by name or by their agent's details.
 * @param {string} search
 * @returns {Promise<Object|undefined>} undefined when the term is blank.
 */
const buildCompanySearchWhere = async (search) => {
    if (!search) return undefined;
    const agentCompanyIds = await findCompanyIdsMatchingAgentSearch(search);
    return {
        [Op.or]: [
            { name: { [Op.like]: `%${search}%` } },
            ...(agentCompanyIds.length ? [{ id: { [Op.in]: agentCompanyIds } }] : []),
        ],
    };
};

module.exports = {
    AGENT_SEARCH_FIELDS,
    findCompanyIdsMatchingAgentSearch,
    buildCompanySearchWhere,
};
