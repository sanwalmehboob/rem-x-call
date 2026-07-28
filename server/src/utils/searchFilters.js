const { Op } = require('sequelize');
const { normalizeText } = require('./pagination');

/**
 * Shared `LIKE` search filters used by the list endpoints.
 */

/** `{ [Op.or]: [{ field: { [Op.like]: '%q%' } }, ...] }`, or `{}` when the term is blank. */
const buildLikeOrWhere = (fields, search) => {
    const q = normalizeText(search);
    if (!q) return {};
    return {
        [Op.or]: fields.map((field) => ({ [field]: { [Op.like]: `%${q}%` } })),
    };
};

const CONTACT_SEARCH_FIELDS = ['fullName', 'phone', 'companyName'];

const buildContactSearchWhere = (search) => buildLikeOrWhere(CONTACT_SEARCH_FIELDS, search);

module.exports = {
    buildLikeOrWhere,
    buildContactSearchWhere,
    CONTACT_SEARCH_FIELDS,
};
