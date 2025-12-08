const request = require('supertest');
const app = require('../testApp');
const Client = require('../../models/Client');
const User = require('../../models/User');
const bcrypt = require('bcrypt');
const { generateUser, generateClient, generateMultiple } = require('../helpers/testData');
const {
    loginUser,
    authGet,
    authPost,
    authPut,
    authDelete,
    expectSuccess,
    expectValidationError,
    expectNotFound,
    expectUnauthorized,
    createTestContext
} = require('../helpers/apiHelpers');

describe('Client API Tests', () => {
    let authToken;
    // testUser is not needed for admin login as it uses env var

    beforeEach(async () => {
        // Setup Admin Password for testing
        const adminPassword = 'password123';
        process.env.ADMIN_PASSWORD_HASH = await bcrypt.hash(adminPassword, 10);

        // Login as admin
        authToken = await loginUser(app, null, adminPassword, 'admin');
    });

    describe('POST /clients - Create Client', () => {
        it('should create a new client with valid data', async () => {
            const clientData = generateClient();

            const response = await authPost(app, '/clients', authToken, clientData);

            expectSuccess(response);
            expect(response.body).toHaveProperty('_id');
            expect(response.body.firstName).toBe(clientData.firstName);
            expect(response.body.lastName).toBe(clientData.lastName);
            expect(response.body.phone).toBe(clientData.phone);
            expect(response.body.email).toBe(clientData.email);
        });

        it('should create client with minimal required fields', async () => {
            const minimalClient = {
                firstName: 'Jean',
                lastName: 'Dupont',
                phone: '0555123456'
            };

            const response = await authPost(app, '/clients', authToken, minimalClient);

            expectSuccess(response);
            expect(response.body.firstName).toBe('Jean');
            expect(response.body.lastName).toBe('Dupont');
        });

        it('should fail without required firstName', async () => {
            const invalidClient = {
                lastName: 'Dupont',
                phone: '0555123456'
            };

            const response = await authPost(app, '/clients', authToken, invalidClient);

            expectValidationError(response);
        });

        it('should fail without required lastName', async () => {
            const invalidClient = {
                firstName: 'Jean',
                phone: '0555123456'
            };

            const response = await authPost(app, '/clients', authToken, invalidClient);

            expectValidationError(response);
        });

        it('should fail without required phone', async () => {
            const invalidClient = {
                firstName: 'Jean',
                lastName: 'Dupont'
            };

            const response = await authPost(app, '/clients', authToken, invalidClient);

            expectValidationError(response);
        });

        it('should create client with all optional fields', async () => {
            const fullClient = {
                firstName: 'Marie',
                lastName: 'Martin',
                phone: '0666789012',
                email: 'marie.martin@example.com',
                wilaya: 'Alger',
                category: 'vip',
                tags: ['important', 'recurring'],
                notes: 'Client VIP avec plusieurs projets',
                source: 'Référence'
            };

            const response = await authPost(app, '/clients', authToken, fullClient);

            expectSuccess(response);
            expect(response.body.category).toBe('vip');
            expect(response.body.tags).toEqual(['important', 'recurring']);
            expect(response.body.wilaya).toBe('Alger');
        });

        it('should trim whitespace from fields', async () => {
            const clientWithSpaces = {
                firstName: '  Jean  ',
                lastName: '  Dupont  ',
                phone: '  0555123456  ',
                email: '  test@example.com  '
            };

            const response = await authPost(app, '/clients', authToken, clientWithSpaces);

            expectSuccess(response);
            expect(response.body.firstName).toBe('Jean');
            expect(response.body.lastName).toBe('Dupont');
            expect(response.body.phone).toBe('0555123456');
        });

        it('should convert email to lowercase', async () => {
            const clientData = {
                firstName: 'Test',
                lastName: 'User',
                phone: '0555123456',
                email: 'TEST@EXAMPLE.COM'
            };

            const response = await authPost(app, '/clients', authToken, clientData);

            expectSuccess(response);
            expect(response.body.email).toBe('test@example.com');
        });

        it('should set default status to active', async () => {
            const clientData = generateClient();

            const response = await authPost(app, '/clients', authToken, clientData);

            expectSuccess(response);
            expect(response.body.status).toBe('active');
        });

        it('should set default category to regular', async () => {
            const clientData = generateClient();
            delete clientData.category;

            const response = await authPost(app, '/clients', authToken, clientData);

            expectSuccess(response);
            expect(response.body.category).toBe('regular');
        });

        it('should reject invalid category', async () => {
            const clientData = generateClient();
            clientData.category = 'invalid_category';

            const response = await authPost(app, '/clients', authToken, clientData);

            expectValidationError(response);
        });

        it('should reject invalid status', async () => {
            const clientData = generateClient();
            clientData.status = 'invalid_status';

            const response = await authPost(app, '/clients', authToken, clientData);

            expectValidationError(response);
        });

        it('should require authentication', async () => {
            const clientData = generateClient();

            const response = await request(app)
                .post('/clients')
                .send(clientData);

            expectUnauthorized(response);
        });
    });

    describe('GET /clients - List Clients', () => {
        beforeEach(async () => {
            // Create test clients
            const clients = await generateMultiple(generateClient, 10);
            await Client.insertMany(clients);
        });

        it('should retrieve all clients', async () => {
            const response = await authGet(app, '/clients', authToken);

            expectSuccess(response);
            expect(Array.isArray(response.body)).toBe(true);
            expect(response.body.length).toBeGreaterThan(0);
        });

        it('should return clients with correct structure', async () => {
            const response = await authGet(app, '/clients', authToken);

            expectSuccess(response);
            const client = response.body[0];
            expect(client).toHaveProperty('_id');
            expect(client).toHaveProperty('firstName');
            expect(client).toHaveProperty('lastName');
            expect(client).toHaveProperty('phone');
            expect(client).toHaveProperty('status');
        });

        it('should filter by status', async () => {
            // Create inactive client
            await Client.create({
                ...generateClient(),
                status: 'inactive'
            });

            const response = await authGet(app, '/clients?status=active', authToken);

            expectSuccess(response);
            response.body.forEach(client => {
                expect(client.status).toBe('active');
            });
        });

        it('should filter by category', async () => {
            // Create VIP client
            await Client.create({
                ...generateClient(),
                category: 'vip'
            });

            const response = await authGet(app, '/clients?category=vip', authToken);

            expectSuccess(response);
            response.body.forEach(client => {
                expect(client.category).toBe('vip');
            });
        });

        it('should search by name', async () => {
            await Client.create({
                firstName: 'SearchTest',
                lastName: 'UniqueLastName',
                phone: '0555999999'
            });

            const response = await authGet(app, '/clients?search=SearchTest', authToken);

            expectSuccess(response);
            expect(response.body.some(c => c.firstName === 'SearchTest')).toBe(true);
        });

        it('should exclude soft-deleted clients by default', async () => {
            const deletedClient = await Client.create({
                ...generateClient(),
                deleted: true,
                deletedAt: new Date()
            });

            const response = await authGet(app, '/clients', authToken);

            expectSuccess(response);
            expect(response.body.every(c => c._id !== deletedClient._id.toString())).toBe(true);
        });

        it('should require authentication', async () => {
            const response = await request(app).get('/clients');

            expectUnauthorized(response);
        });
    });

    describe('GET /clients/:id - Get Single Client', () => {
        let testClient;

        beforeEach(async () => {
            testClient = await Client.create(generateClient());
        });

        it('should retrieve client by ID', async () => {
            const response = await authGet(app, `/clients/${testClient._id}`, authToken);

            expectSuccess(response);
            expect(response.body._id).toBe(testClient._id.toString());
            expect(response.body.firstName).toBe(testClient.firstName);
        });

        it('should return 404 for non-existent client', async () => {
            const fakeId = '507f1f77bcf86cd799439011';
            const response = await authGet(app, `/clients/${fakeId}`, authToken);

            expectNotFound(response);
        });

        it('should return 400 for invalid ID format', async () => {
            const response = await authGet(app, '/clients/invalid-id', authToken);

            expect(response.status).toBe(400);
        });

        it('should require authentication', async () => {
            const response = await request(app).get(`/clients/${testClient._id}`);

            expectUnauthorized(response);
        });
    });

    describe('PUT /clients/:id - Update Client', () => {
        let testClient;

        beforeEach(async () => {
            testClient = await Client.create(generateClient());
        });

        it('should update client successfully', async () => {
            const updates = {
                firstName: 'UpdatedName',
                phone: '0777888999'
            };

            const response = await authPut(app, `/clients/${testClient._id}`, authToken, updates);

            expectSuccess(response);
            expect(response.body.firstName).toBe('UpdatedName');
            expect(response.body.phone).toBe('0777888999');
        });

        it('should update only provided fields', async () => {
            const originalLastName = testClient.lastName;
            const updates = { firstName: 'NewFirstName' };

            const response = await authPut(app, `/clients/${testClient._id}`, authToken, updates);

            expectSuccess(response);
            expect(response.body.firstName).toBe('NewFirstName');
            expect(response.body.lastName).toBe(originalLastName);
        });

        it('should update category', async () => {
            const updates = { category: 'vip' };

            const response = await authPut(app, `/clients/${testClient._id}`, authToken, updates);

            expectSuccess(response);
            expect(response.body.category).toBe('vip');
        });

        it('should update status', async () => {
            const updates = { status: 'inactive' };

            const response = await authPut(app, `/clients/${testClient._id}`, authToken, updates);

            expectSuccess(response);
            expect(response.body.status).toBe('inactive');
        });

        it('should update tags', async () => {
            const updates = { tags: ['new-tag', 'another-tag'] };

            const response = await authPut(app, `/clients/${testClient._id}`, authToken, updates);

            expectSuccess(response);
            expect(response.body.tags).toEqual(['new-tag', 'another-tag']);
        });

        it('should reject invalid category', async () => {
            const updates = { category: 'invalid' };

            const response = await authPut(app, `/clients/${testClient._id}`, authToken, updates);

            expectValidationError(response);
        });

        it('should reject invalid status', async () => {
            const updates = { status: 'invalid' };

            const response = await authPut(app, `/clients/${testClient._id}`, authToken, updates);

            expectValidationError(response);
        });

        it('should return 404 for non-existent client', async () => {
            const fakeId = '507f1f77bcf86cd799439011';
            const updates = { firstName: 'Test' };

            const response = await authPut(app, `/clients/${fakeId}`, authToken, updates);

            expectNotFound(response);
        });

        it('should require authentication', async () => {
            const response = await request(app)
                .put(`/clients/${testClient._id}`)
                .send({ firstName: 'Test' });

            expectUnauthorized(response);
        });
    });

    describe('DELETE /clients/:id - Delete Client', () => {
        let testClient;

        beforeEach(async () => {
            testClient = await Client.create(generateClient());
        });

        it('should soft delete client', async () => {
            const response = await authDelete(app, `/clients/${testClient._id}`, authToken);

            expectSuccess(response);

            // Verify soft delete
            const deletedClient = await Client.findById(testClient._id);
            expect(deletedClient.deleted).toBe(true);
            expect(deletedClient.deletedAt).toBeTruthy();
        });

        it('should return 404 for non-existent client', async () => {
            const fakeId = '507f1f77bcf86cd799439011';
            const response = await authDelete(app, `/clients/${fakeId}`, authToken);

            expectNotFound(response);
        });

        it('should require authentication', async () => {
            const response = await request(app).delete(`/clients/${testClient._id}`);

            expectUnauthorized(response);
        });
    });

    describe('Edge Cases and Validation', () => {
        it('should handle very long names', async () => {
            const longName = 'a'.repeat(500);
            const clientData = {
                firstName: longName,
                lastName: 'Test',
                phone: '0555123456'
            };

            const response = await authPost(app, '/clients', authToken, clientData);

            // Should either succeed or return validation error
            expect([200, 201, 400]).toContain(response.status);
        });

        it('should handle special characters in names', async () => {
            const clientData = {
                firstName: "Jean-François",
                lastName: "O'Connor",
                phone: '0555123456'
            };

            const response = await authPost(app, '/clients', authToken, clientData);

            expectSuccess(response);
            expect(response.body.firstName).toBe("Jean-François");
        });

        it('should handle Arabic characters', async () => {
            const clientData = {
                firstName: 'محمد',
                lastName: 'أحمد',
                phone: '0555123456'
            };

            const response = await authPost(app, '/clients', authToken, clientData);

            expectSuccess(response);
            expect(response.body.firstName).toBe('محمد');
        });

        it('should handle duplicate phone numbers', async () => {
            const client1 = generateClient();
            await Client.create(client1);

            const client2 = {
                ...generateClient(),
                phone: client1.phone
            };

            const response = await authPost(app, '/clients', authToken, client2);

            // Depending on business logic, might allow or reject duplicates
            expect([200, 201, 400, 409]).toContain(response.status);
        });

        it('should handle empty tags array', async () => {
            const clientData = {
                ...generateClient(),
                tags: []
            };

            const response = await authPost(app, '/clients', authToken, clientData);

            expectSuccess(response);
            expect(response.body.tags).toEqual([]);
        });

        it('should handle null optional fields', async () => {
            const clientData = {
                firstName: 'Test',
                lastName: 'User',
                phone: '0555123456',
                email: null,
                notes: null
            };

            const response = await authPost(app, '/clients', authToken, clientData);

            // Should handle gracefully
            expect([200, 201, 400]).toContain(response.status);
        });
    });

    describe('Performance Tests', () => {
        it('should handle bulk client creation', async () => {
            const clients = await generateMultiple(generateClient, 50);

            const startTime = Date.now();
            await Client.insertMany(clients);
            const endTime = Date.now();

            expect(endTime - startTime).toBeLessThan(5000); // Should complete in 5 seconds
        });

        it('should retrieve large client list efficiently', async () => {
            const clients = await generateMultiple(generateClient, 100);
            await Client.insertMany(clients);

            const startTime = Date.now();
            const response = await authGet(app, '/clients', authToken);
            const endTime = Date.now();

            expectSuccess(response);
            expect(endTime - startTime).toBeLessThan(3000); // Should complete in 3 seconds
        });
    });
});
