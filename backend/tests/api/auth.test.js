const request = require('supertest');
const app = require('../testApp');
const User = require('../../models/User');
const { generateUser } = require('../helpers/testData');
const {
    expectSuccess,
    expectValidationError,
    expectUnauthorized,
    expectProperties
} = require('../helpers/apiHelpers');

describe('Authentication API Tests', () => {
    describe('POST /auth/login', () => {
        let testUser;
        const testPassword = 'password123';

        beforeEach(async () => {
            // Create test user
            testUser = await generateUser('admin', {
                username: 'testadmin',
                password: testPassword
            });
            await User.create(testUser);
        });

        it('should login successfully with valid credentials', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'testadmin',
                    password: testPassword
                });

            expectSuccess(response);
            expect(response.body).toHaveProperty('token');
            expect(response.body).toHaveProperty('user');
            expect(response.body.user.username).toBe('testadmin');
            expect(response.body.user.role).toBe('admin');
            expect(response.body.user).not.toHaveProperty('password');
        });

        it('should fail login with invalid username', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'nonexistent',
                    password: testPassword
                });

            expectUnauthorized(response);
            expect(response.body).toHaveProperty('error');
        });

        it('should fail login with invalid password', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'testadmin',
                    password: 'wrongpassword'
                });

            expectUnauthorized(response);
            expect(response.body).toHaveProperty('error');
        });

        it('should fail login with missing credentials', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({});

            expectValidationError(response);
        });

        it('should fail login with empty username', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: '',
                    password: testPassword
                });

            expectValidationError(response);
        });

        it('should fail login with empty password', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'testadmin',
                    password: ''
                });

            expectValidationError(response);
        });

        it('should return correct user role in token', async () => {
            const directorUser = await generateUser('director', {
                username: 'testdirector',
                password: testPassword
            });
            await User.create(directorUser);

            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'testdirector',
                    password: testPassword
                });

            expectSuccess(response);
            expect(response.body.user.role).toBe('director');
        });

        it('should handle SQL injection attempts safely', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: "admin' OR '1'='1",
                    password: "password' OR '1'='1"
                });

            expectUnauthorized(response);
        });

        it('should handle special characters in credentials', async () => {
            const specialUser = await generateUser('admin', {
                username: 'user@test.com',
                password: 'P@ssw0rd!#$'
            });
            await User.create(specialUser);

            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'user@test.com',
                    password: 'P@ssw0rd!#$'
                });

            expectSuccess(response);
        });
    });

    describe('Token Validation', () => {
        it('should reject requests without token', async () => {
            const response = await request(app)
                .get('/clients');

            expectUnauthorized(response);
        });

        it('should reject requests with invalid token', async () => {
            const response = await request(app)
                .get('/clients')
                .set('Authorization', 'Bearer invalid-token');

            expectUnauthorized(response);
        });

        it('should reject requests with expired token', async () => {
            // This would require mocking JWT expiration
            // Placeholder for future implementation
        });

        it('should accept requests with valid token', async () => {
            const testUser = await generateUser('admin', {
                username: 'tokentest',
                password: 'password123'
            });
            await User.create(testUser);

            const loginResponse = await request(app)
                .post('/auth/login')
                .send({
                    username: 'tokentest',
                    password: 'password123'
                });

            const token = loginResponse.body.token;

            const response = await request(app)
                .get('/clients')
                .set('Authorization', `Bearer ${token}`);

            // Should not be unauthorized (might be 200 or 404 depending on data)
            expect(response.status).not.toBe(401);
        });
    });

    describe('Role-Based Access Control', () => {
        let adminToken, directorToken, architectToken;

        beforeEach(async () => {
            // Create users with different roles
            const admin = await generateUser('admin', {
                username: 'admin_rbac',
                password: 'password123'
            });
            const director = await generateUser('director', {
                username: 'director_rbac',
                password: 'password123'
            });
            const architect = await generateUser('architect', {
                username: 'architect_rbac',
                password: 'password123'
            });

            await User.create(admin);
            await User.create(director);
            await User.create(architect);

            // Get tokens
            const adminLogin = await request(app)
                .post('/auth/login')
                .send({ username: 'admin_rbac', password: 'password123' });
            adminToken = adminLogin.body.token;

            const directorLogin = await request(app)
                .post('/auth/login')
                .send({ username: 'director_rbac', password: 'password123' });
            directorToken = directorLogin.body.token;

            const architectLogin = await request(app)
                .post('/auth/login')
                .send({ username: 'architect_rbac', password: 'password123' });
            architectToken = architectLogin.body.token;
        });

        it('should allow admin access to all resources', async () => {
            const response = await request(app)
                .get('/clients')
                .set('Authorization', `Bearer ${adminToken}`);

            expect(response.status).not.toBe(403);
        });

        it('should allow director access to appropriate resources', async () => {
            const response = await request(app)
                .get('/clients')
                .set('Authorization', `Bearer ${directorToken}`);

            expect(response.status).not.toBe(403);
        });

        it('should restrict architect access to appropriate resources', async () => {
            const response = await request(app)
                .get('/architects')
                .set('Authorization', `Bearer ${architectToken}`);

            // Architects should be able to view architects
            expect(response.status).not.toBe(403);
        });
    });

    describe('Security Tests', () => {
        it('should not expose password in responses', async () => {
            const testUser = await generateUser('admin', {
                username: 'securitytest',
                password: 'password123'
            });
            await User.create(testUser);

            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'securitytest',
                    password: 'password123'
                });

            expectSuccess(response);
            expect(response.body.user).not.toHaveProperty('password');
            expect(JSON.stringify(response.body)).not.toContain('$2b$'); // bcrypt hash prefix
        });

        it('should rate limit login attempts', async () => {
            // This would require testing rate limiting middleware
            // Placeholder for future implementation
        });

        it('should handle concurrent login requests', async () => {
            const testUser = await generateUser('admin', {
                username: 'concurrent',
                password: 'password123'
            });
            await User.create(testUser);

            const requests = Array(5).fill(null).map(() =>
                request(app)
                    .post('/auth/login')
                    .send({
                        username: 'concurrent',
                        password: 'password123'
                    })
            );

            const responses = await Promise.all(requests);

            responses.forEach(response => {
                expectSuccess(response);
                expect(response.body).toHaveProperty('token');
            });
        });
    });

    describe('Edge Cases', () => {
        it('should handle very long usernames', async () => {
            const longUsername = 'a'.repeat(1000);
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: longUsername,
                    password: 'password123'
                });

            expect(response.status).toBeGreaterThanOrEqual(400);
        });

        it('should handle very long passwords', async () => {
            const longPassword = 'a'.repeat(1000);
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 'testuser',
                    password: longPassword
                });

            expect(response.status).toBeGreaterThanOrEqual(400);
        });

        it('should handle null values', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: null,
                    password: null
                });

            expectValidationError(response);
        });

        it('should handle undefined values', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: undefined,
                    password: undefined
                });

            expectValidationError(response);
        });

        it('should handle non-string values', async () => {
            const response = await request(app)
                .post('/auth/login')
                .send({
                    username: 12345,
                    password: true
                });

            expect(response.status).toBeGreaterThanOrEqual(400);
        });
    });
});
