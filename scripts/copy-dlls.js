const fs = require('fs');
const path = require('path');

const BUILD_DIR = 'c:\\project-manager-build';
const vcRuntimeDest = path.join(BUILD_DIR, 'runtime', 'mongodb', 'bin');

console.log('Step 6: Copying Visual C++ Runtime DLLs\n');
console.log('   MongoDB requires vcruntime140.dll and msvcp140.dll');

try {
    console.log('   Copying DLLs from system...');

    // Check if DLLs exist in system32
    const systemDlls = [
        { name: 'vcruntime140.dll', source: 'C:\\Windows\\System32\\vcruntime140.dll' },
        { name: 'vcruntime140_1.dll', source: 'C:\\Windows\\System32\\vcruntime140_1.dll' },
        { name: 'msvcp140.dll', source: 'C:\\Windows\\System32\\msvcp140.dll' }
    ];

    let allDllsFound = true;
    for (const dll of systemDlls) {
        if (fs.existsSync(dll.source)) {
            const destPath = path.join(vcRuntimeDest, dll.name);
            fs.copyFileSync(dll.source, destPath);
            console.log(`   ✅ Copied ${dll.name} from system`);
        } else {
            console.log(`   ⚠️  ${dll.name} not found in system`);
            allDllsFound = false;
        }
    }

    if (!allDllsFound) {
        console.log('\n   ⚠️  WARNING: Some VC++ Runtime DLLs not found!');
        console.log('   MongoDB may not work on systems without VC++ Runtime installed.');
    } else {
        console.log('   ✅ All VC++ Runtime DLLs copied successfully\n');
    }

} catch (error) {
    console.log('   ⚠️  Could not copy VC++ Runtime DLLs');
    console.log('   Error:', error.message);
}
