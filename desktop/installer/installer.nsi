; The installer for the small (WebView2) build: installs for the current user only, no administrator rights needed,
; with shortcuts on the desktop and in the Start menu and an uninstaller in Windows' list of apps.
Unicode true
SetCompressor /SOLID lzma
RequestExecutionLevel user

!define NAME "AFGHAN 1979-1989"
!define EXE "AFGHAN-1979-1989.exe"
!define VERSION "1.7.10"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\AFGHAN-1979-1989"
!ifndef SRC
  !define SRC "..\dist\AFGHAN-1979-1989-lite.exe"
!endif
!ifndef OUT
  !define OUT "..\dist\AFGHAN-1979-1989-Setup.exe"
!endif

Name "${NAME}"
OutFile "${OUT}"
InstallDir "$LOCALAPPDATA\Programs\${NAME}"
InstallDirRegKey HKCU "${UNKEY}" "InstallLocation"
BrandingText "${NAME}"
VIProductVersion "${VERSION}.0"
VIAddVersionKey "ProductName" "${NAME}"
VIAddVersionKey "FileDescription" "${NAME} Setup"
VIAddVersionKey "FileVersion" "${VERSION}"
VIAddVersionKey "ProductVersion" "${VERSION}"
VIAddVersionKey "LegalCopyright" "romkaperez"

!include "MUI2.nsh"
!define MUI_ICON "..\icon\icon.ico"
!define MUI_UNICON "..\icon\icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_LANGDLL_ALLLANGUAGES

!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

; English first: it is the default where the system language is neither
!insertmacro MUI_LANGUAGE "English"
!insertmacro MUI_LANGUAGE "Russian"
!insertmacro MUI_LANGUAGE "Ukrainian"

LangString Running ${LANG_ENGLISH} "${NAME} is running. Close the game and press OK."
LangString Running ${LANG_RUSSIAN} "${NAME} запущена. Закройте игру и нажмите OK."
LangString Running ${LANG_UKRAINIAN} "${NAME} запущена. Закрийте гру й натисніть OK."

Function .onInit
  !insertmacro MUI_LANGDLL_DISPLAY
FunctionEnd
Function un.onInit
  !insertmacro MUI_UNGETLANGUAGE
FunctionEnd

; the game must not be running while its file is replaced or removed
!macro WaitClosed
  retry:
    ClearErrors
    FileOpen $0 "$INSTDIR\${EXE}" a
    IfErrors 0 free
      IfFileExists "$INSTDIR\${EXE}" 0 free
      MessageBox MB_OKCANCEL|MB_ICONEXCLAMATION "$(Running)" IDOK retry
      Abort
  free:
    FileClose $0
!macroend

Section "${NAME}" SecGame
  SectionIn RO
  SetOutPath "$INSTDIR"
  !insertmacro WaitClosed
  File "/oname=${EXE}" "${SRC}"
  ; WebView2's page cache from an older version (saves and settings live elsewhere and are kept)
  RMDir /r "$APPDATA\${EXE}\EBWebView\Default\Cache"
  RMDir /r "$APPDATA\${EXE}\EBWebView\Default\Code Cache"
  RMDir /r "$APPDATA\AFGHAN-1979-1989-lite.exe\EBWebView\Default\Cache"
  RMDir /r "$APPDATA\AFGHAN-1979-1989-lite.exe\EBWebView\Default\Code Cache"
  WriteUninstaller "$INSTDIR\Uninstall.exe"
  CreateDirectory "$SMPROGRAMS\${NAME}"
  CreateShortcut "$SMPROGRAMS\${NAME}\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortcut "$SMPROGRAMS\${NAME}\Uninstall.lnk" "$INSTDIR\Uninstall.exe"
  CreateShortcut "$DESKTOP\${NAME}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  ; the entry in Windows' list of installed apps
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${NAME}"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "romkaperez"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Uninstall.exe"'
  WriteRegStr HKCU "${UNKEY}" "URLInfoAbout" "https://github.com/romkaperez/afghan-1979-1989"
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
  WriteRegDWORD HKCU "${UNKEY}" "EstimatedSize" 4500
SectionEnd

Section "Uninstall"
  !insertmacro WaitClosed
  Delete "$INSTDIR\${EXE}"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir /r "$INSTDIR\.tmp"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\${NAME}.lnk"
  RMDir /r "$SMPROGRAMS\${NAME}"
  DeleteRegKey HKCU "${UNKEY}"
SectionEnd
