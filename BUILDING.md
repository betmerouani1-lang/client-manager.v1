# Building BET.Merouani Manager Portable

## Prerequisites
- Node.js (v18+)
- Internet connection (for first build to download runtimes)

## Build Commands

### Full Build
To build the complete portable installer:
```bash
npm run build:portable
```
This will:
1. Download portable Node.js and MongoDB (cached in `temp/`)
2. Build the React frontend
3. Prepare the Backend
4. Create Launcher scripts
5. Compile the NSIS installer

### Output
The final installer will be located at:
`c:\project-manager-build\output\BET-Merouani-Manager-Setup.exe`

## Build Structure
The build is performed in `c:\project-manager-build` to avoid modifying the source directory.

- `runtime/`: Contains portable Node.js and MongoDB
- `app/`: Contains the application code
- `launchers/`: Contains batch scripts
- `installer/`: Contains NSIS scripts and resources

## Troubleshooting Build
If the build fails:
1. Check `npm run build:status` to see progress.
2. Run `npm run build:resume` to try again.
3. If NSIS fails, ensure you have internet access to download the portable compiler.
