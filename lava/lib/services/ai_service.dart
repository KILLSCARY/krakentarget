import 'package:dio/dio.dart';

class AISuggestion {
  final String text;
  final String emoji;

  const AISuggestion({required this.text, required this.emoji});
}

class AIService {
  // Placeholder for Claude API integration
  // Replace with actual Anthropic API key
  static const _apiKey = String.fromEnvironment('ANTHROPIC_API_KEY');
  static const _model = 'claude-haiku-4-5-20251001';

  final Dio _dio = Dio(BaseOptions(
    baseUrl: 'https://api.anthropic.com/v1',
    headers: {
      'x-api-key': _apiKey,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    connectTimeout: const Duration(seconds: 15),
    receiveTimeout: const Duration(seconds: 30),
  ));

  Future<List<AISuggestion>> getChatSuggestions({
    required String myName,
    required String partnerName,
    required List<Map<String, String>> recentMessages,
  }) async {
    if (_apiKey.isEmpty) return _fallbackSuggestions(partnerName);

    try {
      final messages = recentMessages
          .map((m) => '${m['sender']}: ${m['text']}')
          .join('\n');

      final response = await _dio.post('/messages', data: {
        'model': _model,
        'max_tokens': 300,
        'messages': [
          {
            'role': 'user',
            'content':
                'Ты помощник для знакомств. Предложи 3 короткие фразы для продолжения разговора.\n\n'
                'Меня зовут $myName, мой собеседник — $partnerName.\n\n'
                'История переписки:\n$messages\n\n'
                'Ответь JSON массивом: [{"text": "фраза", "emoji": "emoji"}]. '
                'Фразы должны быть тёплыми, живыми, на русском. Только JSON, без пояснений.',
          }
        ],
      });

      final content = response.data['content'][0]['text'] as String;
      final jsonStr =
          content.substring(content.indexOf('['), content.lastIndexOf(']') + 1);
      final List<dynamic> parsed = jsonStr as dynamic;
      return parsed
          .map((s) => AISuggestion(
                text: s['text'] as String,
                emoji: s['emoji'] as String,
              ))
          .toList();
    } catch (_) {
      return _fallbackSuggestions(partnerName);
    }
  }

  Future<Map<String, dynamic>> proposeDateIdeas({
    required String myCity,
    required List<String> sharedInterests,
  }) async {
    return {
      'suggestions': [
        {
          'type': 'café',
          'name': 'Уютное кафе',
          'description': 'Идеально для первого знакомства',
          'icon': '☕',
        },
        {
          'type': 'park',
          'name': 'Прогулка в парке',
          'description': 'Расслабленная атмосфера',
          'icon': '🌿',
        },
        {
          'type': 'restaurant',
          'name': 'Ужин в ресторане',
          'description': 'Для особого вечера',
          'icon': '🍷',
        },
      ],
    };
  }

  List<AISuggestion> _fallbackSuggestions(String name) {
    return [
      AISuggestion(text: 'Как прошёл твой день, $name? 😊', emoji: '😊'),
      AISuggestion(text: 'Что тебя сейчас занимает больше всего?', emoji: '✨'),
      AISuggestion(text: 'Есть планы на выходные?', emoji: '🎉'),
    ];
  }
}
