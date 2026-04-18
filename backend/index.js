import express from 'express';
import cors from 'cors';
import bodyParser from 'body-parser';
import { runMigrations } from './db.js';
import { startIndexer } from './indexer.js';
import { startRelayer } from './relayer.js'; // Added Relayer import
import apiRoutes from './api.js';

const app = express();
const PORT = 4000;

app.use(cors());
app.use(bodyParser.json());

// Routes
app.use('/api', apiRoutes);

const startServer = async () => {
    // 1. Run DB migrations
    await runMigrations();
    
    // 2. Start Background Services
    startIndexer();
    startRelayer(); // Added Relayer execution

    app.listen(PORT, () => {
        console.log(`🚀 Relayer API & Services running at http://localhost:${PORT}`);
    });
};

startServer();