# Бери на праздник

React-приложение для аренды оборудования. Каталог открыт для гостей. Владельцы публикуют оборудование, а арендаторы выбирают даты и отправляют заявки.

## Локальная разработка

```sh
npm ci
npm start
```

Для разработки нужен Node.js 22. Откройте `http://localhost:3000`. Сервер разработки перенаправляет запросы `/api` и `/uploads/equipment` в Spring Boot на `http://localhost:18080`. Для другого сервера задайте `BACKEND_PROXY_TARGET` перед запуском. Если браузер должен обращаться к API напрямую, задайте `REACT_APP_API_URL` перед сборкой и настройте разрешённый origin и методы в API. Адрес API становится частью сборки, поэтому переменные `REACT_APP_*` подходят только для общедоступных значений.

## Запуск в Docker Compose

Для запуска требуются Docker Engine и Docker Compose 2.20.3 или новее. Перед запуском передайте `POSTGRES_PASSWORD`, `JWT_SECRET`, `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD` и `SMTP_FROM` через окружение или заполните локальный файл `.env` в корне проекта. `JWT_SECRET` должен содержать не менее 32 байт после декодирования Base64. Порт SMTP по умолчанию — 587.

```powershell
Set-Location C:\webcamp
Copy-Item .env.example .env # только если .env ещё нет
# Заполните .env, затем запустите весь проект.
docker compose up --build -d
```

Интерфейс доступен на `http://localhost:5173`. Nginx передаёт `/api` и `/uploads/equipment/` Spring Boot и обслуживает прямые ссылки React Router, включая ссылки подтверждения почты из писем.

Backend доступен локально на `http://localhost:18080`, PostgreSQL — на `localhost:5432`. Данные PostgreSQL и фотографии сохраняются в именованных томах `pgdata` и `uploads`; не используйте `down -v`, если хотите их сохранить. При переносе существующей установки проверьте имя проекта Compose (`docker compose ls`) и используйте прежнее через `-p`, чтобы подключить прежние тома. Для разработки на порту 3000 задайте `FRONTEND_ORIGIN=http://localhost:3000` и `EMAIL_VERIFICATION_URL=http://localhost:3000/verify-email` для backend.

## Проверки

```sh
npm run build
npm run lint
npm run typecheck
npm test -- --watchAll=false
```
