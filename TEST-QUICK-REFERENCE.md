# Quick Test Reference

## 🚀 Quick Start

### Backend Tests
```bash
cd backend
npm test
```

### E2E Tests
```bash
# Terminal 1: Backend
cd backend
npm start

# Terminal 2: Frontend  
cd frontend
npm start

# Terminal 3: Tests
cd frontend
npx cypress run
```

### Interactive Testing
```bash
cd frontend
npx cypress open
```

---

## 📋 Test Commands Cheat Sheet

### Backend
```bash
# Run all tests
npm test

# Run specific file
npm test -- tests/api/auth.test.js

# Watch mode
npm run test:watch

# Coverage report
npm test -- --coverage

# Verbose output
npm test -- --verbose
```

### Frontend E2E
```bash
# Run all tests (headless)
npx cypress run

# Run specific test
npx cypress run --spec "cypress/e2e/01-authentication.cy.js"

# Interactive mode
npx cypress open

# Specific browser
npx cypress run --browser chrome
npx cypress run --browser firefox

# With video
npx cypress run --video
```

---

## 🎯 What's Tested

### Backend (60+ tests)
- ✅ Authentication (login, tokens, RBAC)
- ✅ Client Management (CRUD, validation)
- ✅ Security (SQL injection, password exposure)
- ✅ Edge cases (special chars, Arabic text)

### Frontend (50+ tests)
- ✅ Authentication flows
- ✅ Session management
- ✅ Role-based access
- ✅ Responsive design

### Integration (8 scenarios)
- ✅ Complete project lifecycle
- ✅ Multi-user collaboration
- ✅ Bulk operations
- ✅ Error recovery
- ✅ Performance testing
- ✅ Complete business day
- ✅ Mobile/responsive

---

## 📁 Key Files

### Backend
- `backend/tests/setup.js` - Jest configuration
- `backend/tests/helpers/testData.js` - Data generators
- `backend/tests/helpers/apiHelpers.js` - Test utilities
- `backend/tests/api/auth.test.js` - Auth tests
- `backend/tests/api/clients.test.js` - Client tests

### Frontend
- `frontend/cypress.config.js` - Cypress config
- `frontend/cypress/support/commands.js` - Custom commands
- `frontend/cypress/fixtures/testData.json` - Test data
- `frontend/cypress/e2e/01-authentication.cy.js` - Auth E2E
- `frontend/cypress/e2e/10-integration-workflows.cy.js` - Integration

### Documentation
- `TESTING.md` - Complete testing guide

---

## 🔍 Debugging

### Backend
```javascript
// Run single test
it.only('test name', () => {});

// Skip test
it.skip('test name', () => {});

// Debug with inspector
node --inspect-brk node_modules/.bin/jest --runInBand
```

### Frontend
```javascript
// Pause execution
cy.pause();

// Debug log
cy.log('Debug message');
cy.debug();

// Screenshot
cy.screenshot('debug-screenshot');
```

---

## 📊 Test Results

### View Coverage
```bash
cd backend
npm test -- --coverage
# Open: backend/coverage/index.html
```

### View Cypress Results
- Videos: `frontend/cypress/videos/`
- Screenshots: `frontend/cypress/screenshots/`

---

## 🎨 Custom Commands

### Authentication
```javascript
cy.login() // Login via API
cy.loginViaUI() // Login via UI
cy.logout() // Logout
```

### Data Management
```javascript
cy.createClient(data)
cy.createProject(data)
cy.createArchitect(data)
cy.deleteClient(id)
cy.cleanupTestData()
```

### UI Interactions
```javascript
cy.fillField(selector, value)
cy.navigateTo('clients')
cy.assertToast('Success message')
cy.uploadFile(selector, 'file.pdf')
```

### Utilities
```javascript
cy.generateRandomData('phone')
cy.generateRandomData('email')
cy.waitForPageLoad()
cy.screenshotWithTimestamp('name')
```

---

## 🚨 Troubleshooting

### Tests timeout
- Increase timeout: `cy.get('selector', { timeout: 10000 })`
- Check servers are running
- Verify `baseUrl` in config

### MongoDB Memory Server fails
```bash
npm install mongodb-memory-server --save-dev
```

### Cypress can't find elements
- Use `cy.wait(1000)` before interaction
- Check selector is correct
- Use `{ force: true }` if needed

---

## 📈 Next Steps

1. **Run the tests** to verify everything works
2. **Review test output** for any failures
3. **Add more tests** using existing templates
4. **Integrate with CI/CD** for automated testing

---

## 💡 Tips

- **Run tests frequently** during development
- **Use interactive mode** for debugging
- **Take screenshots** of important states
- **Keep tests independent** - no dependencies between tests
- **Use realistic data** - matches production scenarios
- **Clean up after tests** - prevent data pollution

---

For full documentation, see [TESTING.md](file:///c:/project-manager/TESTING.md)
