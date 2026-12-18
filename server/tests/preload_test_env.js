// Ensures server tests run in test mode even if server/.env sets NODE_ENV=production.
process.env.NODE_ENV = 'test';
