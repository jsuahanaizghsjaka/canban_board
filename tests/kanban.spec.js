const { test, expect } = require('@playwright/test');

// ---------- помощники ----------
async function addCard(page, { title, description = '', priority } = {}) {
  await page.getByTestId('add-card-btn').click();
  await expect(page.getByTestId('card-dialog')).toBeVisible();
  await page.getByTestId('card-title-input').fill(title);
  await page.getByTestId('card-description-input').fill(description);
  if (priority) await page.getByTestId('card-priority-input').selectOption(priority);
  await page.getByTestId('save-btn').click();
  await expect(page.getByTestId('card-dialog')).not.toBeVisible();
}

const cardByTitle = (page, title) =>
  page.getByTestId('card').filter({ has: page.getByTestId('card-title').filter({ hasText: new RegExp(`^${title}$`) }) });

// Каждый тест стартует с чистым localStorage (контекст Playwright новый на каждый тест)
test.beforeEach(async ({ page }) => {
  await page.goto('/');
});

test('Тест 1. Страница отображает три колонки', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Канбан-доска' })).toBeVisible();
  await expect(page.getByTestId('column-todo')).toBeVisible();
  await expect(page.getByTestId('column-in-progress')).toBeVisible();
  await expect(page.getByTestId('column-done')).toBeVisible();
});

test('Тест 2. Пустая доска: счётчики 0, пустые состояния видны', async ({ page }) => {
  for (const s of ['todo', 'in-progress', 'done']) {
    await expect(page.getByTestId(`empty-${s}`)).toBeVisible();
    await expect(page.getByTestId(`count-${s}`)).toHaveText('0');
  }
  await expect(page.getByTestId('card')).toHaveCount(0);
});

test('Тест 3. Создание карточки с заголовком, описанием и приоритетом', async ({ page }) => {
  await page.getByTestId('add-card-btn').click();
  await expect(page.getByTestId('card-dialog')).toBeVisible();
  await page.getByTestId('card-title-input').fill('Написать тесты');
  await page.getByTestId('card-description-input').fill('E2E');
  await page.getByTestId('card-priority-input').selectOption('high');
  await page.getByTestId('save-btn').click();

  await expect(page.getByTestId('card-dialog')).not.toBeVisible();

  const cards = page.getByTestId('cards-todo').getByTestId('card');
  await expect(cards).toHaveCount(1);
  await expect(cards.getByTestId('card-title')).toHaveText('Написать тесты');
  await expect(cards.getByTestId('card-description')).toHaveText('E2E');
  await expect(cards.getByTestId('card-priority')).toHaveText('Высокий');

  await expect(page.getByTestId('count-todo')).toHaveText('1');
  await expect(page.getByTestId('count-in-progress')).toHaveText('0');
  await expect(page.getByTestId('count-done')).toHaveText('0');
});

test('Тест 4. Валидация: пустой заголовок не создаёт карточку', async ({ page }) => {
  await page.getByTestId('add-card-btn').click();
  // Заголовок из одних пробелов: у поля стоит required, и совсем пустое значение
  // браузер блокирует ещё до JS-проверки. Пробел проходит required и доходит до приложения.
  await page.getByTestId('card-title-input').fill(' ');
  await page.getByTestId('card-description-input').fill('Только описание');
  await page.getByTestId('save-btn').click();

  await expect(page.getByTestId('card-error')).toBeVisible();
  await expect(page.getByTestId('card-error')).toContainText('Заголовок обязателен');
  await expect(page.getByTestId('card')).toHaveCount(0);
  await expect(page.getByTestId('card-dialog')).toBeVisible();
});

test('Тест 5. Отмена не создаёт карточку', async ({ page }) => {
  await page.getByTestId('add-card-btn').click();
  await page.getByTestId('card-title-input').fill('Черновик');
  await page.getByTestId('cancel-btn').click();

  await expect(page.getByTestId('card-dialog')).not.toBeVisible();
  await expect(page.getByTestId('card')).toHaveCount(0);

  await page.getByTestId('add-card-btn').click();
  await expect(page.getByTestId('card-title-input')).toHaveValue('');
});

test('Тест 6. Редактирование карточки', async ({ page }) => {
  await addCard(page, { title: 'Старый заголовок', priority: 'low' });

  await page.getByTestId('edit-card').click();
  await expect(page.getByTestId('card-dialog')).toBeVisible();
  await expect(page.getByTestId('card-title-input')).toHaveValue('Старый заголовок');

  await page.getByTestId('card-title-input').fill('Новый заголовок');
  await page.getByTestId('card-priority-input').selectOption('high');
  await page.getByTestId('save-btn').click();

  await expect(page.getByTestId('card-title')).toHaveText('Новый заголовок');
  await expect(page.getByTestId('card-priority')).toHaveText('Высокий');
  await expect(page.getByTestId('card')).toHaveCount(1);
});

test('Тест 7. Удаление карточки', async ({ page }) => {
  await addCard(page, { title: 'Первая' });
  await addCard(page, { title: 'Вторая' });

  await cardByTitle(page, 'Первая').getByTestId('delete-card').click();

  const todo = page.getByTestId('cards-todo');
  await expect(todo.getByTestId('card')).toHaveCount(1);
  await expect(todo.getByTestId('card-title')).toHaveText('Вторая');
  await expect(page.getByTestId('count-todo')).toHaveText('1');
});

test('Тест 8. Кнопка "Очистить всё"', async ({ page }) => {
  await addCard(page, { title: 'Раз' });
  await addCard(page, { title: 'Два' });
  await cardByTitle(page, 'Раз').getByTestId('move-next').click();
  await expect(page.getByTestId('cards-in-progress').getByTestId('card')).toHaveCount(1);

  await page.getByTestId('clear-all').click();

  await expect(page.getByTestId('card')).toHaveCount(0);
  for (const s of ['todo', 'in-progress', 'done']) {
    await expect(page.getByTestId(`count-${s}`)).toHaveText('0');
    await expect(page.getByTestId(`empty-${s}`)).toBeVisible();
  }
});

test('Тест 9. Кнопка "→" двигает карточку вперёд', async ({ page }) => {
  await addCard(page, { title: 'Задача' });

  await page.getByTestId('cards-todo').getByTestId('card').getByTestId('move-next').click();

  await expect(page.getByTestId('cards-todo').getByTestId('card')).toHaveCount(0);
  await expect(page.getByTestId('cards-in-progress').getByTestId('card')).toHaveCount(1);
  await expect(page.getByTestId('count-todo')).toHaveText('0');
  await expect(page.getByTestId('count-in-progress')).toHaveText('1');
  await expect(page.getByTestId('count-done')).toHaveText('0');
});

test('Тест 10. Кнопка "←" двигает карточку назад', async ({ page }) => {
  await addCard(page, { title: 'Задача' });
  await page.getByTestId('move-next').click();
  await page.getByTestId('move-next').click();
  await expect(page.getByTestId('cards-done').getByTestId('card')).toHaveCount(1);

  await page.getByTestId('cards-done').getByTestId('move-prev').click();

  await expect(page.getByTestId('cards-in-progress').getByTestId('card')).toHaveCount(1);
  await expect(page.getByTestId('count-in-progress')).toHaveText('1');
  await expect(page.getByTestId('count-done')).toHaveText('0');
});

test('Тест 11. На границах колонок кнопки перемещения скрыты', async ({ page }) => {
  await addCard(page, { title: 'Задача' });

  const todo = page.getByTestId('cards-todo').getByTestId('card');
  await expect(todo.getByTestId('move-prev')).toHaveCount(0);
  await expect(todo.getByTestId('move-next')).toHaveCount(1);

  await todo.getByTestId('move-next').click();
  const inProgress = page.getByTestId('cards-in-progress').getByTestId('card');
  await expect(inProgress.getByTestId('move-prev')).toHaveCount(1);
  await expect(inProgress.getByTestId('move-next')).toHaveCount(1);

  await inProgress.getByTestId('move-next').click();
  const done = page.getByTestId('cards-done').getByTestId('card');
  await expect(done.getByTestId('move-next')).toHaveCount(0);
  await expect(done.getByTestId('move-prev')).toHaveCount(1);
});

test('Тест 12. Поиск по заголовку и описанию', async ({ page }) => {
  await addCard(page, { title: 'Купить хлеб', description: 'Продукты' });
  await addCard(page, { title: 'Написать отчёт', description: 'Для работы' });
  await addCard(page, { title: 'Позвонить маме' });

  const titles = page.getByTestId('card-title');
  const search = page.getByTestId('search');

  await search.fill('хлеб');
  await expect(titles).toHaveCount(1);
  await expect(titles).toHaveText('Купить хлеб');

  await search.clear();
  await search.fill('работы');
  await expect(titles).toHaveCount(1);
  await expect(titles).toHaveText('Написать отчёт');

  await search.clear();
  await expect(titles).toHaveCount(3);
});

test('Тест 13. Фильтр по приоритету', async ({ page }) => {
  await addCard(page, { title: 'Важная', priority: 'high' });
  await addCard(page, { title: 'Обычная', priority: 'medium' });
  await addCard(page, { title: 'Потом', priority: 'low' });

  await page.getByTestId('filter-priority').selectOption('high');
  const todo = page.getByTestId('cards-todo').getByTestId('card');
  await expect(todo).toHaveCount(1);
  await expect(todo.getByTestId('card-priority')).toHaveText('Высокий');

  await page.getByTestId('filter-priority').selectOption('');
  await expect(todo).toHaveCount(3);
});
