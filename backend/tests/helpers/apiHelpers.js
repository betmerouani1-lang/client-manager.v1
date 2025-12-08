const request = require('supertest');
const jwt = require('jsonwebtoken');

/**
 * API Testing Helpers
 */

/**
 * Create authentication token for testing
 */
const createAuthToken = (userId, role = 'admin') => {
    const payload = {
        userId,
        role
    };

    return jwt.sign(payload, process.env.JWT_SECRET || 'test-secret', {
        expiresIn: '1h'
    });
};

/**
 * Login helper - performs login and returns token
 */
const loginUser = async (app, usernameOrFirstName, password, role = 'architect') => {
    let loginData;
    if (role === 'admin') {
        loginData = { password };
    } else {
        loginData = { firstName: usernameOrFirstName, password };
    }

    const response = await request(app)
        .post('/auth/login')
        .send(loginData);

    return response.body.token;
};

/**
 * Create authenticated request helper
 */
const authenticatedRequest = (app, method, url, token) => {
    return request(app)[method](url)
        .set('Authorization', `Bearer ${token}`);
};

/**
 * GET request with auth
 */
const authGet = (app, url, token) => {
    return request(app)
        .get(url)
        .set('Authorization', `Bearer ${token}`);
};

/**
 * POST request with auth
 */
const authPost = (app, url, token, data = {}) => {
    return request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .send(data);
};

/**
 * PUT request with auth
 */
const authPut = (app, url, token, data = {}) => {
    return request(app)
        .put(url)
        .set('Authorization', `Bearer ${token}`)
        .send(data);
};

/**
 * DELETE request with auth (includes manager password for admin operations)
 */
const authDelete = (app, url, token) => {
    return request(app)
        .delete(url)
        .set('Authorization', `Bearer ${token}`)
        .set('x-manager-pass', 'admin123!'); // Manager authorization for delete operations
};

/**
 * PATCH request with auth
 */
const authPatch = (app, url, token, data = {}) => {
    return request(app)
        .patch(url)
        .set('Authorization', `Bearer ${token}`)
        .send(data);
};

/**
 * Expect successful response (2xx)
 */
const expectSuccess = (response) => {
    expect(response.status).toBeGreaterThanOrEqual(200);
    expect(response.status).toBeLessThan(300);
    return response;
};

/**
 * Expect error response (4xx or 5xx)
 */
const expectError = (response, statusCode = null) => {
    if (statusCode) {
        expect(response.status).toBe(statusCode);
    } else {
        expect(response.status).toBeGreaterThanOrEqual(400);
    }
    return response;
};

/**
 * Expect validation error (400)
 */
const expectValidationError = (response) => {
    expect(response.status).toBe(400);
    expect(response.body).toHaveProperty('error');
    return response;
};

/**
 * Expect unauthorized (401)
 */
const expectUnauthorized = (response) => {
    expect(response.status).toBe(401);
    return response;
};

/**
 * Expect forbidden (403)
 */
const expectForbidden = (response) => {
    expect(response.status).toBe(403);
    return response;
};

/**
 * Expect not found (404)
 */
const expectNotFound = (response) => {
    expect(response.status).toBe(404);
    return response;
};

/**
 * Expect response to have specific properties
 */
const expectProperties = (object, properties) => {
    properties.forEach(prop => {
        expect(object).toHaveProperty(prop);
    });
    return object;
};

/**
 * Expect array response with minimum length
 */
const expectArrayWithMinLength = (array, minLength = 1) => {
    expect(Array.isArray(array)).toBe(true);
    expect(array.length).toBeGreaterThanOrEqual(minLength);
    return array;
};

/**
 * Expect pagination response structure
 */
const expectPaginationStructure = (response) => {
    expect(response.body).toHaveProperty('data');
    expect(response.body).toHaveProperty('total');
    expect(response.body).toHaveProperty('page');
    expect(response.body).toHaveProperty('limit');
    expect(Array.isArray(response.body.data)).toBe(true);
    return response;
};

/**
 * Wait for async operation
 */
const wait = (ms) => new Promise(resolve => setTimeout(resolve, ms));

/**
 * Retry operation until success or max attempts
 */
const retryOperation = async (operation, maxAttempts = 3, delay = 1000) => {
    for (let i = 0; i < maxAttempts; i++) {
        try {
            return await operation();
        } catch (error) {
            if (i === maxAttempts - 1) throw error;
            await wait(delay);
        }
    }
};

/**
 * Create test file buffer for upload testing
 */
const createTestFile = (filename = 'test.pdf', size = 1024) => {
    return Buffer.alloc(size, 'test data');
};

/**
 * Mock file upload
 */
const mockFileUpload = (app, url, token, fieldName = 'file', filename = 'test.pdf') => {
    const buffer = createTestFile(filename);

    return request(app)
        .post(url)
        .set('Authorization', `Bearer ${token}`)
        .attach(fieldName, buffer, filename);
};

/**
 * Assert response time is acceptable
 */
const expectResponseTime = (response, maxMs = 1000) => {
    const responseTime = response.headers['x-response-time'] || 0;
    expect(parseFloat(responseTime)).toBeLessThan(maxMs);
    return response;
};

/**
 * Create test context with common setup
 */
const createTestContext = async (app, User, testData) => {
    // Create test user
    const userData = await testData.generateUser('admin');
    const user = await User.create(userData);

    // Generate token
    const token = createAuthToken(user._id, user.role);

    return {
        user,
        token,
        userId: user._id.toString()
    };
};

/**
 * Cleanup test data
 */
const cleanupTestData = async (models) => {
    const cleanupPromises = Object.values(models).map(Model =>
        Model.deleteMany({})
    );

    await Promise.all(cleanupPromises);
};

/**
 * Seed database with test data
 */
const seedDatabase = async (models, testData) => {
    const scenario = await testData.generateCompleteScenario();

    const seededData = {};

    // Seed users
    if (models.User) {
        seededData.users = await models.User.insertMany(scenario.users);
    }

    // Seed clients
    if (models.Client) {
        seededData.clients = await models.Client.insertMany(scenario.clients);
    }

    // Seed projects
    if (models.Project && seededData.clients) {
        const projects = scenario.projects.map((project, index) => ({
            ...project,
            client: seededData.clients[index % seededData.clients.length]._id
        }));
        seededData.projects = await models.Project.insertMany(projects);
    }

    // Seed architects
    if (models.Architect) {
        seededData.architects = await models.Architect.insertMany(scenario.architects);
    }

    return seededData;
};

/**
 * Assert database state
 */
const assertDatabaseState = async (Model, expectedCount) => {
    const count = await Model.countDocuments();
    expect(count).toBe(expectedCount);
};

/**
 * Assert entity exists in database
 */
const assertEntityExists = async (Model, id) => {
    const entity = await Model.findById(id);
    expect(entity).not.toBeNull();
    return entity;
};

/**
 * Assert entity does not exist in database
 */
const assertEntityNotExists = async (Model, id) => {
    const entity = await Model.findById(id);
    expect(entity).toBeNull();
};

module.exports = {
    // Authentication
    createAuthToken,
    loginUser,
    authenticatedRequest,
    authGet,
    authPost,
    authPut,
    authDelete,
    authPatch,

    // Response assertions
    expectSuccess,
    expectError,
    expectValidationError,
    expectUnauthorized,
    expectForbidden,
    expectNotFound,
    expectProperties,
    expectArrayWithMinLength,
    expectPaginationStructure,
    expectResponseTime,

    // Utilities
    wait,
    retryOperation,
    createTestFile,
    mockFileUpload,

    // Test context
    createTestContext,
    cleanupTestData,
    seedDatabase,

    // Database assertions
    assertDatabaseState,
    assertEntityExists,
    assertEntityNotExists
};
