# BET.Merouani Manager - Installation Guide

## System Requirements
- Windows 10 or Windows 11 (64-bit)
- 4GB RAM minimum
- 1GB free disk space

## Installation Modes

### 1. Server Mode (Main Installation)
**Install this on ONE computer that will act as the server.**
This computer will store the database and files.

1. Insert DVD/USB.
2. Run `BET-Merouani-Manager-Setup.exe`.
3. Select **"Serveur (Application Complète)"**.
4. Click Install.
5. After installation, double-click **"BET.Merouani Manager (Serveur)"** on desktop.
6. The application will launch in your browser.
7. **Keep the black windows open** (these are the server processes).

### 2. Client Mode (Other Computers)
**Install this on other computers to connect to the server.**

1. Insert DVD/USB.
2. Run `BET-Merouani-Manager-Setup.exe`.
3. Select **"Client (Raccourci Uniquement)"**.
4. Click Install.
5. **Configuration:**
   - Open File Explorer.
   - Go to `%APPDATA%\BETMerouani`.
   - Create a file named `server-url.txt`.
   - Enter the IP address of the server computer (e.g., `http://192.168.1.10:3000`).
6. Double-click **"BET.Merouani Manager (Client)"** on desktop.

## First Run Setup (Server)
1. On the server computer, run the **"Setup"** script from the installation folder (or Start Menu if available).
2. This will generate secure keys for the application.

## Troubleshooting

### "Application won't start"
- Ensure you installed "Server Mode" on at least one PC.
- Check if the black server windows are open.
- Try running as Administrator.

### "Client cannot connect"
- Ensure Server PC is turned on and app is running.
- Check network connection.
- Verify the IP address in `server-url.txt`.
- You may need to allow Node.js through Windows Firewall on the Server PC.

## Backup
To backup your data:
1. Stop the application.
2. Copy the `runtime\mongodb\data` folder to a safe location.
