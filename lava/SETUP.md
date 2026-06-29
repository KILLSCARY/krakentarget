# LAVA — Инструкция по запуску

## 1. Предварительные требования

- Flutter SDK 3.10+
- Dart 3.0+
- Аккаунт Firebase (console.firebase.google.com)
- Node.js (для Firebase CLI)
- Аккаунт RevenueCat (для покупок)

## 2. Настройка Firebase

### 2.1. Создайте Firebase проект

1. Перейдите на [console.firebase.google.com](https://console.firebase.google.com)
2. Создайте новый проект «LAVA»
3. Включите:
   - Authentication (Email/Password)
   - Firestore Database
   - Storage
   - Cloud Messaging

### 2.2. Установите FlutterFire CLI

```bash
dart pub global activate flutterfire_cli
```

### 2.3. Настройте проект

```bash
cd lava
flutterfire configure
```

Это сгенерирует `lib/firebase_options.dart` с реальными ключами.

### 2.4. Загрузите конфиги

**Android:** Скачайте `google-services.json` и поместите в `android/app/`

**iOS:** Скачайте `GoogleService-Info.plist` и поместите в `ios/Runner/`

## 3. Установка зависимостей

```bash
flutter pub get
```

## 4. Развёртывание правил Firebase

```bash
firebase deploy --only firestore:rules,firestore:indexes,storage
```

## 5. Настройка RevenueCat

1. Создайте аккаунт на [revenuecat.com](https://www.revenuecat.com)
2. Получите API ключи для iOS и Android
3. Передайте как env переменные:

```bash
flutter run --dart-define=REVENUECAT_IOS_KEY=appl_xxx --dart-define=REVENUECAT_ANDROID_KEY=goog_xxx
```

## 6. Запуск

```bash
# Отладка
flutter run

# Релиз Android
flutter build apk --release

# Релиз iOS
flutter build ipa --release
```

## 7. Структура проекта

```
lib/
├── main.dart                    # Точка входа, AuthGate
├── firebase_options.dart        # Конфиг Firebase (генерируется)
├── theme/
│   └── app_theme.dart           # Цвета, типографика, компоненты
├── models/
│   ├── user_model.dart          # Модель пользователя
│   ├── match_model.dart         # Модели лайков и мэтчей
│   └── message_model.dart       # Модель сообщения
├── services/
│   ├── auth_service.dart        # Firebase Auth + красивые ошибки
│   ├── firestore_service.dart   # Вся логика Firestore
│   ├── storage_service.dart     # Загрузка фото
│   ├── ai_service.dart          # AI-помощник (Claude API)
│   └── revenuecat_service.dart  # Покупки / Premium
├── components/
│   ├── gradient_button.dart     # GradientButton, OutlineButton
│   ├── lava_text_field.dart     # Кастомные поля ввода
│   └── swipe_card.dart          # Карточка свайпа
├── navigation/
│   └── app_router.dart          # Маршрутизация
└── screens/
    ├── auth/
    │   ├── welcome_screen.dart  # Стартовый экран
    │   ├── login_screen.dart    # Вход
    │   ├── register_screen.dart # Регистрация + принятие соглашений
    │   └── terms_screen.dart    # Тексты соглашений
    ├── onboarding/
    │   └── profile_setup_screen.dart  # 4-шаговый онбординг
    ├── main/
    │   ├── home_screen.dart     # Нижняя навигация (5 вкладок)
    │   ├── discover_screen.dart # Свайп карточек + Mэтч-оверлей
    │   ├── likes_screen.dart    # Кто лайкнул / кого лайкнул
    │   ├── chats_screen.dart    # Список чатов
    │   ├── premium_screen.dart  # Premium / Boost / SuperLike
    │   └── profile_screen.dart  # Мой профиль
    ├── chat/
    │   └── chat_detail_screen.dart  # Чат + AI + Свидание
    └── profile/
        ├── view_profile_screen.dart  # Полная анкета
        └── edit_profile_screen.dart  # Редактирование
```

## 8. Настройка AI-помощника

Для активации AI-подсказок в чате:

```bash
flutter run --dart-define=ANTHROPIC_API_KEY=sk-ant-xxx
```

Или перенесите в env файл и используйте `--dart-define-from-file=.env`.

## 9. Следующие шаги (в разработке)

- [ ] Google Places API — выбор мест для свидания
- [ ] Cloud Functions — безопасная логика мэтчей
- [ ] Push уведомления (FCM)
- [ ] E2E шифрование переписки
- [ ] Верификация фото (Face detection)
- [ ] Модерация контента (Google Cloud Vision)
