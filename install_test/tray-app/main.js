
const { app, Menu, Tray, shell } = require('electron');
const path = require('path');
const { spawn, exec, execSync } = require('child_process');
const http = require('http');

let tray = null;
let backend = null;
let frontend = null;
let mongo = null;

// Use the actual install directory as the app root
const APP_ROOT = process.cwd();
const NODE_EXE = path.join(APP_ROOT, 'runtime', 'nodejs', 'node.exe');
const MONGO_BIN = path.join(APP_ROOT, 'runtime', 'mongodb', 'bin', 'mongod.exe');
const MONGO_DATA = path.join(APP_ROOT, 'runtime', 'mongodb', 'data');
const BACKEND_PATH = path.join(APP_ROOT, 'app', 'backend', 'server.js');
const FRONTEND_PATH = path.join(APP_ROOT, 'app', 'frontend-server', 'server.js');

function freePort5000() {
  try {
    execSync('for /f "tokens=5" %a in ("netstat -ano | findstr :5000") do taskkill /PID %a /F', { shell: 'cmd.exe' });
  } catch (e) { /* ignore if nothing to kill */ }
}

function startMongo() {
  if (mongo) return;
  mongo = spawn(MONGO_BIN, ["--dbpath", MONGO_DATA, "--port", "27017", "--bind_ip", "127.0.0.1"], { detached: true });
  mongo.on('exit', () => { mongo = null; });
}

function startBackend() {
  if (backend) return;
  freePort5000();
  backend = spawn(NODE_EXE, [BACKEND_PATH], { cwd: path.dirname(BACKEND_PATH), detached: true });
  backend.on('exit', () => { backend = null; });
}

function startFrontend() {
  if (frontend) return;
  frontend = spawn(NODE_EXE, [FRONTEND_PATH], { cwd: path.dirname(FRONTEND_PATH), detached: true });
  frontend.on('exit', () => { frontend = null; });
}

function stopAll() {
  if (mongo) { process.kill(-mongo.pid); mongo = null; }
  if (backend) { process.kill(-backend.pid); backend = null; }
  if (frontend) { process.kill(-frontend.pid); frontend = null; }
  exec('taskkill /F /IM node.exe');
  exec('taskkill /F /IM mongod.exe');
}

function waitForBackendReady(cb, retries = 20) {
  const tryConnect = () => {
    http.get('http://localhost:5000/api/ping', res => {
      if (res.statusCode === 200) cb();
      else retry();
    }).on('error', retry);
  };
  function retry() {
    if (retries > 0) {
      setTimeout(() => { waitForBackendReady(cb, retries - 1); }, 1000);
    }
  }
  tryConnect();
}

function openWebapp() {
  waitForBackendReady(() => {
    shell.openExternal('http://localhost:3000');
  });
}

app.whenReady().then(() => {
  tray = new Tray(path.join(__dirname, 'icon.ico'));
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Start All', click: () => { startMongo(); startBackend(); startFrontend(); } },
    { label: 'Open Webapp', click: openWebapp },
    { label: 'Stop All', click: stopAll },
    { type: 'separator' },
    { label: 'Exit', click: () => { stopAll(); app.quit(); } }
  ]);
  tray.setToolTip('BET.Merouani Manager');
  tray.setContextMenu(contextMenu);
});

app.on('window-all-closed', (e) => { e.preventDefault(); });
app.on('before-quit', stopAll);
