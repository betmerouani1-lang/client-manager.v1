const swaggerJSDoc = require('swagger-jsdoc');

const swaggerDefinition = {
  openapi: '3.0.0',
  info: {
    title: 'Client Manager API',
    version: '1.0.0',
    description: 'API documentation for Client & Project Management System',
    contact: {
      name: 'Client Manager',
    },
  },
  servers: [
    {
      url: 'http://localhost:5000',
      description: 'Development server',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
      },
    },
    schemas: {
      Client: {
        type: 'object',
        required: ['firstName', 'lastName', 'phone'],
        properties: {
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          phone: { type: 'string' },
          email: { type: 'string' },
          wilaya: { type: 'string' },
          category: { type: 'string', enum: ['regular', 'vip', 'corporate'] },
          status: { type: 'string', enum: ['active', 'inactive', 'blocked'] },
          tags: { type: 'array', items: { type: 'string' } },
          notes: { type: 'string' },
        },
      },
      Project: {
        type: 'object',
        required: ['name', 'totalCost'],
        properties: {
          name: { type: 'string' },
          description: { type: 'string' },
          totalCost: { type: 'number' },
          clientId: { type: 'string' },
          architectId: { type: 'string' },
          completed: { type: 'boolean' },
          payments: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                amount: { type: 'number' },
                note: { type: 'string' },
                date: { type: 'string', format: 'date-time' },
              },
            },
          },
        },
      },
      Architect: {
        type: 'object',
        required: ['firstName', 'lastName', 'email', 'password'],
        properties: {
          firstName: { type: 'string' },
          lastName: { type: 'string' },
          email: { type: 'string' },
          phone: { type: 'string' },
        },
      },
    },
  },
  security: [{ bearerAuth: [] }],
};

const options = {
  swaggerDefinition,
  apis: ['./routes/*.js'], // Path to the API routes
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
