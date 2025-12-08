const mongoose = require('mongoose');
const bcrypt = require('bcrypt');
const fs = require('fs');
const path = require('path');
const Architect = require('./models/Architect');
require('dotenv').config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/clientManager';

async function seed() {
    try {
        console.log('Connecting to MongoDB...');
        await mongoose.connect(MONGODB_URI);
        console.log('Connected.');

        // 1. Seed Architect
        console.log('Seeding Architect...');
        await Architect.deleteMany({ firstName: 'architect' });

        const architectPassword = await bcrypt.hash('architect123', 10);
        await Architect.create({
            firstName: 'architect',
            lastName: 'Test',
            email: 'architect@test.com',
            password: architectPassword,
            role: 'architect',
            monthlySalary: 50000,
            salaryPaymentDay: 1
        });
        console.log('Architect seeded: architect / architect123');

        // 2. Update Director Password in .env
        console.log('Updating Director password in .env...');
        const directorPasswordHash = await bcrypt.hash('admin123!', 10);

        const envPath = path.join(__dirname, '.env');
        let envContent = fs.readFileSync(envContentPath = envPath, 'utf8');

        // Replace or append ADMIN_PASSWORD_HASH
        if (envContent.includes('ADMIN_PASSWORD_HASH=')) {
            envContent = envContent.replace(
                /ADMIN_PASSWORD_HASH=.*/,
                `ADMIN_PASSWORD_HASH=${directorPasswordHash}`
            );
        } else {
            envContent += `\nADMIN_PASSWORD_HASH=${directorPasswordHash}`;
        }

        fs.writeFileSync(envPath, envContent);
        console.log('Director password updated in .env: admin123!');

        console.log('Seeding complete.');
        process.exit(0);
    } catch (err) {
        console.error('Seeding failed:', err);
        process.exit(1);
    }
}

seed();
