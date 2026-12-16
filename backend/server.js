import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import session from 'express-session';
import passport from 'passport';
import path from 'path';
import { fileURLToPath } from 'url';

import { initDB } from './db/index.js';
import { swaggerUi, swaggerSpecs } from './config/swagger.js';

import authRoutes from './routes/auth.js';
import usersRoutes from './routes/users.js';
import tasksRoutes from './routes/tasks.js';
import topicsRoutes from './routes/topics.js';
import settingsRoutes from './routes/settings.js';
import integrationsRoutes from './routes/integrations.js';
import adminRoutes from './routes/admin.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const app = express();
const server = http.createServer(app);
const io = new Server(server);
const PORT = process.env.PORT || 3000;

app.set('io', io); // make io available in routes via req.app.get('io')

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(session({ secret: process.env.SESSION_SECRET || 'ghost_palette_secret_key', resave: false, saveUninitialized: false }));

app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerSpecs));
app.use(passport.initialize());
app.use(passport.session());

initDB();

app.use('/auth', authRoutes);
app.use('/api', usersRoutes);
app.use('/api/tasks', tasksRoutes);
app.use('/api/topics', topicsRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api', integrationsRoutes);
app.use('/api/admin', adminRoutes);

// Temporary standalone side project: /piano/ (completely independent, safe to delete)
app.use('/piano', (req, res, next) => {
    if (req.originalUrl === '/piano') {
        return res.redirect(302, '/piano/');
    }
    next();
}, express.static(path.join(__dirname, '../piano'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));

// Standalone pure client-side sheet music trainer: /pianoteacher/ (zero server uploads, local IndexedDB cache)
app.use('/pianoteacher', (req, res, next) => {
    if (req.originalUrl === '/pianoteacher') {
        return res.redirect(302, '/pianoteacher/');
    }
    next();
}, express.static(path.join(__dirname, '../pianoteacher'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));

// Serve development environment build at /dev
app.use('/dev', express.static(path.join(__dirname, '../dev/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/dev/assets/*', (req, res) => res.status(404).end());
app.get(['/dev', '/dev/*'], (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../dev/dist', 'index.html'));
});

// Update path to serve frontend build output from the correct directory relative to backend
app.use(express.static(path.join(__dirname, '../frontend/dist'), {
    setHeaders: (res, filePath) => {
        if (filePath.endsWith('index.html')) {
            res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
        }
    }
}));
app.get('/assets/*', (req, res) => res.status(404).end());
app.get('*', (req, res) => {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.sendFile(path.join(__dirname, '../frontend/dist', 'index.html'));
});

server.listen(PORT, () => console.log(`[v30.4 Handwriting] Server Running. Port: ${PORT}`));
