const fs = require('fs');
const path = require('path');

const source = path.join(__dirname, '../public/icon.ico');
const destDir = path.join(__dirname, '../resources');
const dest = path.join(destDir, 'icon.ico');

if (!fs.existsSync(destDir)) {
    fs.mkdirSync(destDir);
}

console.log(`Copying ${source} to ${dest}...`);

try {
    fs.copyFileSync(source, dest);
    console.log('Icon copied successfully');
} catch (err) {
    console.error('Error copying icon:', err);
    process.exit(1);
}
