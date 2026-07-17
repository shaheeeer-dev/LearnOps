"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
exports.createError = createError;
const logger_1 = require("../config/logger");
function errorHandler(err, _req, res, _next) {
    const statusCode = err.statusCode || 500;
    const message = statusCode === 500 && process.env.NODE_ENV === 'production'
        ? 'Internal server error'
        : err.message;
    logger_1.logger.error({ err, statusCode }, 'Request error');
    res.status(statusCode).json({
        success: false,
        error: message,
        code: err.code,
        ...(process.env.NODE_ENV !== 'production' && { stack: err.stack }),
    });
}
function createError(message, statusCode = 400, code) {
    const err = new Error(message);
    err.statusCode = statusCode;
    err.code = code;
    return err;
}
//# sourceMappingURL=errorHandler.js.map