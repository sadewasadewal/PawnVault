const { app, BrowserWindow } = require('electron');
const { spawn } = require('child_process');
const path = require('path');

let backendProcess;

function startServers() {
  const backendPath = path.join(__dirname, 'backend');

  // Spawn unified engine mapping
  backendProcess = spawn('bash', ['-lc', 'npm run dev'], { cwd: backendPath });

  backendProcess.stdout.on('data', (data) => console.log('Unified Server:', data.toString()));
  backendProcess.stderr.on('data', (data) => console.error('Server Err:', data.toString()));
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0B0F19',
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false
    }
  });

  win.loadURL(`data:text/html;charset=utf-8,
    <html style="background:%230B0F19; color:cyan; display:flex; justify-content:center; align-items:center; font-family:sans-serif; height:100vh;">
      <h2>Booting PawnVault Intranet & Database...</h2>
    </html>
  `);

  setTimeout(() => {
    // The iPad network broadcasts from 3000 now!
    win.loadURL('http://localhost:3000');
  }, 4500);
}

app.whenReady().then(() => {
  startServers();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('will-quit', () => {
  console.log("Shutting down the unified database...");
  if (backendProcess) backendProcess.kill('SIGINT');
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
