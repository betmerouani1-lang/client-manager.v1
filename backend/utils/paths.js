const path = require('path');

// Simple path resolver for web app (no Electron)
function getAppPath(relativePath) {
    return path.join(__dirname, '..', relativePath);
}

// Set up global paths
global.__basedir = path.join(__dirname, '..');
global.__modelsdir = path.join(__basedir, 'models');

module.exports = {
    getAppPath,
    paths: {
        base: global.__basedir,
        models: global.__modelsdir
    }
};