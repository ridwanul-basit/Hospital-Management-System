import { ExceptionFilter, Catch, ArgumentsHost, HttpException, HttpStatus } from '@nestjs/common';
import { Response } from 'express';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message = exception instanceof Error ? exception.message : 'Internal server error';

    // Write to debug_log.txt with absolute path
    const fs = require('fs');
    const path = require('path');
    const logFilePath = path.join(process.cwd(), 'debug_log.txt');
    const logMessage = `[FILTER ERROR] ${new Date().toISOString()} - Status: ${status} - Path: ${request.url} - Message: ${message}\n`;
    
    console.log(`[DEBUG] WRITING ERROR TO: ${logFilePath}`);
    fs.appendFileSync(logFilePath, logMessage);

    console.error('[GLOBAL ERROR]:', exception);

    response.status(status).json({
      statusCode: status,
      timestamp: new Date().toISOString(),
      path: request.url,
      message,
    });
  }
}
