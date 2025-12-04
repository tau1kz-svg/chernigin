# 🚀 Развертывание WhatsApp бота на VPS

## 📋 Требования к VPS

- **OS**: Ubuntu 20.04+ / Debian 11+ / CentOS 8+
- **RAM**: Минимум 1GB (рекомендуется 2GB)
- **CPU**: 1 ядро
- **Disk**: 10GB свободного места
- **Node.js**: v18+ или v20+

---

## 🔧 Шаг 1: Подключение к VPS

```bash
ssh root@your_vps_ip
# или
ssh your_user@your_vps_ip
```

---

## 📦 Шаг 2: Установка зависимостей на VPS

### Обновление системы
```bash
sudo apt update && sudo apt upgrade -y
```

### Установка Node.js (если не установлен)
```bash
# Установка Node.js 20.x
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt install -y nodejs

# Проверка версии
node --version
npm --version
```

### Установка необходимых библиотек для Puppeteer
```bash
sudo apt install -y \
    ca-certificates \
    fonts-liberation \
    libappindicator3-1 \
    libasound2 \
    libatk-bridge2.0-0 \
    libatk1.0-0 \
    libc6 \
    libcairo2 \
    libcups2 \
    libdbus-1-3 \
    libexpat1 \
    libfontconfig1 \
    libgbm1 \
    libgcc1 \
    libglib2.0-0 \
    libgtk-3-0 \
    libnspr4 \
    libnss3 \
    libpango-1.0-0 \
    libpangocairo-1.0-0 \
    libstdc++6 \
    libx11-6 \
    libx11-xcb1 \
    libxcb1 \
    libxcomposite1 \
    libxcursor1 \
    libxdamage1 \
    libxext6 \
    libxfixes3 \
    libxi6 \
    libxrandr2 \
    libxrender1 \
    libxss1 \
    libxtst6 \
    lsb-release \
    wget \
    xdg-utils
```

### Установка PM2 (менеджер процессов)
```bash
sudo npm install -g pm2
```

---

## 📤 Шаг 3: Загрузка проекта на VPS

### Вариант 1: Через Git (рекомендуется)

**На локальной машине:**
```bash
cd /Users/vitalichernigin/Разработка/WhatsAppCH

# Инициализируем Git (если ещё не сделано)
git init
git add .
git commit -m "Initial commit"

# Создайте репозиторий на GitHub/GitLab и залейте код
git remote add origin your_git_repo_url
git push -u origin main
```

**На VPS:**
```bash
cd ~
git clone your_git_repo_url
cd WhatsAppCH
npm install
```

### Вариант 2: Через SCP (прямая загрузка)

**На локальной машине:**
```bash
cd /Users/vitalichernigin/Разработка

# Архивируем проект (без node_modules)
tar -czf whatsapp-bot.tar.gz --exclude='node_modules' --exclude='.wwebjs_auth' --exclude='audio_messages' WhatsAppCH/

# Копируем на VPS
scp whatsapp-bot.tar.gz root@your_vps_ip:~
```

**На VPS:**
```bash
cd ~
tar -xzf whatsapp-bot.tar.gz
cd WhatsAppCH
npm install
```

### Вариант 3: Через SFTP (FileZilla, Cyberduck и т.д.)
1. Подключитесь к VPS через SFTP
2. Загрузите папку `WhatsAppCH` (без `node_modules`, `.wwebjs_auth`, `audio_messages`)
3. На VPS выполните: `cd WhatsAppCH && npm install`

---

## ⚙️ Шаг 4: Настройка окружения

```bash
cd ~/WhatsAppCH

# Создайте .env файл
nano .env
```

Добавьте в `.env`:
```
OPENAI_API_KEY=your_api_key_here
```

Сохраните: `Ctrl+O`, `Enter`, `Ctrl+X`

---

## 🚀 Шаг 5: Запуск бота

### Вариант 1: Через PM2 (рекомендуется для продакшена)

```bash
cd ~/WhatsAppCH

# Запуск через PM2
pm2 start ecosystem.config.js

# Просмотр логов
pm2 logs whatsapp-bot

# Статус
pm2 status

# Остановка
pm2 stop whatsapp-bot

# Перезапуск
pm2 restart whatsapp-bot

# Автозапуск при перезагрузке VPS
pm2 startup
pm2 save
```

### Вариант 2: Через screen (для временного запуска)

```bash
cd ~/WhatsAppCH

# Создаём screen сессию
screen -S whatsapp-bot

# Запускаем бота
node index.js

# Отключаемся от screen: Ctrl+A, затем D

# Вернуться к боту
screen -r whatsapp-bot

# Список screen сессий
screen -ls

# Остановить бота: вернитесь к screen и нажмите Ctrl+C
```

### Вариант 3: Через bash скрипты

```bash
cd ~/WhatsAppCH

# Делаем скрипты исполняемыми
chmod +x start.sh stop.sh

# Запуск
./start.sh

# Остановка
./stop.sh
```

---

## 📱 Шаг 6: Сканирование QR-кода

### При первом запуске:

**Если используете PM2:**
```bash
pm2 logs whatsapp-bot
```

**Если используете screen:**
```bash
screen -r whatsapp-bot
```

**Вы увидите QR-код в консоли:**
1. Откройте WhatsApp на телефоне
2. Перейдите в **Настройки** → **Связанные устройства**
3. Нажмите **Связать устройство**
4. Отсканируйте QR-код из консоли VPS

После сканирования бот сохранит сессию в `.wwebjs_auth/` и больше не будет требовать QR-код.

---

## 🔍 Проверка работы

```bash
# Просмотр логов PM2
pm2 logs whatsapp-bot

# Просмотр статуса
pm2 status

# Мониторинг ресурсов
pm2 monit

# Проверка процессов Node.js
ps aux | grep node
```

---

## 🛠️ Полезные команды PM2

```bash
# Перезапуск при изменениях кода
pm2 restart whatsapp-bot

# Удаление из PM2
pm2 delete whatsapp-bot

# Очистка логов
pm2 flush

# Обновление PM2
pm2 update
```

---

## 📊 Логи

PM2 автоматически создаёт логи в:
- `~/WhatsAppCH/logs/error.log` - ошибки
- `~/WhatsAppCH/logs/output.log` - обычный вывод

Просмотр:
```bash
tail -f ~/WhatsAppCH/logs/output.log
tail -f ~/WhatsAppCH/logs/error.log
```

---

## 🔒 Безопасность

### Настройка firewall
```bash
# Разрешаем SSH
sudo ufw allow 22/tcp

# Включаем firewall
sudo ufw enable

# Проверяем статус
sudo ufw status
```

### Создание отдельного пользователя (рекомендуется)
```bash
# Создаём пользователя
sudo adduser botuser

# Даём права sudo (опционально)
sudo usermod -aG sudo botuser

# Переключаемся на пользователя
su - botuser
```

---

## 🔄 Обновление бота

### Через Git:
```bash
cd ~/WhatsAppCH
git pull
npm install
pm2 restart whatsapp-bot
```

### Через SCP:
```bash
# На локальной машине
scp index.js root@your_vps_ip:~/WhatsAppCH/

# На VPS
pm2 restart whatsapp-bot
```

---

## ❗ Решение проблем

### Бот не запускается
```bash
# Проверьте логи
pm2 logs whatsapp-bot --lines 100

# Проверьте .env файл
cat .env

# Проверьте права доступа
ls -la ~/WhatsAppCH
```

### QR-код не появляется
```bash
# Удалите старую сессию
rm -rf ~/WhatsAppCH/.wwebjs_auth
pm2 restart whatsapp-bot
pm2 logs whatsapp-bot
```

### Высокое потребление памяти
```bash
# Установите лимит в ecosystem.config.js
# "max_memory_restart": "500M"
pm2 restart whatsapp-bot
```

### Puppeteer не работает
```bash
# Переустановите зависимости для Puppeteer
cd ~/WhatsAppCH
npm rebuild
```

---

## 📞 Поддержка

Если возникли проблемы:
1. Проверьте логи: `pm2 logs whatsapp-bot`
2. Проверьте статус: `pm2 status`
3. Проверьте процессы: `ps aux | grep node`
4. Перезапустите: `pm2 restart whatsapp-bot`

---

## ✅ Чек-лист развертывания

- [ ] VPS арендован и доступен
- [ ] Node.js установлен (v18+)
- [ ] Puppeteer зависимости установлены
- [ ] PM2 установлен
- [ ] Код загружен на VPS
- [ ] `npm install` выполнен
- [ ] Файл `.env` создан с API ключом
- [ ] Бот запущен через PM2
- [ ] QR-код отсканирован
- [ ] Бот отвечает на сообщения
- [ ] PM2 настроен на автозапуск
- [ ] Логи проверены

**Готово! Ваш бот работает 24/7 на VPS! 🎉**
