# Cài MedPOS tự chạy (ẩn) mỗi khi đăng nhập Windows, rồi khởi động ngay.
# Cách chạy: chuột phải file này > "Run with PowerShell"
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$vbs = Join-Path $here 'run-hidden.vbs'
$startup = [Environment]::GetFolderPath('Startup')
$lnkPath = Join-Path $startup 'MedPOS.lnk'

$shell = New-Object -ComObject WScript.Shell
$lnk = $shell.CreateShortcut($lnkPath)
$lnk.TargetPath = 'wscript.exe'
$lnk.Arguments = '"' + $vbs + '"'
$lnk.WorkingDirectory = $here
$lnk.Description = 'MedPOS - Quan ly nha thuoc'
$lnk.Save()
Write-Host "Da tao loi tat khoi dong: $lnkPath" -ForegroundColor Green

& (Join-Path $here 'stop-medpos.ps1') -Quiet
Start-Process wscript.exe -ArgumentList ('"' + $vbs + '"')
Start-Sleep -Seconds 4
try {
  Invoke-WebRequest -UseBasicParsing -Uri 'http://localhost:4000/api/auth/status' -TimeoutSec 5 | Out-Null
  Write-Host 'MedPOS dang chay tai http://localhost:4000' -ForegroundColor Green
} catch {
  Write-Host 'MedPOS chua phan hoi. Xem nhat ky trong thu muc logs\medpos.log' -ForegroundColor Yellow
}
Read-Host 'Nhan Enter de dong'
