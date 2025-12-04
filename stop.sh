#!/bin/bash

echo "🛑 Остановка WhatsApp бота..."

# Находим и останавливаем процесс
PID=$(pgrep -f "node index.js")

if [ -z "$PID" ]; then
    echo "⚠️  Бот не запущен"
    exit 1
fi

kill -SIGINT $PID
echo "✅ Бот остановлен (PID: $PID)"
