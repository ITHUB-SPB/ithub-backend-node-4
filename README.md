# КТ#4. Пользователи, безопасность и тесты

**Максимум: 20 баллов**

## Задание

Представляем, что в нашей системе пользователи выставляют товары (продукты) на продажу, по аналогии с Авито. 

Добавить к функционалу, разработанному в предыдущей КТ:
- слой данных: аккаунты и профили пользователей,
- аутентификация, разграничение доступа, 
- защита от основных уязвимостей.

## Требования и критерии

### Данные (до 3 баллов)

Обязательное требование к данной КТ: работа со слоем данных в ORM-стиле через библиотеку `Prisma 7`.

Описанные ниже поля необходимо занести в `schema.prisma`, после чего раскатывать изменения на БД через `prisma db push` либо `prisma migrate dev`.

#### Товары

Поле | Тип | Ограничения
--- | --- | ---
`id` | `number` | Генерируется автоматически
`name` | `string` | Обязательное, 2–100 символов
`price` | `number` | Обязательное, больше 0
`category` | `string` | Обязательное, одно из: *electronics*, *clothing*, *food*, *other*
`description` | `string` | Опциональное, максимум 500 символов
`imageUrl` | `string` | Опциональное, заполняется при загрузке
`archived` | `boolean` | Опциональное, по умолчанию *false*
`createdAt` | `string` | Генерируется автоматически

#### Аккаунты

Поле | Тип | Ограничения
--- | --- | ---
`id` | `number` | Генерируется автоматически
`email` | `string` | Уникальное, обязательное, не менее трёх символов
`password` | `string` | Обязательное
`role` | `string` | Необязательное, *user* либо *moderator*, по умолчанию *user*
`createdAt` | `string` | Генерируется автоматически

#### Профили

Поле | Тип | Ограничения
--- | --- | ---
`id` | `number` | Генерируется автоматически
`bio` | `string` | Обязательное, не менее трёх символов
`avatar` | `string` | Необязательное

#### Связи

Добавьте дополнительные директивы в `prisma.schema` для реализации описанных ниже связей.

Необходимо описать связь между аккаунтами и профилями:
- у пользователя может быть профиль,
- при удалении аккаунта удаляется и связанный профиль.

Необходимо описать связь между товарами и аккаунтами:
- товар может принадлежать только одному аккаунту,
- у аккаунта может быть 0...N товаров,
- при удалении аккаунту удаляются и все его товары.

### Маршруты

Работа с данными в контроллерах API также должна вестить только через `Prisma 7`. По всем маршрутам в ответе возвращается `JSON`, как для успешного выполнения, так и для ошибок (переиспользуйте миддлвары с прошлой КТ).

#### Маршруты продуктов (до 4 баллов)

Изменения относительно предыдущей КТ выделены жирным шрифтом.

Маршрут | Гость | Пользователь | Модератор | Баллы
--- | --- | --- | --- | --- 
`1. GET /api/products` | + | + | + | **1**
| Возвращает список товаров **(каждый товар обогащен почтой связанного аккаунта)** в поле `data` и мета-поля `total`, `page`, `limit`, `pages`. Поддерживает фильтрацию (query-параметр `category` фильтрует по категории, query-параметр `creator` фильтрует по создателю, query-параметры `minPrice` и `maxPrice` фильтруют по цене). Поддерживает пагинацию (через query-параметры `page` и `limit`). |
`2. GET /api/products/:id` | - | + | + | **1**
| Возвращает один товар, **обогащенный информацией о почте из связанного аккаунта**, а также **биографией и аватаром из связанного профиля** |
`3. POST /api/products` | - | + | + |  **1**
| Создает товар от имени пользователя, возвращает полную информацию о созданном товаре. Информация о пользователе поступает через хедер `Authorization`, остальные обязательные поля - в виде `multipart/form-data`. Требования к изображению: форматы *JPEG* и *PNG*, размер файла до 2 МБ. |
`4. PATCH /api/products/:id` | - | + (свои) | + (все) |  **1**
| Обновляет (частично) информацию о товаре от имени связанного пользователя, возвращает полную информацию о созданном товаре. Информация о пользователе поступает через хедер `Authorization`, `id` продукта - в параметре пути, обновляемые поля - в виде `multipart/form-data`. Могут быть обновлены поля названия, цены, категории, описания, изображение. |

#### Маршруты аутентификации (до 4 баллов)

Маршрут | Гость | Пользователь | Модератор | Баллы
--- | --- | --- | --- | --- 
`1. POST /api/auth/register`  | + | - | - | **1**
| Регистрация с хэшированием пароля через `scrypt` |
`2. POST /api/auth/login`  | + | - | - | **1**
| Логин, выдача `access-token` и `refresh-token` |
`3. POST /api/auth/refresh`  | - | + (свои) | + (свои) | **1**
| Обновление `access-token` через `refresh-token` в `httpOnly-cookie` |
`4. POST /api/auth/logout`  | - | + (свои) | + (свои) | **1**
| Очистка `cookie`  |

#### Маршруты пользователей (до 3 баллов)

Маршрут |  Гость | Пользователь | Модератор | Баллы
--- | --- | --- | --- | --- 
`1. GET /api/users` | - | - | + (все) | **1**
| Возвращает список аккаунтов и связанных профилей (все поля кроме паролей) в поле `data` и мета-поля `total`, `page`, `limit`, `pages`. Поддерживает пагинацию. |
`2. GET /api/users/me` | - | + (свои) | + (свои) | **1**
| Возвращает информацию о текущем пользователе, связанный профиль и связанные товары. |
`3. POST /api/users/:id/profile` | - | + (свои) | + (свои) | **1**
| Добавляет информацию о профиле к аккаунту (если профиль уже существует, перезаписываем данные). |

### Схемы (до 4 баллов)

**Схемы продуктов**

Схема | Связанный маршрут | Баллы
--- | --- | ---
`getManyProductsInputSchema` | `GET /api/products`  | **1**
| Валидация входных данных о фильтрации: query-параметры `category`, `minPrice`, `maxPrice`, `page`, `limit`, `creator` |
`createProductInputSchema` | `POST /api/products` |  **0**
| Валидация входных данных для создания товара: хедер `Authorization`, обязательные поля в виде `multipart/form-data`. |
`updateProductInputSchema` | `PATCH /api/products/:id` | **1**
| Валидация входных данных для частичного обновления товара: хедер `Authorization`, `id` в параметрах пути, обновляемые поля в виде `multipart/form-data`. |

**Схемы пользователей** 

Схема | Связанный маршрут | Баллы
--- | --- | ---
`createAccountInputSchema` | `POST /api/users` | **1**
| Валидация входных данных для создания аккаунта пользователя: создаваемые поля в `json`-теле запроса. |
`createProfileInputSchema` | `POST /api/users/:id/profile` | **1**
| Валидация входных данных для создания профиля пользователя: хедер `Authorization`, `id` в параметрах пути, создаваемые поля в `json`-теле запроса. |

### Безопасность (до 3 баллов)

- переменные окружения (секреты для `jwt`, `uri` для подключения к бд, флаг `debug`) расположены в `.env` файле, добавленном в `.gitignore`; для упрощения взаимодействия создан файл `.env.example` с названиями переменных и пояснениями по ним (**1 балл**);
- *либо* подключен `helmet` с настройками заголовков `X-Powered-By` и `X-Frame-Options`, *либо* настроен `rate-limit` с глобальными настройками и более строгими ограничениями на маршруты аутентификации (**1 балл**);
- *либо* ограничен размер тела запроса (10 Кб), *либо* настроена подробность сообщений при логгировании в зависимости от переменной окружения *DEBUG*, *либо* настроен `cors` (**1 балл**);

## Бонусы (до +/- 2 баллов)

- `Express.Request` и `переменные окружения` типизированы на уровне `global.d.ts` (**+**);
- корректно используется слой репозитория, присутствуют реализации `AccountsRepository` как для `sqlite3`, так и для работы в памяти (**+**);
- для запуска решения требуются дополнительные действия, исправление ваших ошибок и т.п. (**-**);
- решение не использует типизацию, содержит 10+ ошибок типизации, либо ощутимая часть типизирована через `any` или `unknown` (**-**);
 
для коммита

результаты тестов 
<!-- PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe -X POST "http://localhost:3000/api/auth/register" `
>>   -H "Content-Type: application/json" `
>>   -d '{\"email\":\"user@example.com\",\"password\":\"password123\"}'
{"success":false,"error":"\"[object Object]\" is not valid JSON"}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe -X POST "http://localhost:3000/api/auth/login" `
>>   -H "Content-Type: application/json" `
>>   -d '{\"email\":\"user@example.com\",\"password\":\"password123\"}' `
>>   -c cookies.txt
{"success":false,"error":"\"[object Object]\" is not valid JSON"}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe "http://localhost:3000/api/users/me" `
>>   -H "Authorization: Bearer <ACCESS_TOKEN>"
{"success":false,"error":"Invalid or expired token","details":{}}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> 
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe -X POST "http://localhost:3000/api/users/1/profile" `
>>   -H "Authorization: Bearer <ACCESS_TOKEN>" `
>>   -H "Content-Type: application/json" `
>>   -d '{\"bio\":\"hello world\",\"avatar\":\"https://example.com/avatar.png\"}'
{"success":false,"error":"Unterminated string in JSON at position 13 (line 1 column 14)"}curl: (3) unmatched close brace/bracket in URL position 49:
world","avatar":"https://example.com/avatar.png"}
                                                ^
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe -X POST "http://localhost:3000/api/products" `
>>   -H "Authorization: Bearer <ACCESS_TOKEN>" `
>>   -F "name=Phone" `
>>   -F "price=999" `
>>   -F "category=electronics"
{"success":false,"error":"Invalid or expired token","details":{}}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe "http://localhost:3000/api/products?category=electronics&creator=user@example.com&minPrice=500&maxPrice=1500&page=1&limit=10"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>Error</title>
</head>
<body>
<pre>TypeError: Invalid status code: null. Status code must be an integer.<br> &nbsp; &nbsp;at ServerResponse.status (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\express\lib\response.js:68:11)<br> &nbsp; &nbsp;at default (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\src\middleware\error-handling.ts:21:14)<br> &nbsp; &nbsp;at Layer.handleError (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\lib\layer.js:118:33)<br> &nbsp; &nbsp;at trimPrefix (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\index.js:354:13)<br> &nbsp; &nbsp;at C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\index.js:311:9<br> &nbsp; &nbsp;at processParams (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\index.js:619:12)<br> &nbsp; &nbsp;at next (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\index.js:305:5)<br> &nbsp; &nbsp;at Layer.handleError (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\lib\layer.js:112:12)<br> &nbsp; &nbsp;at trimPrefix (C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\index.js:354:13)<br> &nbsp; &nbsp;at C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4\node_modules\router\index.js:311:9</pre>
</body>
</html>
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe "http://localhost:3000/api/products/1" `
>>   -H "Authorization: Bearer <ACCESS_TOKEN>"
{"success":false,"error":"Invalid or expired token","details":{}}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe -X PATCH "http://localhost:3000/api/products/1" `
>>   -H "Authorization: Bearer <ACCESS_TOKEN>" `
>>   -F "price=899"
{"success":false,"error":"Invalid or expired token","details":{}}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe -X POST "http://localhost:3000/api/auth/register" `
>>   -H "Content-Type: application/json" `
>>   -d '{\"email\":\"mod@example.com\",\"password\":\"password123\",\"role\":\"moderator\"}'
{"success":false,"error":"\"[object Object]\" is not valid JSON"}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4> curl.exe -X POST "http://localhost:3000/api/auth/refresh" -b cookies.txt
{"success":false,"error":"Refresh token missing","details":{}}
PS C:\Users\r.protsak\Documents\fornode\node_kt4\ithub-backend-node-4>  -->