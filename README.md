# Rapira Web App

Простая веб-версия для просмотра курса Rapira.

## Что умеет
- тянет курсы с Rapira через сервер
- показывает `close`, `ask`, `bid`, `high`, `low`, `open`
- автообновляется
- работает как обычный сайт

## Запуск
```bash
npm install
npm start
```

Открой:
```bash
http://localhost:3000
```

## Если нужно поменять API host
```bash
RAPIRA_API_BASE=https://api.rapira.net npm start
```

Или на Windows PowerShell:
```powershell
$env:RAPIRA_API_BASE="https://api.rapira.net"
npm start
```
