import {
    BadRequestException,
    ConflictException,
    HttpException,
    InternalServerErrorException,
    NotFoundException,
} from '@nestjs/common';

/**
 * Convert raw Mongo/Mongoose errors into clean NestJS HttpExceptions.
 */
export function mapMongoError(error: any): HttpException {
    // Duplicate key error (E11000)
    if (error?.code === 11000 || error?.codeName === 'DuplicateKey') {
        const fields = Object.keys(error.keyValue || {});
        const msg = fields.length
            ? `Duplicate value for unique field(s): ${fields.join(', ')}`
            : 'Duplicate key error';
        return new ConflictException(msg);
    }

    // Missing index for $text
    if (error?.code === 27 || error?.codeName === 'IndexNotFound') {
        return new BadRequestException(
            'Text search requires a text index. Create one or use regex search.',
        );
    }

    // Mongoose CastError (e.g., invalid ObjectId)
    if (error?.name === 'CastError') {
        return new BadRequestException(
            `Invalid value for field "${error?.path}": ${error?.value}`,
        );
    }

    // Mongoose ValidationError
    if (error?.name === 'ValidationError' && error?.errors) {
        const messages = Object.values(error.errors)
            .map((e: any) => e?.message)
            .filter(Boolean);
        return new BadRequestException(
            messages.length ? messages.join('; ') : 'Validation failed',
        );
    }

    // Not found hints
    if (
        error?.name === 'DocumentNotFoundError' ||
        /not\s*found/i.test(String(error?.message || ''))
    ) {
        return new NotFoundException(error?.message || 'Document not found');
    }

    // Default fallback
    return new InternalServerErrorException(
        error?.message || 'Unexpected database error',
    );
}
