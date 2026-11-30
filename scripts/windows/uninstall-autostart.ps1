# Gỡ MedPOS khỏi danh sách tự chạy khi đăng nhập và dừng ứng dụng.
$lnkPath = Join-Path ([Environment]::GetFolderPath('Startup')) 'MedPOS.lnk'
if (Test-Path $lnkPath) { Remove-Item $lnkPath -Force; Write-Host 'Da go tu khoi dong.' -ForegroundColor Green }
& (Join-Path (Split-Path -Parent $MyInvocation.MyCommand.Path) 'stop-medpos.ps1')
