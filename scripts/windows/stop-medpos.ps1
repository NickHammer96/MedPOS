# Dừng MedPOS đang chạy nền (cả vòng lặp tự khởi động lại).
param([switch]$Quiet)
$procs = Get-CimInstance Win32_Process | Where-Object {
  ($_.Name -eq 'cmd.exe' -and $_.CommandLine -like '*start-medpos.bat*') -or
  ($_.Name -eq 'node.exe' -and $_.CommandLine -like '*server\src\index.js*')
}
foreach ($p in $procs) { Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue }
if (-not $Quiet) {
  if ($procs) { Write-Host 'Da dung MedPOS.' -ForegroundColor Green } else { Write-Host 'MedPOS khong chay.' }
}
