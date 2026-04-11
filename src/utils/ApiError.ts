/**
 * Custom Error class for API specific errors
 * Allows passing a status code along with the error message
 */
export class ApiError extends Error {
    public statusCode: number;
    public success: boolean;

    constructor(statusCode: number, message: string) {
        super(message);
        this.statusCode = statusCode;
        this.success = false;
        
        // Ensure the error name is correctly set
        Object.setPrototypeOf(this, ApiError.prototype);
        Error.captureStackTrace(this, this.constructor);
    }
}
