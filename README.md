# Канбан-доска: E2E-тесты на Playwright

![13 passed](./screenshots/tests.png)

## Запуск
```
npm install
npx playwright install chromium
npm test
```
Сервер (`http-server public -p 3000`) поднимается сам. Отчёт: `npm run report`.

Тесты: `tests/kanban.spec.js` (13 тестов).


