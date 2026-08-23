!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!ifndef BUILD_UNINSTALLER
Var StickyStartOnLoginDialog
Var StickyStartOnLoginCheckbox
Var StickyStartOnLoginState
Var StickyStartOnLoginSeen

!macro customPageAfterChangeDir
  Page custom StickyStartOnLoginCreate StickyStartOnLoginLeave
!macroend

Function StickyStartOnLoginCreate
  StrCpy $StickyStartOnLoginSeen "1"
  nsDialogs::Create 1018
  Pop $StickyStartOnLoginDialog
  ${If} $StickyStartOnLoginDialog == error
    Abort
  ${EndIf}

  ${NSD_CreateCheckbox} 0 20u 100% 24u "Windows 起動時に StickyNote を起動する / Start StickyNote when Windows starts"
  Pop $StickyStartOnLoginCheckbox
  ${NSD_SetState} $StickyStartOnLoginCheckbox ${BST_UNCHECKED}

  nsDialogs::Show
FunctionEnd

Function StickyStartOnLoginLeave
  ${NSD_GetState} $StickyStartOnLoginCheckbox $StickyStartOnLoginState
FunctionEnd

!macro customInstall
  ${If} $StickyStartOnLoginSeen == "1"
    ${If} $StickyStartOnLoginState == ${BST_CHECKED}
      WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "StickyNote" '"$INSTDIR\StickyNote.exe"'
    ${Else}
      DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "StickyNote"
    ${EndIf}
  ${EndIf}
!macroend
!endif

!macro customUnInstall
  DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "StickyNote"
!macroend
