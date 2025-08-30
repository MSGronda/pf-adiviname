import rTracer from 'cls-rtracer';
import { createLogger, format, transports } from 'winston';
import Environment from '../environment/environment';

const rTracerFormat = format.printf(({ level, message, timestamp, label, ...meta }) => {
    const rid = rTracer.id();
    // Only include metadata if there are actual properties (excluding undefined/empty objects)
    const hasMetadata =
        meta &&
        Object.keys(meta).length > 0 &&
        Object.values(meta).some(
            val =>
                val !== undefined &&
                val !== null &&
                (typeof val !== 'object' || Object.keys(val).length > 0)
        );

    const metaStr = hasMetadata ? ` ${JSON.stringify(meta)}` : '';

    return rid
        ? `${timestamp} [${level}](${label}) [request-id: ${rid}]: ${message}${metaStr}`
        : `${timestamp} [${level}](${label}): ${message}${metaStr}`;
});

const logger = createLogger({
    level: Environment.logLevel,
    format: format.combine(
        format.colorize(),
        format.timestamp({
            format: 'DD/MM/YYYY HH:mm:ss',
        }),
        format.errors({ stack: true }),
        rTracerFormat
    ),
    transports: [
        new transports.Console({
            format: format.combine(
                format.colorize(),
                format.timestamp({
                    format: 'DD/MM/YYYY HH:mm:ss',
                }),
                format.errors({ stack: true }),
                rTracerFormat
            ),
        }),
    ],
});

// Add convenience methods for different log levels
export const log = {
    info: (message: string, meta?: any) => logger.info(message, meta),
    error: (message: string, meta?: any) => logger.error(message, meta),
    warn: (message: string, meta?: any) => logger.warn(message, meta),
    debug: (message: string, meta?: any) => logger.debug(message, meta),
    verbose: (message: string, meta?: any) => logger.verbose(message, meta),
};

export default logger;
