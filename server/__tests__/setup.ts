// Test setup - runs before all tests
process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-secret-key';
process.env.DB_HOST = 'localhost';
process.env.DB_PORT = '5432';
process.env.DB_NAME = 'influence_test_db';
process.env.DB_USER = 'test_user';
process.env.DB_PASSWORD = 'test_password';
process.env.STRIPE_SECRET_KEY = 'sk_test_fake';
process.env.OPENAI_API_KEY = 'sk-fake';
process.env.CLIENT_URL = 'http://localhost:3000';