import rTracer from 'cls-rtracer';
import { createLogger, format, transports } from 'winston';

const rTracerFormat = format.printf(({ level, message, timestamp, label }) => {
    const rid = rTracer.id();
    return rid
        ? `${timestamp} [${level}](${label}) [request-id: ${rid}]: ${message}`
        : `${timestamp} [${level}](${label}): ${message}`;
});

const logger = createLogger({
    level: 'info',
    format: format.combine(
        format.colorize(),
        format.timestamp({
            format: 'DD/MM/YYYY HH:mm:ss',
        }),
        format.errors({ stack: true }),
        rTracerFormat
    ),
    transports: [new transports.Console()],
});

export default logger;
