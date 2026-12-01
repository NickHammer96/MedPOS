@echo off
REM Chay MedPOS va tu khoi dong lai neu bi loi / tat dot ngot.
REM Nhat ky (log) ghi vao thu muc logs\ cua du an.
cd /d "%~dp0..\.."
if not exist logs mkdir logs
if not exist client\dist\index.html (
  echo Chua co ban build giao dien, dang build...
  call npm run build >> logs\medpos.log 2>&1
)
:loop
echo [%date% %time%] Khoi dong MedPOS >> logs\medpos.log
REM Dung duong dan day du de script dung chi tat dung MedPOS (khong dung nham MotoPOS neu chay chung may)
node "%CD%\server\src\index.js" >> logs\medpos.log 2>&1
echo [%date% %time%] MedPOS da dung (ma loi %errorlevel%), khoi dong lai sau 5 giay >> logs\medpos.log
timeout /t 5 /nobreak >nul
goto loop
