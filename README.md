# Бери на праздник

React-приложение для аренды оборудования. Каталог открыт для гостей. Владельцы публикуют оборудование, а арендаторы выбирают даты и отправляют заявки.

## Локальная разработка

```sh
npm ci
npm start
```

Для разработки нужен Node.js 22. Откройте `http://localhost:3000`. Сервер разработки перенаправляет запросы `/api` в Spring Boot на `http://localhost:18080`. Для другого сервера задайте `BACKEND_PROXY_TARGET` перед запуском. Если браузер должен обращаться к API напрямую, задайте `REACT_APP_API_URL` перед сборкой и настройте разрешённый origin и методы в API. Адрес API становится частью сборки, поэтому переменные `REACT_APP_*` подходят только для общедоступных значений.

## Запуск в Docker Compose

Для запуска требуются Docker Compose 2.20 или новее и соседний каталог `../back-end/equipment_rental_marketplace`. Перед запуском передайте `POSTGRES_PASSWORD`, `JWT_SECRET`, `SMTP_HOST`, `SMTP_USERNAME`, `SMTP_PASSWORD` и `SMTP_FROM` через окружение или локальный файл `.env`. `JWT_SECRET` должен содержать не менее 32 байт после декодирования Base64. Порт SMTP по умолчанию — 587. Для инициализации PostgreSQL Compose использует `POSTGRES_PASSWORD` из того же файла.

```sh
docker compose up --build
```

Интерфейс доступен на `http://localhost:5173`. Nginx передаёт `/api` Spring Boot и обслуживает прямые ссылки React Router, включая ссылки подтверждения почты из писем.

## Проверки

```sh
npm run build
npm run lint
npm run typecheck
npm test -- --watchAll=false
```

Кабинеты используют `GET /api/orders/my` и `PATCH /api/orders/{id}/status` из задания. Эти маршруты отсутствуют в текущем Spring-контроллере. Для открытия спора интерфейс отправляет `{ status: 'DISPUTED', reason }`. Кабинеты показывают сообщение об ошибке, если сервер не поддерживает нужный маршрут.
