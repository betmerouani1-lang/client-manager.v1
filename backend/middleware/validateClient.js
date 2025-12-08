// middleware/validateClient.js
/**
 * Validation middleware for client operations
 * Ensures all input data meets requirements before reaching the controller
 */

const validator = require('validator');

/**
 * Validates email format
 */
const isValidEmail = (email) => {
    if (!email) return true; // Email is optional
    // Trim email before validation as validator.isEmail doesn't accept spaces
    const trimmedEmail = typeof email === 'string' ? email.trim() : email;
    return validator.isEmail(trimmedEmail);
};

/**
 * Validates that a string is not empty after trimming
 */
const isNonEmptyString = (value) => {
    return typeof value === 'string' && value.trim().length > 0;
};

/**
 * Validates enum values
 */
const isValidEnum = (value, allowedValues) => {
    return allowedValues.includes(value);
};

/**
 * Middleware to validate client creation
 */
const validateCreateClient = (req, res, next) => {
    const { firstName, lastName, phone, email, category, status, tags } = req.body;
    const errors = [];

    // Required fields
    if (!firstName || !isNonEmptyString(firstName)) {
        errors.push('firstName is required and must be a non-empty string');
    }
    if (!lastName || !isNonEmptyString(lastName)) {
        errors.push('lastName is required and must be a non-empty string');
    }
    if (!phone || !isNonEmptyString(phone)) {
        errors.push('phone is required and must be a non-empty string');
    }

    // Field length limits
    if (firstName && firstName.length > 100) {
        errors.push('firstName must not exceed 100 characters');
    }
    if (lastName && lastName.length > 100) {
        errors.push('lastName must not exceed 100 characters');
    }

    // Email format validation (optional field)
    if (email && !isValidEmail(email)) {
        errors.push('email must be a valid email address');
    }

    // Category enum validation (optional, but must be valid if provided)
    if (category && !isValidEnum(category, ['regular', 'vip', 'corporate'])) {
        errors.push('category must be one of: regular, vip, corporate');
    }

    // Status enum validation (optional, but must be valid if provided)
    if (status && !isValidEnum(status, ['active', 'inactive', 'blocked'])) {
        errors.push('status must be one of: active, inactive, blocked');
    }

    // Tags validation (optional, but must be array if provided)
    if (tags !== undefined && !Array.isArray(tags)) {
        errors.push('tags must be an array');
    }

    // If there are validation errors, return 400
    if (errors.length > 0) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors
        });
    }

    next();
};

/**
 * Middleware to validate client update
 */
const validateUpdateClient = (req, res, next) => {
    const { firstName, lastName, phone, email, category, status, tags } = req.body;
    const errors = [];

    // At least one field should be provided for update
    const hasFields = firstName || lastName || phone || email || category || status || tags ||
        req.body.wilaya !== undefined || req.body.notes !== undefined;

    if (!hasFields) {
        return res.status(400).json({
            error: 'At least one field must be provided for update'
        });
    }

    // Validate provided fields (all optional in update)
    if (firstName !== undefined) {
        if (!isNonEmptyString(firstName)) {
            errors.push('firstName must be a non-empty string');
        }
        if (firstName.length > 100) {
            errors.push('firstName must not exceed 100 characters');
        }
    }

    if (lastName !== undefined) {
        if (!isNonEmptyString(lastName)) {
            errors.push('lastName must be a non-empty string');
        }
        if (lastName.length > 100) {
            errors.push('lastName must not exceed 100 characters');
        }
    }

    if (phone !== undefined && !isNonEmptyString(phone)) {
        errors.push('phone must be a non-empty string');
    }

    if (email !== undefined && email !== '' && !isValidEmail(email)) {
        errors.push('email must be a valid email address');
    }

    if (category !== undefined && !isValidEnum(category, ['regular', 'vip', 'corporate'])) {
        errors.push('category must be one of: regular, vip, corporate');
    }

    if (status !== undefined && !isValidEnum(status, ['active', 'inactive', 'blocked'])) {
        errors.push('status must be one of: active, inactive, blocked');
    }

    if (tags !== undefined && !Array.isArray(tags)) {
        errors.push('tags must be an array');
    }

    // If there are validation errors, return 400
    if (errors.length > 0) {
        return res.status(400).json({
            error: 'Validation failed',
            details: errors
        });
    }

    next();
};

module.exports = {
    validateCreateClient,
    validateUpdateClient
};
