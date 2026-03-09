/**
 * TotiBase Backend Application
 * Express app configuration with modular routes
 */

import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

// Middleware
import { requestLogger } from './middleware/logger.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';

// Routes
import workflowRoutes from './routes/workflows.js';
import agentRoutes from './routes/agents.js';
import worldidRoutes from './routes/worldid.js';
import contractRoutes from './routes/contracts.js';
import walletRoutes from './routes/wallet.js';

dotenv.config();

const app = express();

// ==================== MIDDLEWARE ====================

app.use(cors());
app.use(express.json());
app.use(requestLogger);

// ==================== HEALTH CHECK ====================

app.get('/health', (req, res) => {
  res.json({
    status: 'healthy',
    timestamp: Date.now(),
    version: '2.0.0',
    services: {
      creWorkflows: 'active',
      agentService: 'active',
      worldId: 'active',
    },
  });
});

// ==================== API ROUTES ====================

app.use('/api/workflows', workflowRoutes);
app.use('/api/agents', agentRoutes);
app.use('/api/worldid', worldidRoutes);
app.use('/api/contracts', contractRoutes);
app.use('/api/wallet', walletRoutes);

// ==================== ERROR HANDLING ====================

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
