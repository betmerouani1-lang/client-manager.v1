; BET.Merouani Tray App Installer (NSIS)
; Installs the tray app for managing the webapp services

!include "MUI2.nsh"

Name "BET.Merouani Tray App"
OutFile "BET-Merouani-Tray-Setup.exe"
InstallDir "$PROGRAMFILES\BET.Merouani Tray"
RequestExecutionLevel user

Section "Tray App"
  SetOutPath "$INSTDIR"
  File /r "..\tray-app\*.*"
  CreateShortcut "$DESKTOP\BET.Merouani Tray.lnk" "$INSTDIR\node_modules\.bin\electron.cmd" "." "$INSTDIR\icon.ico" 0
SectionEnd

Section "Uninstall"
  Delete "$DESKTOP\BET.Merouani Tray.lnk"
  RMDir /r "$INSTDIR"
SectionEnd
