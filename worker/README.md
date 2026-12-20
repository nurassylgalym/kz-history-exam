# Проверка ответов через Gemini без ключа у пользователя

Сайт отправляет ответ студента в Cloudflare Worker. Worker сам вызывает Gemini своим ключом.
Ключ лежит только в Cloudflare (как секрет) и в браузер не попадает.

## Установка (5 минут, через сайт Cloudflare)
1. Получить ключ на https://aistudio.google.com/apikey (бесплатный уровень).
2. Cloudflare → Workers & Pages → Create → Create Worker → имя `kz-history-grader` → Deploy.
3. Edit code → заменить содержимое на `worker/worker.js` из этого репозитория → Deploy.
4. Settings → Variables and Secrets → Add → тип **Secret**, имя `GEMINI_API_KEY`, значение — ключ из шага 1 → Deploy.
5. Скопировать адрес вида `https://kz-history-grader.<аккаунт>.workers.dev` и вписать в `js/config.js`:
   `window.KZ_PROXY = "https://kz-history-grader.<аккаунт>.workers.dev";`

## Защита от злоупотреблений
- принимает запросы только с `https://nurassylgalym.github.io` (`ALLOWED_ORIGINS`);
- текст запроса к Gemini собирается на сервере: произвольные запросы через этот адрес не пройдут;
- ответ до 12 000 символов, лимит `LIMIT_PER_HOUR` (20) на IP и `DAILY_LIMIT` (1500) на весь сайт;
- для общего лимита между серверами Cloudflare: Storage & Databases → KV → создать пространство → Worker → Bindings → KV, имя `RL`.
- проверить работу: открыть `<адрес worker>/health` нельзя напрямую (нужен Origin сайта), поэтому проверка есть на странице «Настройки».
