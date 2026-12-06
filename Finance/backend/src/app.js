const express = require('express');
const cors = require('cors');
const swaggerUi = require('swagger-ui-express');

const config = require('./config');
const swaggerSpec = require('./docs/swagger');
const requestLogger = require('./middlewares/requestLogger');
const notFound = require('./middlewares/notFound');
const errorHandler = require('./middlewares/errorHandler');
const systemRoutes = require('./routes/system.routes');
const apiRoutes = require('./routes');

const app = express();

app.use(cors({ origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',') }));
app.use(express.json({ limit: '1mb' }));
app.use(requestLogger);

// Swagger UI + file OpenAPI thô
app.get('/api-docs.json', (req, res) => res.json(swaggerSpec));
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpec, { customSiteTitle: `${config.displayName} API` }));

app.use('/', systemRoutes); // /, /health, /logs
app.use('/', apiRoutes); // API nghiệp vụ riêng của từng dịch vụ

app.use(notFound);
app.use(errorHandler);

module.exports = app;
