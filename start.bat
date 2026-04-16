@echo off
chcp 65001 > nul
title 大富豪 起動中...

echo 大富豪オンライン対戦 を起動しています...
echo.

:: サーバー起動
start "大富豪サーバー" cmd /k "cd /d "%~dp0" && npm run dev:server"

:: クライアント起動
start "大富豪クライアント" cmd /k "cd /d "%~dp0" && npm run dev:client"

:: 3秒待ってブラウザを開く
echo 3秒後にブラウザを開きます...
timeout /t 3 /nobreak > nul

start "" "http://localhost:5173"

echo.
echo 起動完了！ブラウザが開かない場合は http://localhost:5173 を手動で開いてください。
timeout /t 5 /nobreak > nul
