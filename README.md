# Mines · GitHub Pages

В корне репозитория должны лежать `index.html`, `config.js`, `app.js`, `styles.css`, `.nojekyll` и папка `art/`. Сборка не требуется.

1. В `config.js` замените `https://api.example.invalid` на публичный HTTPS-домен своего VPS, например `https://api.mydomain.ru`. Впишите только адрес домена. Приложение само добавляет путь `/api/…`.
2. В GitHub создайте репозиторий, например `mines`, распакуйте в его корень содержимое этого архива и сохраните изменения в ветке `main`.
3. Откройте **Settings → Pages → Build and deployment**, выберите **Deploy from a branch**, затем **main**, **/(root)** и **Save**.
4. После публикации скопируйте адрес из **Settings → Pages** целиком в поле `PAGES_URL` в `config.txt` на сервере. Пример для проектного сайта — `https://username.github.io/mines/`. Перезапустите бот.
5. Если используете Main Mini App с кнопкой в профиле бота, укажите в @BotFather тот же адрес Pages.

Прямое открытие страницы в браузере предлагает перейти в Telegram после подключения API. В чате нажмите `/start`, выберите язык и зарегистрируйтесь по своей кнопке. После подтверждения откройте поле кнопкой «Открыть Mines». Доступ, случайные клетки, язык и регистрация обрабатываются сервером.

Этот репозиторий содержит только публичные файлы сайта. Серверный архив, `config.txt`, токен бота, адрес постбека с ключом и SQLite храните на VPS.

[Публикация из ветки в GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
