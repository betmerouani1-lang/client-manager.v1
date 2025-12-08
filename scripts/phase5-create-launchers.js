#!/usr/bin/env node

/**
 * Phase 5: Create Launcher Scripts
 * FIXED: Simple IE-compatible HTA (no flexbox, basic CSS)
 */

const fs = require('fs');
const path = require('path');

const BUILD_DIR = 'c:\\project-manager-build';
const LAUNCHERS_DIR = path.join(BUILD_DIR, 'launchers');

console.log('🚀 Starting Phase 5: Create Launcher Scripts\n');

if (!fs.existsSync(LAUNCHERS_DIR)) {
    fs.mkdirSync(LAUNCHERS_DIR, { recursive: true });
}

// 1. Silent Batch File
console.log('📝 Creating Silent Server Launcher...');
const serverLauncher = `@echo off
setlocal EnableDelayedExpansion

set "APP_ROOT=%~dp0"
set "NODE_EXE=%APP_ROOT%runtime\\nodejs\\node.exe"
set "MONGO_BIN=%APP_ROOT%runtime\\mongodb\\bin"
set "MONGO_DATA=%APP_ROOT%runtime\\mongodb\\data"

if not exist "%NODE_EXE%" exit /b 1
if not exist "%MONGO_BIN%\\mongod.exe" exit /b 1
if not exist "%MONGO_DATA%" mkdir "%MONGO_DATA%"

start /B "" "%MONGO_BIN%\\mongod.exe" --dbpath "%MONGO_DATA%" --port 27017 --bind_ip 127.0.0.1 --logpath "%MONGO_DATA%\\mongodb.log" >nul 2>&1
timeout /t 5 >nul

set PORT=5000
set NODE_ENV=production
set PORTABLE_MODE=true
set MONGODB_URI=mongodb://127.0.0.1:27017/client-manager
set FRONTEND_URL=http://localhost:3000
start /B "" "%NODE_EXE%" "%APP_ROOT%app\\backend\\server.js" >"%APP_ROOT%server_startup.log" 2>&1
timeout /t 5 >nul

set PORT=3000
set BACKEND_URL=http://localhost:5000
start /B "" "%NODE_EXE%" "%APP_ROOT%app\\frontend-server\\server.js" >"%APP_ROOT%frontend_startup.log" 2>&1
timeout /t 3 >nul

start "" "http://localhost:3000"
`;

fs.writeFileSync(path.join(LAUNCHERS_DIR, 'Start Server Mode.bat'), serverLauncher);

// 2. Modern HTA with App Style
console.log('📝 Creating Launcher HTA...');
const completeHTA = `<html>
<head>
<title>BET.Merouani Manager</title>
<HTA:APPLICATION
    ID="AppLauncher"
    APPLICATIONNAME="BET Merouani Manager"
    BORDER="none"
    BORDERSTYLE="none"
    CAPTION="no"
    MAXIMIZEBUTTON="no"
    MINIMIZEBUTTON="no"
    SCROLL="no"
    SINGLEINSTANCE="yes"
    SYSMENU="no"
    SHOWINTASKBAR="yes"
/>
<style>
html, body {
    margin: 0;
    padding: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
}
body {
    font-family: Segoe UI, Tahoma, Arial, sans-serif;
    background: #1e1b4b;
}
.container {
    width: 100%;
    height: 100%;
    text-align: center;
    padding: 40px 30px;
}
.card {
    background: #312e81;
    border: 1px solid #4338ca;
    border-radius: 16px;
    padding: 35px 30px;
    max-width: 380px;
    margin: 0 auto;
}
.icon {
    font-size: 50px;
    margin-bottom: 15px;
}
h1 {
    color: #a5b4fc;
    font-size: 28px;
    margin: 0 0 5px 0;
    font-weight: 600;
}
h2 {
    color: #6366f1;
    font-size: 16px;
    font-weight: normal;
    margin: 0 0 25px 0;
}
.hint {
    color: #c7d2fe;
    font-size: 14px;
    margin-bottom: 20px;
    line-height: 1.4;
}
input[type=password] {
    width: 90%;
    padding: 14px 16px;
    font-size: 15px;
    border: 2px solid #4338ca;
    border-radius: 10px;
    background: #1e1b4b;
    color: white;
    margin-bottom: 15px;
}
button {
    width: 90%;
    padding: 14px;
    font-size: 15px;
    border: none;
    border-radius: 10px;
    background: linear-gradient(135deg, #8b5cf6, #6366f1);
    color: white;
    cursor: pointer;
    font-weight: 600;
}
button:hover {
    background: linear-gradient(135deg, #a78bfa, #818cf8);
}
#setupPanel {
    display: none;
}
#progressPanel {
    display: none;
}
.progress-box {
    width: 90%;
    height: 10px;
    background: #1e1b4b;
    border-radius: 5px;
    margin: 20px auto;
    overflow: hidden;
    border: 1px solid #4338ca;
}
.progress-fill {
    height: 100%;
    width: 0%;
    background: linear-gradient(90deg, #8b5cf6, #22c55e);
    border-radius: 5px;
}
#status {
    color: #c7d2fe;
    font-size: 15px;
}
#error {
    color: #f87171;
    font-size: 13px;
    margin-top: 10px;
}
.close-btn {
    position: absolute;
    top: 10px;
    right: 15px;
    color: #6366f1;
    font-size: 20px;
    cursor: pointer;
    background: none;
    border: none;
    width: auto;
    padding: 5px 10px;
}
.close-btn:hover {
    color: #a5b4fc;
}
</style>
</head>
<body>
<button class="close-btn" onclick="self.close()">X</button>
<div class="container">
    <div class="card">
        <h1>BET.Merouani</h1>
        <h2>Manager</h2>
        
        <div id="setupPanel">
            <p class="hint">Veuillez definir le mot de passe administrateur<br>pour securiser votre application.</p>
            <input type="password" id="password" placeholder="Mot de passe" onkeypress="vbscript:OnKeyPress">
            <button id="setupBtn" onclick="vbscript:DoSetup">Valider et Demarrer</button>
            <div id="error"></div>
        </div>
        
        <div id="progressPanel">
            <p class="hint" id="progressHint">Demarrage de l'application...</p>
            <div class="progress-box">
                <div class="progress-fill" id="progressFill"></div>
            </div>
            <div id="status">Initialisation...</div>
        </div>
    </div>
</div>

<script language="VBScript">
Dim WshShell, fso, strAppRoot, checkCount
checkCount = 0

Sub Window_OnLoad()
    window.resizeTo 600, 480
    CenterMe
    
    Set WshShell = CreateObject("WScript.Shell")
    Set fso = CreateObject("Scripting.FileSystemObject")
    
    strAppRoot = GetAppRoot()
    
    If NeedsSetup() Then
        ShowSetup
    Else
        StartServices
    End If
End Sub

Sub CenterMe()
    Dim sw, sh
    sw = window.screen.availWidth
    sh = window.screen.availHeight
    window.moveTo (sw - 600) / 2, (sh - 480) / 2
End Sub

Function GetAppRoot()
    Dim loc
    loc = Replace(document.location.pathname, "/", "\\")
    If Left(loc, 1) = "\\" Then loc = Mid(loc, 2)
    GetAppRoot = fso.GetParentFolderName(loc)
    If Right(GetAppRoot, 1) <> "\\" Then GetAppRoot = GetAppRoot & "\\"
End Function

Function NeedsSetup()
    Dim envPath, f, line, val
    envPath = strAppRoot & "app\\backend\\.env"
    NeedsSetup = True
    
    On Error Resume Next
    If fso.FileExists(envPath) Then
        Set f = fso.OpenTextFile(envPath, 1)
        Do Until f.AtEndOfStream
            line = f.ReadLine
            If InStr(line, "ADMIN_PASSWORD_HASH=") > 0 Then
                val = Trim(Mid(line, InStr(line, "=") + 1))
                If Len(val) > 20 Then NeedsSetup = False
                Exit Do
            End If
        Loop
        f.Close
    End If
    On Error Goto 0
End Function

Sub ShowSetup()
    document.getElementById("setupPanel").style.display = "block"
    document.getElementById("progressPanel").style.display = "none"
End Sub

Sub DoSetup()
    Dim pw, nodeExe, envPath, cmd
    
    pw = document.getElementById("password").value
    If Len(pw) < 4 Then
        document.getElementById("error").innerText = "Mot de passe trop court (min 4)"
        Exit Sub
    End If
    
    document.getElementById("error").innerText = ""
    document.getElementById("setupPanel").style.display = "none"
    document.getElementById("progressPanel").style.display = "block"
    document.getElementById("status").innerText = "Configuration..."
    document.getElementById("progressFill").style.width = "25%"
    
    nodeExe = strAppRoot & "runtime\\nodejs\\node.exe"
    envPath = strAppRoot & "app\\backend\\.env"
    
    cmd = "cmd /c cd /d """ & strAppRoot & "app\\backend"" && "
    cmd = cmd & """" & nodeExe & """ -e """
    cmd = cmd & "const c=require('crypto'),b=require('bcrypt'),f=require('fs');"
    cmd = cmd & "const h=b.hashSync('" & pw & "',10),j=c.randomBytes(32).toString('hex');"
    cmd = cmd & "let v=f.existsSync('.env')?f.readFileSync('.env','utf8'):'';"
    cmd = cmd & "v=v.split('\\n').filter(l=>!l.startsWith('JWT_SECRET=')&&!l.startsWith('ADMIN_PASSWORD_HASH=')).join('\\n');"
    cmd = cmd & "f.writeFileSync('.env',v.trim()+'\\nJWT_SECRET='+j+'\\nADMIN_PASSWORD_HASH='+h+'\\n');"
    cmd = cmd & """"
    
    On Error Resume Next
    WshShell.Run cmd, 0, True
    On Error Goto 0
    
    document.getElementById("progressFill").style.width = "50%"
    document.getElementById("status").innerText = "OK!"
    
    window.setTimeout "StartServices()", 500
End Sub

Sub OnKeyPress()
    If window.event.keyCode = 13 Then
        DoSetup
    End If
End Sub

Sub StartServices()
    Dim bat
    bat = strAppRoot & "Start Server Mode.bat"
    
    document.getElementById("setupPanel").style.display = "none"
    document.getElementById("progressPanel").style.display = "block"
    document.getElementById("status").innerText = "Demarrage..."
    document.getElementById("progressFill").style.width = "10%"
    
    WshShell.Run """" & bat & """", 0, False
    
    window.setTimeout "CheckPorts()", 3000
End Sub

Sub CheckPorts()
    Dim pct
    checkCount = checkCount + 1
    
    ' Fake progress to show activity
    pct = (checkCount * 2) + 10
    If pct > 90 Then pct = 90
    
    If PortOK(27017) Then pct = pct + 10
    If PortOK(5000) Then pct = pct + 10
    If PortOK(3000) Then pct = 100
    
    document.getElementById("progressFill").style.width = pct & "%"
    
    If PortOK(3000) Then
        document.getElementById("status").innerText = "Ouverture..."
        WshShell.Run "cmd /c start http://localhost:3000", 0, False
        window.setTimeout "CloseWindow()", 1500
    ElseIf checkCount < 60 Then
        If PortOK(5000) Then
            document.getElementById("status").innerText = "Chargement du frontend..."
        ElseIf PortOK(27017) Then
            document.getElementById("status").innerText = "Demarrage du serveur..."
        Else
            document.getElementById("status").innerText = "Demarrage de la base de donnees..."
        End If
        window.setTimeout "CheckPorts()", 1000
    Else
        document.getElementById("status").innerText = "Timeout - Veuillez rafraichir la page"
        WshShell.Run "cmd /c start http://localhost:3000", 0, False
        window.setTimeout "CloseWindow()", 3000
    End If
End Sub

Sub CloseWindow()
    self.close
End Sub

Function PortOK(p)
    On Error Resume Next
    Dim h
    Set h = CreateObject("MSXML2.XMLHTTP")
    h.Open "GET", "http://127.0.0.1:" & p, False
    h.Send
    PortOK = (Err.Number = 0)
    Err.Clear
    On Error Goto 0
End Function
</script>
</body>
</html>`;

fs.writeFileSync(path.join(LAUNCHERS_DIR, 'Launcher.hta'), completeHTA);

// 3. VBS launchers
console.log('📝 Creating VBS Launcher...');
const vbsLauncher = `Set WshShell = CreateObject("WScript.Shell")
Set fso = CreateObject("Scripting.FileSystemObject")
strAppRoot = fso.GetParentFolderName(WScript.ScriptFullName)
strHtaPath = fso.BuildPath(strAppRoot, "Launcher.hta")
WshShell.Run "mshta.exe """ & strHtaPath & """", 1, False
`;

fs.writeFileSync(path.join(LAUNCHERS_DIR, 'Launch.vbs'), vbsLauncher);
fs.writeFileSync(path.join(LAUNCHERS_DIR, 'Launch Server.vbs'), vbsLauncher);
fs.writeFileSync(path.join(LAUNCHERS_DIR, 'LaunchWithSplash.vbs'), vbsLauncher);
fs.writeFileSync(path.join(LAUNCHERS_DIR, 'Splash.hta'), completeHTA);

// 4. Stop Script
console.log('📝 Creating Stop Script...');
const stopScript = `@echo off
taskkill /F /IM node.exe >nul 2>&1
taskkill /F /IM mongod.exe >nul 2>&1
`;

fs.writeFileSync(path.join(LAUNCHERS_DIR, 'Stop Application.bat'), stopScript);

console.log('✅ Phase 5 Complete!');
