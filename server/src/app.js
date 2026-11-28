import express from 'express';
import routes from './routes/index.js';
import notFound from './middleware/notFound.js';
import errorHandler from './middleware/errorHandler.js';
import { env } from './config/env.js';

const app = express();

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
  });
  next();
});

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const isAllowed = !origin || 
    origin === env.clientUrl || 
    origin.endsWith('.vercel.app') ||
    origin === 'http://localhost:5173' || 
    origin === 'http://127.0.0.1:5173' ||
    origin === 'http://localhost:3000';

  if (isAllowed && origin) {
    res.set('Access-Control-Allow-Origin', origin);
    res.set('Vary', 'Origin');
    res.set('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.set('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
    res.set('Access-Control-Expose-Headers', 'Retry-After, X-RateLimit-Limit, X-RateLimit-Remaining, X-RateLimit-Reset');
  }

  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

app.use(express.json({ limit: '100kb' }));

app.use((req, res, next) => {
  console.log(`${req.method} ${req.path}`);
  next();
});

app.get('/api/health', (req, res) => res.json({ success: true }));

app.use('/api', routes);
app.use(notFound);
app.use(errorHandler);

export default app;
