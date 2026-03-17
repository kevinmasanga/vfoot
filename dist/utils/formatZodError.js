"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.formatZodError = void 0;
const formatZodError = (error) => {
    const issue = error.issues[0];
    const field = issue.path.join(".");
    return `Invalid input: ${field ? field + " - " : ""}${issue.message}`;
};
exports.formatZodError = formatZodError;
