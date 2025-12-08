# Comprehensive Testing Guide for Client Manager Application

This guide provides complete instructions for running and managing tests that simulate real-life usage scenarios for the BET.Merouani Client Manager application.

## Table of Contents

- [Overview](#overview)
- [Test Infrastructure](#test-infrastructure)
- [Running Tests](#running-tests)
- [Test Coverage](#test-coverage)
- [Writing New Tests](#writing-new-tests)
- [Debugging Tests](#debugging-tests)
- [CI/CD Integration](#cicd-integration)
- [Best Practices](#best-practices)

---

## Overview

The Client Manager application has a comprehensive test suite covering:

### Backend API Tests (Jest + Supertest)
- **Authentication & Authorization**: Login, token validation, role-based access control
- **Client Management**: CRUD operations, validation, search/filter
- **Project Management**: Full lifecycle, document management, status tracking
- **Architect Management**: Profile management, salary tracking, assignments
- **Payment & Cashflow**: Payment recording, financial tracking
- **Document Management**: Upload, categorization, retrieval
- **Statistics & Reporting**: Dashboard data, analytics

### Frontend E2E Tests (Cypress)
- **Authentication Flows**: Login, logout, session management
- **Client Operations**: Create, read, update, delete clients
- **Project Workflows**: Complete project lifecycle
- **Integration Scenarios**: Multi-user collaboration, bulk operations
- **Error Recovery**: Network failures, concurrent edits
- **Performance**: Large datasets, rapid interactions
- **Responsive Design**: Mobile and tablet testing

---

## Test Infrastructure

### Backend Testing Stack

```
backend/
├── tests/
│   ├── setup.js                 # Jest configuration with MongoDB Memory Server
│   ├── helpers/
│   │   ├── testData.js          # Realistic test data generators
│   │   └── apiHelpers.js        # API testing utilities
│   └── api/
│       ├── auth.test.js         # Authentication tests
│       ├── clients.test.js      # Client API tests
│       └── ...                  # Other API tests
└── package.json
```

**Key Features:**
- **In-Memory Database**: Uses MongoDB Memory Server for isolated, fast tests
- **Automatic Cleanup**: Clears data after each test
- **Realistic Data**: French/Algerian names, addresses, phone numbers
- **Comprehensive Coverage**: All API endpoints and edge cases

### Frontend Testing Stack

```
frontend/
├── cypress/
│   ├── e2e/
│   │   ├── 01-authentication.cy.js      # Auth flow tests
│   │   ├── 10-integration-workflows.cy.js # Complete scenarios
│   │   └── ...                           # Other E2E tests
│   ├── fixtures/
│   │   └── testData.json                 # Test data
│   ├── support/
│   │   └── commands.js                   # Custom Cypress commands
│   └── screenshots/                      # Test screenshots
└── cypress.config.js
```

**Key Features:**
- **Custom Commands**: Reusable test utilities
- **Visual Testing**: Screenshots and videos
- **Real Browser Testing**: Chrome, Firefox, Edge
- **API Mocking**: Intercept and mock requests

---

## Running Tests

### Prerequisites

1. **Install Dependencies**:
   ```bash
   # Backend
   cd backend
   npm install

   # Frontend
   cd frontend
   npm install
   ```

2. **Environment Setup**:
   - Backend tests use in-memory database (no setup needed)
   - E2E tests require running servers

### Backend API Tests

#### Run All Backend Tests
```bash
cd backend
npm test
```

#### Run Specific Test File
```bash
npm test -- tests/api/auth.test.js
```

#### Run Tests in Watch Mode
```bash
npm run test:watch
```

#### Run Tests with Coverage
```bash
npm test -- --coverage
```

**Expected Output:**
```
PASS  tests/api/auth.test.js
  ✓ should login successfully with valid credentials (245ms)
  ✓ should fail login with invalid username (123ms)
  ...

Test Suites: 3 passed, 3 total
Tests:       45 passed, 45 total
Snapshots:   0 total
Time:        12.456s
```

### Frontend E2E Tests

#### Start Application Servers

**Terminal 1 - Backend:**
```bash
cd backend
npm start
```

**Terminal 2 - Frontend:**
```bash
cd frontend
npm start
```

Wait for both servers to be running:
- Backend: `http://localhost:5000`
- Frontend: `http://localhost:3000`

#### Run Cypress Tests (Headless)

**Terminal 3:**
```bash
cd frontend
npx cypress run
```

This runs all tests in headless mode and generates videos.

#### Run Cypress Tests (Interactive)

```bash
cd frontend
npx cypress open
```

This opens the Cypress Test Runner where you can:
- Select and run individual tests
- Watch tests execute in real browser
- Debug failures interactively
- Time-travel through test steps

#### Run Specific Test File

```bash
npx cypress run --spec "cypress/e2e/01-authentication.cy.js"
```

#### Run Tests in Specific Browser

```bash
npx cypress run --browser chrome
npx cypress run --browser firefox
npx cypress run --browser edge
```

#### Run Tests with Video Recording

```bash
npx cypress run --video
```

Videos are saved to `cypress/videos/`

---

## Test Coverage

### Backend API Tests

| Feature | Test File | Coverage |
|---------|-----------|----------|
| Authentication | `auth.test.js` | Login, token validation, RBAC, security |
| Clients | `clients.test.js` | CRUD, validation, search, edge cases |
| Projects | `projects.test.js` | Lifecycle, documents, status tracking |
| Architects | `architects.test.js` | Profile, salary, assignments |
| Payments | `payments.test.js` | Recording, tracking, validation |
| Documents | `documents.test.js` | Upload, categorization, retrieval |
| Statistics | `stats.test.js` | Dashboard, analytics, reporting |

**Coverage Goals:**
- Line Coverage: >80%
- Branch Coverage: >75%
- Function Coverage: >85%

### Frontend E2E Tests

| Scenario | Test File | Description |
|----------|-----------|-------------|
| Authentication | `01-authentication.cy.js` | Login, logout, session, RBAC |
| Clients | `02-clients.cy.js` | Client CRUD operations |
| Projects | `03-projects.cy.js` | Project management |
| Documents | `04-project-documents.cy.js` | File upload/download |
| Architects | `05-architects.cy.js` | Architect management |
| Payments | `06-payments.cy.js` | Payment processing |
| Construction Tracking | `07-suivis-chantier.cy.js` | Progress tracking |
| Codification | `08-codification.cy.js` | Plan types, categories |
| Dashboards | `09-dashboards.cy.js` | Statistics, charts |
| **Integration Workflows** | `10-integration-workflows.cy.js` | **Complete real-life scenarios** |

**Key Integration Scenarios:**

1. **Complete Project Lifecycle**
   - Create client → Create project → Assign architect → Upload documents → Record payments → Track progress → Complete project

2. **Multi-User Collaboration**
   - Director creates project → Architect updates progress → Director reviews

3. **Bulk Operations**
   - Create multiple clients and projects efficiently

4. **Error Recovery**
   - Network failures → Retry → Success
   - Concurrent edits → Conflict resolution

5. **Performance Testing**
   - Large datasets (50+ records)
   - Rapid user interactions

6. **Complete Business Day**
   - Morning dashboard review → Client inquiry → Project proposal → Payment → Architect assignment → End-of-day review

7. **Mobile/Responsive**
   - iPhone, iPad, tablet testing

---

## Writing New Tests

### Backend API Test Template

```javascript
const request = require('supertest');
const app = require('../../server');
const Model = require('../../models/Model');
const { generateTestData } = require('../helpers/testData');
const { authPost, expectSuccess } = require('../helpers/apiHelpers');

describe('Feature API Tests', () => {
  let authToken;

  beforeEach(async () => {
    // Setup authentication
    const user = await generateUser('admin');
    await User.create(user);
    
    const loginResponse = await request(app)
      .post('/auth/login')
      .send({ username: user.username, password: 'password123' });
    
    authToken = loginResponse.body.token;
  });

  it('should perform operation successfully', async () => {
    const testData = generateTestData();

    const response = await authPost(app, '/api/endpoint', authToken, testData);

    expectSuccess(response);
    expect(response.body).toHaveProperty('expectedField');
  });
});
```

### Frontend E2E Test Template

```javascript
describe('Feature E2E Tests', () => {
  beforeEach(() => {
    cy.loginViaUI();
  });

  it('should complete user workflow', () => {
    cy.navigateTo('feature');
    
    cy.contains(/button-text/i).click();
    
    cy.fillField('input[name="field"]', 'value');
    
    cy.get('button[type="submit"]').click();
    
    cy.wait(2000);
    cy.contains('success-message').should('be.visible');
  });
});
```

---

## Debugging Tests

### Backend Tests

#### Enable Verbose Logging
```bash
npm test -- --verbose
```

#### Run Single Test
```javascript
it.only('should test specific case', async () => {
  // Test code
});
```

#### Debug with Node Inspector
```bash
node --inspect-brk node_modules/.bin/jest --runInBand
```

Then open `chrome://inspect` in Chrome.

### Frontend E2E Tests

#### Interactive Debugging
```bash
npx cypress open
```

Click on test file to run in interactive mode.

#### Pause Test Execution
```javascript
cy.pause(); // Pauses test execution
```

#### Add Debug Logs
```javascript
cy.log('Custom debug message');
cy.debug(); // Logs current subject to console
```

#### Take Screenshots
```javascript
cy.screenshot('debug-screenshot');
```

#### Time Travel
In Cypress Test Runner, click on any command to see application state at that point.

---

## CI/CD Integration

### GitHub Actions Example

```yaml
name: Test Suite

on: [push, pull_request]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
        with:
          node-version: '18'
      - name: Install dependencies
        run: cd backend && npm install
      - name: Run tests
        run: cd backend && npm test

  e2e-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      - uses: actions/setup-node@v2
      - name: Install dependencies
        run: |
          cd backend && npm install
          cd ../frontend && npm install
      - name: Start servers
        run: |
          cd backend && npm start &
          cd frontend && npm start &
          sleep 30
      - name: Run Cypress tests
        run: cd frontend && npx cypress run
      - name: Upload screenshots
        if: failure()
        uses: actions/upload-artifact@v2
        with:
          name: cypress-screenshots
          path: frontend/cypress/screenshots
```

---

## Best Practices

### General

1. **Test Independence**: Each test should be independent and not rely on others
2. **Cleanup**: Always clean up test data after tests
3. **Realistic Data**: Use realistic test data that mimics production
4. **Descriptive Names**: Use clear, descriptive test names
5. **Assertions**: Make specific assertions, not just "should work"

### Backend Tests

1. **Use Test Helpers**: Leverage `apiHelpers.js` for common operations
2. **Test Edge Cases**: Include boundary values, invalid inputs, special characters
3. **Mock External Services**: Don't rely on external APIs
4. **Fast Execution**: Keep tests fast (<5s per test)

### Frontend E2E Tests

1. **Use Custom Commands**: Reuse common operations via `cy.customCommand()`
2. **Wait Appropriately**: Use `cy.wait()` for API calls, not arbitrary delays
3. **Stable Selectors**: Use data attributes or stable selectors
4. **Visual Verification**: Take screenshots of important states
5. **Test User Flows**: Focus on complete user workflows, not just individual actions

### Performance

1. **Parallel Execution**: Run tests in parallel when possible
2. **Selective Testing**: Run relevant tests for changes
3. **Optimize Setup**: Minimize beforeEach operations
4. **Cache Dependencies**: Cache node_modules in CI

---

## Troubleshooting

### Common Issues

#### Backend Tests Fail with "Cannot find module"
```bash
cd backend
npm install
```

#### Cypress Tests Timeout
- Ensure backend and frontend servers are running
- Check `baseUrl` in `cypress.config.js`
- Increase timeout: `cy.get('selector', { timeout: 10000 })`

#### Tests Pass Locally but Fail in CI
- Check environment variables
- Ensure database is properly seeded
- Verify Node.js version matches

#### MongoDB Memory Server Fails
```bash
npm install mongodb-memory-server --save-dev
```

---

## Test Reports

### Generate Coverage Report
```bash
cd backend
npm test -- --coverage --coverageReporters=html
```

Open `backend/coverage/index.html` in browser.

### Cypress Test Reports
```bash
cd frontend
npx cypress run --reporter mochawesome
```

---

## Support

For issues or questions:
1. Check test output for error messages
2. Review test logs in `cypress/screenshots` and `cypress/videos`
3. Run tests in interactive mode for debugging
4. Check application logs for backend errors

---

## Summary

This test suite provides comprehensive coverage of the Client Manager application, simulating real-life usage scenarios including:

✅ Complete project lifecycles
✅ Multi-user collaboration
✅ Bulk operations
✅ Error recovery
✅ Performance under load
✅ Mobile/responsive design
✅ Edge cases and validation
✅ Security testing

**Total Test Coverage:**
- **Backend**: 45+ API tests
- **Frontend**: 100+ E2E tests
- **Integration**: 8 complete real-world scenarios

Run tests regularly to ensure application quality and catch regressions early!
