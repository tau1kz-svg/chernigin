require('dotenv').config();
const { Client, LocalAuth, MessageMedia } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');
const axios = require('axios');
const fs = require('fs');
const path = require('path');
const FormData = require('form-data');

// Используем LocalAuth для сохранения сессии
const client = new Client({
    authStrategy: new LocalAuth({ clientId: "bot" }),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-gpu',
            '--disable-extensions',
            '--no-first-run',
            '--no-default-browser-check',
            '--disable-web-security',
            '--disable-features=site-per-process',
            '--disable-blink-features=AutomationControlled',
            '--disable-background-timer-throttling',
            '--disable-backgrounding-occluded-windows',
            '--disable-renderer-backgrounding'
        ],
        timeout: 60000,
        handleSIGINT: false
    },
    restartOnAuthFailure: true,
    qrMaxRetries: 3
});

// Создаём папку для аудио, если её нет
const audioDir = path.join(__dirname, 'audio_messages');
if (!fs.existsSync(audioDir)) {
    fs.mkdirSync(audioDir);
}

// Функция для транскрибации через OpenAI Whisper API
async function transcribeWithWhisper(audioPath) {
    try {
        const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
        
        if (!OPENAI_API_KEY) {
            console.log('⚠️ OPENAI_API_KEY не найден в переменных окружения');
            return { text: '', language: '', translation: 'Требуется настройка API ключа' };
        }

        const formData = new FormData();
        formData.append('file', fs.createReadStream(audioPath));
        formData.append('model', 'whisper-1');
        formData.append('response_format', 'verbose_json'); // Получаем детальную информацию включая язык

        const response = await axios.post(
            'https://api.openai.com/v1/audio/transcriptions',
            formData,
            {
                headers: {
                    'Authorization': `Bearer ${OPENAI_API_KEY}`,
                    ...formData.getHeaders()
                }
            }
        );

        const originalText = response.data.text;
        let detectedLanguage = (response.data.language || 'unknown').toLowerCase().trim();
        
        console.log(`🔍 Определён язык: ${detectedLanguage}`);
        
        // Whisper может возвращать язык в разных форматах:
        // - коды: ru, kk, en
        // - английские названия: russian, kazakh, english
        // - русские названия: русский, казахский, английский
        // - с пробелами или регистрами: " Russian ", "KAZAKH"
        
        const languageMapping = {
            // Английские названия
            'russian': 'ru',
            'english': 'en',
            'kazakh': 'kk',
            'ukrainian': 'uk',
            'german': 'de',
            'french': 'fr',
            'spanish': 'es',
            'chinese': 'zh',
            'arabic': 'ar',
            'turkish': 'tr',
            'italian': 'it',
            'portuguese': 'pt',
            'japanese': 'ja',
            'korean': 'ko',
            'polish': 'pl',
            'dutch': 'nl',
            'hindi': 'hi',
            'swedish': 'sv',
            'finnish': 'fi',
            'norwegian': 'no',
            'danish': 'da',
            'czech': 'cs',
            'slovak': 'sk',
            'bulgarian': 'bg',
            'romanian': 'ro',
            'hungarian': 'hu',
            'greek': 'el',
            'hebrew': 'he',
            'thai': 'th',
            'vietnamese': 'vi',
            'indonesian': 'id',
            'malay': 'ms',
            'persian': 'fa',
            
            // Русские названия
            'русский': 'ru',
            'английский': 'en',
            'казахский': 'kk',
            'украинский': 'uk',
            'немецкий': 'de',
            'французский': 'fr',
            'испанский': 'es',
            'китайский': 'zh',
            'арабский': 'ar',
            'турецкий': 'tr',
            'итальянский': 'it',
            'португальский': 'pt',
            'японский': 'ja',
            'корейский': 'ko',
            'польский': 'pl',
            'голландский': 'nl',
            'хинди': 'hi',
            'шведский': 'sv',
            'финский': 'fi',
            'норвежский': 'no',
            'датский': 'da',
            'чешский': 'cs',
            'словацкий': 'sk',
            'болгарский': 'bg',
            'румынский': 'ro',
            'венгерский': 'hu',
            'греческий': 'el',
            'иврит': 'he',
            'тайский': 'th',
            'вьетнамский': 'vi',
            'индонезийский': 'id',
            'малайский': 'ms',
            'персидский': 'fa'
        };
        
        // Преобразуем полное название в код, если нужно
        const normalizedLang = languageMapping[detectedLanguage] || detectedLanguage;
        
        // Определяем название языка для отображения
        const languageNames = {
            'ru': 'Русский 🇷🇺',
            'en': 'Английский 🇬🇧',
            'kk': 'Казахский 🇰🇿',
            'uk': 'Украинский 🇺🇦',
            'de': 'Немецкий 🇩🇪',
            'fr': 'Французский 🇫🇷',
            'es': 'Испанский 🇪🇸',
            'zh': 'Китайский 🇨🇳',
            'ar': 'Арабский 🇸🇦',
            'tr': 'Турецкий 🇹🇷',
            'it': 'Итальянский 🇮🇹',
            'pt': 'Португальский 🇵🇹',
            'ja': 'Японский 🇯🇵',
            'ko': 'Корейский 🇰🇷'
        };
        
        const languageName = languageNames[normalizedLang] || `${normalizedLang.toUpperCase()} 🌐`;
        
        // Если язык не русский и не неизвестный, делаем перевод
        let translation = '';
        if (normalizedLang !== 'ru' && normalizedLang !== 'unknown') {
            translation = await translateToRussian(originalText);
        }

        return {
            text: originalText,
            language: languageName,
            languageCode: normalizedLang,
            translation: translation
        };
    } catch (err) {
        console.error('❌ Ошибка Whisper API:', err.response?.data || err.message);
        return { text: '', language: '', translation: 'Ошибка распознавания речи' };
    }
}

// Функция для перевода на русский язык через OpenAI
async function translateToRussian(text) {
    try {
        const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
        
        const response = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: 'gpt-3.5-turbo',
                messages: [
                    {
                        role: 'system',
                        content: 'Ты профессиональный переводчик. Переведи текст на русский язык. Отвечай только переводом, без дополнительных комментариев.'
                    },
                    {
                        role: 'user',
                        content: text
                    }
                ],
                temperature: 0.3
            },
            {
                headers: {
                    'Authorization': `Bearer ${OPENAI_API_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        return response.data.choices[0].message.content.trim();
    } catch (err) {
        console.error('❌ Ошибка перевода:', err.response?.data || err.message);
        return 'Ошибка перевода';
    }
}

// Функция для перевода на казахский язык через OpenAI
async function translateToKazakh(text) {
    try {
        const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
        
        const response = await axios.post(
            'https://api.openai.com/v1/chat/completions',
            {
                model: 'gpt-3.5-turbo',
                messages: [
                    {
                        role: 'system',
                        content: 'Ты профессиональный переводчик. Переведи текст на казахский язык. Отвечай только переводом, без дополнительных комментариев.'
                    },
                    {
                        role: 'user',
                        content: text
                    }
                ],
                temperature: 0.3
            },
            {
                headers: {
                    'Authorization': `Bearer ${OPENAI_API_KEY}`,
                    'Content-Type': 'application/json'
                }
            }
        );

        return response.data.choices[0].message.content.trim();
    } catch (err) {
        console.error('❌ Ошибка перевода на казахский:', err.response?.data || err.message);
        return 'Ошибка перевода';
    }
}

client.on('qr', qr => {
    console.log('📱 Сканируй этот QR-код в WhatsApp:');
    qrcode.generate(qr, { small: true });
});

client.on('ready', () => {
    console.log('✅ Бот готов к работе!');
});

client.on('disconnected', (reason) => {
    console.log('❌ Бот отключился:', reason);
});

client.on('auth_failure', msg => {
    console.error('❌ Ошибка аутентификации:', msg);
});

client.on('error', err => {
    console.error('❌ Ошибка:', err.message);
});

client.on('loading_screen', (percent, message) => {
    console.log(`⏳ Загрузка: ${percent}% - ${message}`);
});

client.on('message', async message => {
    try {
        // Проверяем наличие медиа-файла
        if (message.hasMedia) {
            const media = await message.downloadMedia();
            
            // Проверяем тип медиа
            if (media.mimetype.startsWith('audio/')) {
                console.log(`🎵 Получено аудио от ${message.from}`);
                
                // Обрабатываем аудио
                const audioBuffer = Buffer.from(media.data, 'base64');
                
                // Генерируем имя файла ОДИН РАЗ
                const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
                const fileName = `audio_${timestamp}_${message.id._serialized.substring(0, 10)}.ogg`;
                const audioPath = path.join(audioDir, fileName);
                
                // Сохраняем аудио
                fs.writeFileSync(audioPath, audioBuffer);
                console.log(`💾 Аудио сохранено: ${fileName}`);
                
                const fileSizeKB = (audioBuffer.length / 1024).toFixed(2);
                
                // Если включён Whisper API, распознаём речь
                if (process.env.OPENAI_API_KEY) {
                    const result = await transcribeWithWhisper(audioPath);
                    
                    // Формируем красивое сообщение
                    let responseMessage = '';
                    
                    // Проверяем на ошибки
                    if (result.translation && (result.translation.includes('Ошибка') || result.translation.includes('Требуется'))) {
                        responseMessage = `❌ ${result.translation}`;
                    } 
                    // Если язык русский - текст + перевод на казахский
                    else if (result.languageCode === 'ru') {
                        const kazakhTranslation = await translateToKazakh(result.text);
                        responseMessage = `${result.language}\n\n` +
                                        `_"${result.text}"_\n\n` +
                                        `🇰🇿 *Перевод на казахский:*\n"${kazakhTranslation}"`;
                    } 
                    // Если язык определён и есть перевод
                    else if (result.translation) {
                        responseMessage = `*${result.language}*\n\n` +
                                        `📝 *Оригинал:*\n_"${result.text}"_\n\n` +
                                        `🇷🇺 *Перевод:*\n"${result.translation}"`;
                    } 
                    // Если язык не определён
                    else {
                        responseMessage = `⚠️ Не удалось определить язык\n\n_"${result.text}"_`;
                    }
                    
                    message.reply(responseMessage);
                    
                    // Удаляем аудиофайл после обработки
                    try {
                        if (fs.existsSync(audioPath)) {
                            fs.unlinkSync(audioPath);
                            console.log(`🗑️ Аудиофайл удалён: ${fileName}`);
                        }
                    } catch (err) {
                        console.error('⚠️ Не удалось удалить аудиофайл:', err.message);
                    }
                } else {
                    message.reply(`📝 Голосовое сообщение сохранено\n\n_💡 Добавьте OPENAI_API_KEY для распознавания речи_`);
                }
                return;
            } else if (media.mimetype.startsWith('image/')) {
                console.log(`🖼️ Получено изображение от ${message.from}`);
                message.reply('📸 Спасибо за изображение!');
                return;
            } else if (media.mimetype.startsWith('video/')) {
                console.log(`🎬 Получено видео от ${message.from}`);
                message.reply('🎬 Я получил видео!');
                return;
            }
        }
        
        // Обработка текстовых сообщений
        console.log(`💬 Новое сообщение от ${message.from}: ${message.body}`);
        const text = message.body.toLowerCase().trim();

        switch (text) {
            case 'привет':
                message.reply('👋 Привет! Я твой бот 😎');
                break;
            case 'как дела?':
                message.reply('💪 Отлично, спасибо! А у тебя?');
                break;
            case 'помощь':
                message.reply(`📋 *Доступные команды:*\n\n• привет\n• как дела?\n• помощь\n\n🎤 *Также поддерживаю:*\n• Голосовые сообщения\n• Изображения\n• Видео`);
                break;
            default:
                message.reply('❓ Я пока не знаю эту команду. Напиши "помощь" для справки.');
        }
    } catch (err) {
        console.error('❌ Ошибка при обработке сообщения:', err.message);
        message.reply('❌ Ошибка обработки');
    }
});

// Добавьте обработчик для корректного завершения
process.on('SIGINT', async () => {
    console.log('\n🛑 Остановка бота...');
    await client.destroy();
    process.exit(0);
});

console.log('🔄 Инициализация бота...');
client.initialize();
