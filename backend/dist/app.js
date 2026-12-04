import express from 'express';
import helmet from 'helmet';
import cors from 'cors';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import path from 'path';
import { fileURLToPath } from 'url';
import { config } from './config/index.js';
import { routes } from './interfaces/routes/index.js';
import { errorHandler } from './interfaces/middlewares/errorHandler.js';
import { requestLogger } from './interfaces/middlewares/requestLogger.js';
import { verifyCookieOrigin } from './interfaces/middlewares/verifyCookieOrigin.js';
import { setupSwagger } from './config/swagger.js';
import { pool } from './infrastructure/db/pool.js';
import { logger } from './utils/logger.js';
const processStartedAt = new Date().toISOString();
async function getHealthDetails() {
    const databaseCheckStartedAt = performance.now();
    let database;
    try {
        await pool.execute('SELECT 1');
        database = {
            status: 'ok',
            latencyMs: Math.round(performance.now() - databaseCheckStartedAt),
        };
    }
    catch (error) {
        logger.error('Health check could not reach the database', {
            error: error instanceof Error ? error.message : String(error),
        });
        database = {
            status: 'error',
            latencyMs: Math.round(performance.now() - databaseCheckStartedAt),
        };
    }
    const memory = process.memoryUsage();
    return {
        status: database.status === 'ok' ? 'ok' : 'degraded',
        timestamp: new Date().toISOString(),
        startedAt: processStartedAt,
        uptimeSeconds: Math.floor(process.uptime()),
        runtime: {
            nodeVersion: process.version,
            v8Version: process.versions.v8,
            platform: process.platform,
            architecture: process.arch,
        },
        process: {
            pid: process.pid,
            memoryUsageBytes: {
                rss: memory.rss,
                heapTotal: memory.heapTotal,
                heapUsed: memory.heapUsed,
                external: memory.external,
                arrayBuffers: memory.arrayBuffers,
            },
        },
        dependencies: { database },
    };
}
export function createApp() {
    const app = express();
    const backendRoot = path.dirname(fileURLToPath(import.meta.url));
    app.use(helmet({
        contentSecurityPolicy: false,
        crossOriginResourcePolicy: false, // Allow images to be loaded from frontend
    }));
    app.use(cors({
        origin: config.cors.origins,
        credentials: true,
    }));
    app.use(compression());
    app.use(express.json({ limit: '10mb' })); // Increased for base64 image uploads
    app.use(express.urlencoded({ extended: true, limit: '10mb' }));
    app.use(cookieParser());
    app.use('/api', verifyCookieOrigin);
    // Serve uploaded files statically with CORS headers
    app.use('/uploads', (_req, res, next) => {
        res.header('Access-Control-Allow-Origin', '*');
        res.header('Cross-Origin-Resource-Policy', 'cross-origin');
        next();
    }, express.static(path.join(backendRoot, '..', 'uploads')));
    app.use(requestLogger);
    app.get('/health', async (_req, res) => {
        res.set('Cache-Control', 'no-store');
        res.json(await getHealthDetails());
    });
    app.get('/health/ready', async (_req, res) => {
        res.set('Cache-Control', 'no-store');
        const health = await getHealthDetails();
        const isReady = health.dependencies.database.status === 'ok';
        res.status(isReady ? 200 : 503).json(health);
    });
    app.get('/metrics', (_req, res) => {
        res.json({
            uptime: process.uptime(),
            memory: process.memoryUsage(),
            timestamp: new Date().toISOString(),
        });
    });
    setupSwagger(app);
    app.use('/api', routes);
    app.use(errorHandler);
    return app;
}
//# sourceMappingURL=app.js.map