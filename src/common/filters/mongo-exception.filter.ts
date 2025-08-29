import {
    ArgumentsHost,
    Catch,
    ExceptionFilter,
    HttpException,
} from '@nestjs/common';
import { mapMongoError } from '../exceptions/mongo-exception.util';

/**
 * Catches raw Mongo/Mongoose errors globally and converts them to HttpExceptions.
 */
@Catch()
export class MongoExceptionFilter implements ExceptionFilter {
    catch(exception: any, host: ArgumentsHost) {
        const ctx = host.switchToHttp();
        const res = ctx.getResponse();
        const req = ctx.getRequest();

        // If it's already an HttpException, just use it
        const httpException: HttpException =
            exception instanceof HttpException
                ? exception
                : mapMongoError(exception);

        const status = httpException.getStatus();
        const response = httpException.getResponse();

        res.status(status).json({
            statusCode: status,
            path: req?.url,
            ...(typeof response === 'string'
                ? { message: response }
                : response),
        });
    }
}
