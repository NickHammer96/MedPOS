' Chay start-medpos.bat o che do an (khong hien cua so den)
Set fso = CreateObject("Scripting.FileSystemObject")
dir = fso.GetParentFolderName(WScript.ScriptFullName)
CreateObject("WScript.Shell").Run """" & dir & "\start-medpos.bat""", 0, False
