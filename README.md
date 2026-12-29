# PnL Valet

Трекер личных финансов. Можно вести несколько счетов, записывать доходы и расходы, планировать бюджет, следить за целями и смотреть статистику.

**Стек:** Nuxt 5 (alpha), TypeScript, SCSS, собственный UI-kit, IndexedDB, PWA.

## Запуск

Node.js 26 и Bun.

```sh
bun install --frozen-lockfile
bun run dev
```

По умолчанию приложение работает локально, без аккаунта. Для подключения API укажите в `.env`:

```dotenv
WALLET_API_URL=https://wallet.rtm-app.ru/api
```

Подключение гостевого аккаунта уже есть, синхронизации операций пока нет. Для статического хостинга нужен прокси на `/api/**`.

## Проверки

```sh
bun run lint
bun run typecheck
bun run test
bunx playwright install chromium webkit
bun run test:browser
```

Браузерные тесты собирают приложение и используют тестовый API. Для проверки офлайна: `OFFLINE=1 bun run test:browser`.

## Сборка

```sh
bun run build
bun run preview
```

Статическая сборка находится в `.output/public`. Service Worker работает в production, в dev отключён.

## Структура

Общая логика, UI-kit, фичи и страницы разделены в `app/components`. Стили и шрифты находятся в `app/assets`, настройки Nuxt в `config`.

Данные хранятся в браузере. Резервную копию в JSON можно скачать в настройках. Не публикуйте её: файл содержит незашифрованные финансовые данные.
