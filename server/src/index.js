const http = require('http');

const app = require('./app');
const config = require('./config/config');
const logger = require('./utils/logger');
const { initializeSocket } = require('./realtime/socket');
const { sequelize } = require('./models');

const server = http.createServer(app);
initializeSocket(server);

const PORT = config.get('port');

server.on('error', (error) => {
    logger.error(`Server failed to start on port ${PORT}: ${error.message}`, { stack: error.stack });
    process.exit(1);
});

server.listen(PORT, () => {
    logger.info(`REM-X-CALL Server environment: ${config.get('env')}`);
    logger.info(`REM-X-CALL Server is running on port ${PORT}`);
});

sequelize
    .authenticate()
    .then(() => logger.info('Database connection established'))
    .catch((error) => {
        logger.error(`Database connection failed: ${error.message}`, { stack: error.stack });
    });

let shuttingDown = false;

const shutdown = (reason, exitCode = 0) => {
    if (shuttingDown) {
        return;
    }
    shuttingDown = true;
    logger.info(`Shutting down: ${reason}`);

    const forceExit = setTimeout(() => {
        logger.error('Forced shutdown after timeout');
        process.exit(exitCode || 1);
    }, 10000);
    forceExit.unref();

    server.close(() => {
        sequelize
            .close()
            .catch((error) => logger.error(`Error closing database pool: ${error.message}`, { stack: error.stack }))
            .finally(() => process.exit(exitCode));
    });
};

process.on('unhandledRejection', (reason) => {
    const error = reason instanceof Error ? reason : new Error(String(reason));
    logger.error(`Unhandled promise rejection: ${error.message}`, { stack: error.stack });
    shutdown('unhandled promise rejection', 1);
});

process.on('uncaughtException', (error) => {
    logger.error(`Uncaught exception: ${error.message}`, { stack: error.stack });
    shutdown('uncaught exception', 1);
});

['SIGTERM', 'SIGINT'].forEach((signal) => {
    process.on(signal, () => shutdown(signal));
});
