; BET.Merouani Manager Installer Script
; Requires NSIS 3.0+

!include "MUI2.nsh"
!include "FileFunc.nsh"
!include "LogicLib.nsh"

;--------------------------------
;General

  Name "BET.Merouani Manager"
  OutFile "..\output\BET-Merouani-Manager-Setup-Final.exe"
  Unicode True
  SetOverwrite on

  ; Default installation folder
  InstallDir "C:\BET.Merouani Manager"
  
  ; Get installation folder from registry if available
  InstallDirRegKey HKCU "Software\BETMerouaniManager" ""

  ; Request application privileges for Windows Vista+
  RequestExecutionLevel admin

;--------------------------------
;Interface Settings

  !define MUI_ABORTWARNING
  !define MUI_ICON "..\installer\resources\icon.ico"
  !define MUI_UNICON "..\installer\resources\icon.ico"

;--------------------------------
;Functions

Function .onInit
  MessageBox MB_YESNO|MB_ICONQUESTION "Voulez-vous arrêter les processus en cours (node.exe, mongod.exe) pour éviter les erreurs d'installation ?" IDNO +3
    nsExec::Exec 'taskkill /F /IM node.exe'
    nsExec::Exec 'taskkill /F /IM mongod.exe'
FunctionEnd

Function un.onInit
  MessageBox MB_YESNO|MB_ICONQUESTION "Voulez-vous arrêter les processus en cours avant la désinstallation ?" IDNO +3
    nsExec::Exec 'taskkill /F /IM node.exe'
    nsExec::Exec 'taskkill /F /IM mongod.exe'
FunctionEnd

;--------------------------------
;Pages

  !insertmacro MUI_PAGE_WELCOME
  !insertmacro MUI_PAGE_LICENSE "..\installer\resources\license.txt"
  !insertmacro MUI_PAGE_COMPONENTS
  !insertmacro MUI_PAGE_DIRECTORY
  !insertmacro MUI_PAGE_INSTFILES
  !insertmacro MUI_PAGE_FINISH

  !insertmacro MUI_UNPAGE_WELCOME
  !insertmacro MUI_UNPAGE_CONFIRM
  !insertmacro MUI_UNPAGE_INSTFILES
  !insertmacro MUI_UNPAGE_FINISH

;--------------------------------
;Languages

  !insertmacro MUI_LANGUAGE "French"

;--------------------------------
;Installer Sections

Section "Serveur (Application Complète)" SecServer
  SetOutPath "$INSTDIR"
  
  ; Store installation folder
  WriteRegStr HKCU "Software\BETMerouaniManager" "" $INSTDIR
  
  ; Copy Runtime
  DetailPrint "Installation de Node.js..."
  SetOutPath "$INSTDIR\runtime\nodejs"
  File /r "..\runtime\nodejs\*.*"
  
  DetailPrint "Installation de MongoDB..."
  SetOutPath "$INSTDIR\runtime\mongodb"
  File /r "..\runtime\mongodb\*.*"
  
  ; Copy App
  DetailPrint "Installation de l'application..."
  SetOutPath "$INSTDIR\app"
  File /r "..\app\*.*"

  ; Copy backend .env example and rename to .env
  DetailPrint "Configuration de l'environnement..."
  SetOutPath "$INSTDIR\app\backend"
  File "..\app\backend\.env.example"
  Rename "$INSTDIR\app\backend\.env.example" "$INSTDIR\app\backend\.env"
  
  ; Copy Tray App
  DetailPrint "Installation du Tray App..."
  SetOutPath "$INSTDIR\tray-app"
  File /r "..\app\tray-app\*.*"

  ; Copy Icon
  SetOutPath "$INSTDIR"
  File "..\installer\resources\icon.ico"

  ; Copy Launcher Scripts
  DetailPrint "Installation des scripts de lancement..."
  SetOutPath "$INSTDIR"
  File "c:\project-manager-build\launchers\Launch Server.vbs"
  File "c:\project-manager-build\launchers\Start Server Mode.bat"
  File "c:\project-manager-build\launchers\Stop Application.bat"
  File "c:\project-manager-build\launchers\Splash.hta"
  File "c:\project-manager-build\launchers\LaunchWithSplash.vbs"
  
  ; Create Shortcuts
  CreateDirectory "$SMPROGRAMS\BET.Merouani Manager"
  CreateShortcut "$SMPROGRAMS\BET.Merouani Manager\Lancer Serveur.lnk" "$SYSDIR\wscript.exe" '"$INSTDIR\Launch Server.vbs"' "$INSTDIR\icon.ico" 0
  CreateShortcut "$SMPROGRAMS\BET.Merouani Manager\Arrêter Application.lnk" "$INSTDIR\Stop Application.bat" "" "$INSTDIR\icon.ico" 0
  
  ; Desktop Shortcut - Uses HTA Splash Screen for visual feedback!
  CreateShortcut "$DESKTOP\BET.Merouani Manager.lnk" "$SYSDIR\wscript.exe" '"$INSTDIR\LaunchWithSplash.vbs"' "$INSTDIR\icon.ico" 0
  
  ; Create Uninstaller
  WriteUninstaller "$INSTDIR\Uninstall.exe"

SectionEnd

Section "Client (Raccourci Uniquement)" SecClient
  SetOutPath "$INSTDIR"
  
  ; Store installation folder
  WriteRegStr HKCU "Software\BETMerouaniManager" "" $INSTDIR
  
  ; Copy Client Launcher
  File "..\launchers\Start Client Mode.bat"
  
  ; Copy Icon
  File "..\installer\resources\icon.ico"
  
  ; Create Shortcuts
  CreateDirectory "$SMPROGRAMS\BET.Merouani Manager"
  CreateShortcut "$SMPROGRAMS\BET.Merouani Manager\Lancer Client.lnk" "$INSTDIR\Start Client Mode.bat" "" "$INSTDIR\icon.ico" 0
  CreateShortcut "$DESKTOP\BET.Merouani Manager (Client).lnk" "$INSTDIR\Start Client Mode.bat" "" "$INSTDIR\icon.ico" 0
  
  ; Create Uninstaller
  WriteUninstaller "$INSTDIR\Uninstall.exe"

SectionEnd

;--------------------------------
;Descriptions

  ;Language strings
  LangString DESC_SecServer ${LANG_FRENCH} "Installe le serveur complet (Base de données, Backend, Frontend). Requis sur au moins un PC."
  LangString DESC_SecClient ${LANG_FRENCH} "Installe uniquement le raccourci pour se connecter au serveur. Requis pour les autres PC."

  ;Assign language strings to sections
  !insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
    !insertmacro MUI_DESCRIPTION_TEXT ${SecServer} $(DESC_SecServer)
    !insertmacro MUI_DESCRIPTION_TEXT ${SecClient} $(DESC_SecClient)
  !insertmacro MUI_FUNCTION_DESCRIPTION_END

;--------------------------------
;Uninstaller Section

Section "Uninstall"

  ; Remove files
  RMDir /r "$INSTDIR\app"
  RMDir /r "$INSTDIR\runtime"
  Delete "$INSTDIR\*.bat"
  Delete "$INSTDIR\Uninstall.exe"

  ; Remove shortcuts
  RMDir /r "$SMPROGRAMS\BET.Merouani Manager"
  Delete "$DESKTOP\BET.Merouani Manager (Serveur).lnk"
  Delete "$DESKTOP\BET.Merouani Manager (Client).lnk"

  ; Remove registry keys
  DeleteRegKey /ifempty HKCU "Software\BETMerouaniManager"

  RMDir "$INSTDIR"

SectionEnd
