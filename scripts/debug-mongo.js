const fs = require('fs');
const path = require('path');

const BUILD_DIR = 'c:\\project-manager-build';
const MONGO_DIR = path.join(BUILD_DIR, 'runtime', 'mongodb');

console.log('Checking MongoDB directory:', MONGO_DIR);

if (fs.existsSync(MONGO_DIR)) {
    console.log('Exists!');
    try {
        const files = fs.readdirSync(MONGO_DIR, { recursive: true });
        console.log('Files:', files);
    } catch (e) {
        console.log('Error listing files:', e.message);
    }
} else {
    console.log('Does not exist.');
}
