#!/bin/bash

echo "🚀 Запуск WhatsApp бота..."

# Проверяем наличие .env файла
if [ ! -f .env ]; then
    echo "⚠️  Файл .env не найден! Создайте его из .env.example"
    exit 1
fi

# Проверяем, запущен ли уже процесс
if pgrep -f "node index.js" > /dev/null; then
    echo "⚠️  Бот уже запущен!"
    exit 1
fi

# Запускаем бота
node index.js
