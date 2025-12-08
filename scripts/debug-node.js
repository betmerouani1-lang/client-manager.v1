const fs = require('fs');
const path = require('path');

const BUILD_DIR = 'c:\\project-manager-build';
const NODE_DIR = path.join(BUILD_DIR, 'runtime', 'nodejs');

console.log('Checking Node.js directory:', NODE_DIR);

if (fs.existsSync(NODE_DIR)) {
    console.log('Exists!');
    try {
        const files = fs.readdirSync(NODE_DIR);
        console.log('Files count:', files.length);
        console.log('Contains node.exe:', files.includes('node.exe'));
    } catch (e) {
        console.log('Error listing files:', e.message);
    }
} else {
    console.log('Does not exist.');
}
