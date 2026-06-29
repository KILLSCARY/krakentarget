import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:intl/intl.dart';
import '../../models/match_model.dart';
import '../../models/message_model.dart';
import '../../models/user_model.dart';
import '../../services/firestore_service.dart';
import '../../services/auth_service.dart';
import '../../services/ai_service.dart';
import '../../theme/app_theme.dart';

class ChatDetailScreen extends StatefulWidget {
  final MatchModel match;
  final UserModel otherUser;

  const ChatDetailScreen({
    super.key,
    required this.match,
    required this.otherUser,
  });

  @override
  State<ChatDetailScreen> createState() => _ChatDetailScreenState();
}

class _ChatDetailScreenState extends State<ChatDetailScreen> {
  final _messageCtrl = TextEditingController();
  final _scrollController = ScrollController();
  final _firestore = FirestoreService();
  final _auth = AuthService();
  final _ai = AIService();

  String get _myId => _auth.currentUser?.uid ?? '';
  List<AISuggestion> _suggestions = [];
  bool _showSuggestions = false;
  bool _loadingSuggestions = false;

  @override
  void initState() {
    super.initState();
    _firestore.markMessagesRead(widget.match.id, _myId);
  }

  @override
  void dispose() {
    _messageCtrl.dispose();
    _scrollController.dispose();
    super.dispose();
  }

  Future<void> _sendMessage([String? text]) async {
    final msg = (text ?? _messageCtrl.text).trim();
    if (msg.isEmpty) return;

    _messageCtrl.clear();
    setState(() => _showSuggestions = false);

    await _firestore.sendMessage(
      MessageModel(
        id: '',
        matchId: widget.match.id,
        senderId: _myId,
        text: msg,
        sentAt: DateTime.now(),
      ),
    );

    _scrollToBottom();
  }

  void _scrollToBottom() {
    WidgetsBinding.instance.addPostFrameCallback((_) {
      if (_scrollController.hasClients) {
        _scrollController.animateTo(
          _scrollController.position.maxScrollExtent,
          duration: const Duration(milliseconds: 300),
          curve: Curves.easeOut,
        );
      }
    });
  }

  Future<void> _loadAISuggestions(List<MessageModel> messages) async {
    setState(() => _loadingSuggestions = true);

    final recent = messages
        .takeLast(6)
        .map((m) => {
              'sender': m.senderId == _myId ? 'Я' : widget.otherUser.name,
              'text': m.text,
            })
        .toList();

    final me = await _firestore.getUser(_myId);

    final suggestions = await _ai.getChatSuggestions(
      myName: me?.name ?? 'Я',
      partnerName: widget.otherUser.name,
      recentMessages: recent,
    );

    if (mounted) {
      setState(() {
        _suggestions = suggestions;
        _showSuggestions = true;
        _loadingSuggestions = false;
      });
    }
  }

  Future<void> _proposeDateCall() async {
    showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.surfaceElevated,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(24)),
      ),
      builder: (_) => _DateProposalSheet(
        otherUser: widget.otherUser,
        onSend: (proposal) {
          Navigator.pop(context);
          _sendMessage(proposal);
        },
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: _buildAppBar(),
      body: Column(
        children: [
          // Messages
          Expanded(
            child: StreamBuilder<List<MessageModel>>(
              stream: _firestore.watchMessages(widget.match.id),
              builder: (context, snapshot) {
                final messages = snapshot.data ?? [];

                WidgetsBinding.instance.addPostFrameCallback((_) {
                  _scrollToBottom();
                });

                if (messages.isEmpty) {
                  return Center(
                    child: Column(
                      mainAxisAlignment: MainAxisAlignment.center,
                      children: [
                        Text('🎉', style: const TextStyle(fontSize: 48)),
                        const SizedBox(height: 12),
                        const Text(
                          'Вы совпали!',
                          style: TextStyle(
                            fontSize: 20,
                            fontWeight: FontWeight.w700,
                            color: AppColors.textPrimary,
                          ),
                        ),
                        const SizedBox(height: 6),
                        Text(
                          'Напишите первым(ой) ${widget.otherUser.name}',
                          style: const TextStyle(
                            color: AppColors.textSecondary,
                          ),
                        ),
                      ],
                    ),
                  );
                }

                return ListView.builder(
                  controller: _scrollController,
                  padding: const EdgeInsets.symmetric(
                      horizontal: 16, vertical: 12),
                  itemCount: messages.length,
                  itemBuilder: (context, i) {
                    final msg = messages[i];
                    final isMe = msg.senderId == _myId;
                    final showTime = i == 0 ||
                        messages[i].sentAt
                            .difference(messages[i - 1].sentAt)
                            .inMinutes
                            .abs() >
                            10;

                    return Column(
                      children: [
                        if (showTime)
                          Padding(
                            padding: const EdgeInsets.symmetric(vertical: 8),
                            child: Text(
                              _formatTime(msg.sentAt),
                              style: const TextStyle(
                                color: AppColors.textHint,
                                fontSize: 12,
                              ),
                            ),
                          ),
                        _MessageBubble(message: msg, isMe: isMe),
                      ],
                    );
                  },
                );
              },
            ),
          ),

          // AI Suggestions
          if (_showSuggestions && _suggestions.isNotEmpty)
            Container(
              height: 48,
              margin: const EdgeInsets.only(bottom: 4),
              child: ListView.separated(
                scrollDirection: Axis.horizontal,
                padding: const EdgeInsets.symmetric(horizontal: 12),
                itemCount: _suggestions.length,
                separatorBuilder: (_, __) => const SizedBox(width: 8),
                itemBuilder: (context, i) {
                  final s = _suggestions[i];
                  return GestureDetector(
                    onTap: () {
                      _messageCtrl.text = s.text;
                      setState(() => _showSuggestions = false);
                    },
                    child: Container(
                      padding: const EdgeInsets.symmetric(
                          horizontal: 14, vertical: 8),
                      decoration: BoxDecoration(
                        color: AppColors.primary.withOpacity(0.12),
                        borderRadius: BorderRadius.circular(20),
                        border: Border.all(
                          color: AppColors.primary.withOpacity(0.3),
                        ),
                      ),
                      child: Text(
                        '${s.emoji} ${s.text}',
                        style: const TextStyle(
                          color: AppColors.primary,
                          fontSize: 13,
                        ),
                        maxLines: 1,
                        overflow: TextOverflow.ellipsis,
                      ),
                    ),
                  );
                },
              ),
            ),

          // Input
          Container(
            padding: EdgeInsets.only(
              left: 12,
              right: 12,
              top: 8,
              bottom: MediaQuery.of(context).viewInsets.bottom + 12,
            ),
            decoration: const BoxDecoration(
              color: AppColors.surface,
              border: Border(
                top: BorderSide(color: AppColors.divider, width: 1),
              ),
            ),
            child: Row(
              children: [
                // Date proposal
                IconButton(
                  icon: const Icon(Icons.calendar_month_rounded),
                  color: AppColors.textHint,
                  onPressed: _proposeDateCall,
                  tooltip: 'Договориться о свидании',
                ),

                // AI button
                if (_loadingSuggestions)
                  const SizedBox(
                    width: 20,
                    height: 20,
                    child: CircularProgressIndicator(
                      color: AppColors.primary,
                      strokeWidth: 2,
                    ),
                  )
                else
                  IconButton(
                    icon: const Icon(Icons.auto_awesome_rounded),
                    color: _showSuggestions
                        ? AppColors.primary
                        : AppColors.textHint,
                    onPressed: () async {
                      if (_showSuggestions) {
                        setState(() => _showSuggestions = false);
                        return;
                      }
                      final messages =
                          await _firestore.watchMessages(widget.match.id).first;
                      await _loadAISuggestions(messages);
                    },
                    tooltip: 'AI-помощник',
                  ),

                Expanded(
                  child: TextField(
                    controller: _messageCtrl,
                    style: const TextStyle(color: AppColors.textPrimary),
                    maxLines: 4,
                    minLines: 1,
                    textCapitalization: TextCapitalization.sentences,
                    decoration: InputDecoration(
                      hintText: 'Сообщение...',
                      hintStyle: const TextStyle(color: AppColors.textHint),
                      filled: true,
                      fillColor: AppColors.surfaceElevated,
                      border: OutlineInputBorder(
                        borderRadius: BorderRadius.circular(24),
                        borderSide: BorderSide.none,
                      ),
                      contentPadding: const EdgeInsets.symmetric(
                          horizontal: 16, vertical: 10),
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                ),

                const SizedBox(width: 8),

                // Send
                AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  width: 44,
                  height: 44,
                  decoration: BoxDecoration(
                    gradient: _messageCtrl.text.trim().isNotEmpty
                        ? AppColors.primaryGradient
                        : null,
                    color: _messageCtrl.text.trim().isEmpty
                        ? AppColors.surfaceElevated
                        : null,
                    shape: BoxShape.circle,
                  ),
                  child: IconButton(
                    icon: const Icon(Icons.send_rounded),
                    color: _messageCtrl.text.trim().isNotEmpty
                        ? Colors.white
                        : AppColors.textHint,
                    iconSize: 20,
                    onPressed: _messageCtrl.text.trim().isNotEmpty
                        ? _sendMessage
                        : null,
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  PreferredSizeWidget _buildAppBar() {
    return AppBar(
      leading: const BackButton(),
      title: Row(
        children: [
          CircleAvatar(
            radius: 18,
            backgroundColor: AppColors.surfaceElevated,
            backgroundImage: widget.otherUser.mainPhotoUrl.isNotEmpty
                ? CachedNetworkImageProvider(widget.otherUser.mainPhotoUrl)
                : null,
          ),
          const SizedBox(width: 10),
          Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(
                widget.otherUser.name,
                style: const TextStyle(
                  fontSize: 16,
                  fontWeight: FontWeight.w700,
                ),
              ),
              Text(
                widget.otherUser.isOnline ? 'Онлайн' : 'Был(а) недавно',
                style: TextStyle(
                  fontSize: 12,
                  color: widget.otherUser.isOnline
                      ? AppColors.success
                      : AppColors.textHint,
                ),
              ),
            ],
          ),
        ],
      ),
      actions: [
        IconButton(
          icon: const Icon(Icons.more_vert_rounded),
          onPressed: () => _showOptions(),
        ),
      ],
    );
  }

  void _showOptions() {
    showModalBottomSheet(
      context: context,
      backgroundColor: AppColors.surfaceElevated,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => Column(
        mainAxisSize: MainAxisSize.min,
        children: [
          Container(
            width: 40,
            height: 4,
            margin: const EdgeInsets.only(top: 12, bottom: 8),
            decoration: BoxDecoration(
              color: AppColors.textHint,
              borderRadius: BorderRadius.circular(2),
            ),
          ),
          ListTile(
            leading: const Icon(Icons.person_outline_rounded,
                color: AppColors.textPrimary),
            title: Text(
              'Профиль ${widget.otherUser.name}',
              style: const TextStyle(color: AppColors.textPrimary),
            ),
            onTap: () {
              Navigator.pop(context);
              Navigator.pushNamed(context, '/profile/view',
                  arguments: widget.otherUser);
            },
          ),
          ListTile(
            leading: const Icon(Icons.flag_outlined, color: AppColors.warning),
            title: const Text('Пожаловаться',
                style: TextStyle(color: AppColors.warning)),
            onTap: () {
              Navigator.pop(context);
              _showReport();
            },
          ),
          ListTile(
            leading: const Icon(Icons.block_rounded, color: AppColors.error),
            title: const Text('Заблокировать',
                style: TextStyle(color: AppColors.error)),
            onTap: () {
              Navigator.pop(context);
              _confirmBlock();
            },
          ),
          const SizedBox(height: 16),
        ],
      ),
    );
  }

  void _showReport() {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: AppColors.surfaceElevated,
        title: const Text('Жалоба',
            style: TextStyle(color: AppColors.textPrimary)),
        content: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            _ReportOption(label: 'Спам'),
            _ReportOption(label: 'Мошенничество'),
            _ReportOption(label: 'Оскорбления'),
            _ReportOption(label: 'Другое'),
          ],
        ),
      ),
    );
  }

  void _confirmBlock() {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: AppColors.surfaceElevated,
        title: Text(
          'Заблокировать ${widget.otherUser.name}?',
          style: const TextStyle(color: AppColors.textPrimary),
        ),
        content: const Text(
          'Этот пользователь больше не сможет писать вам.',
          style: TextStyle(color: AppColors.textSecondary),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Отмена'),
          ),
          ElevatedButton(
            onPressed: () {
              _firestore.blockUser(
                blockerId: _myId,
                blockedId: widget.otherUser.uid,
              );
              Navigator.pop(context);
              Navigator.pop(context);
            },
            style: ElevatedButton.styleFrom(
                backgroundColor: AppColors.error),
            child: const Text('Заблокировать'),
          ),
        ],
      ),
    );
  }

  String _formatTime(DateTime dt) {
    final now = DateTime.now();
    if (now.difference(dt).inDays == 0) {
      return DateFormat('HH:mm').format(dt);
    }
    return DateFormat('d MMM, HH:mm', 'ru').format(dt);
  }
}

class _MessageBubble extends StatelessWidget {
  final MessageModel message;
  final bool isMe;

  const _MessageBubble({required this.message, required this.isMe});

  @override
  Widget build(BuildContext context) {
    return Align(
      alignment: isMe ? Alignment.centerRight : Alignment.centerLeft,
      child: Container(
        margin: EdgeInsets.only(
          bottom: 4,
          left: isMe ? 60 : 0,
          right: isMe ? 0 : 60,
        ),
        padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 10),
        decoration: BoxDecoration(
          gradient: isMe ? AppColors.primaryGradient : null,
          color: isMe ? null : AppColors.surfaceElevated,
          borderRadius: BorderRadius.only(
            topLeft: const Radius.circular(18),
            topRight: const Radius.circular(18),
            bottomLeft: Radius.circular(isMe ? 18 : 4),
            bottomRight: Radius.circular(isMe ? 4 : 18),
          ),
        ),
        child: Column(
          crossAxisAlignment:
              isMe ? CrossAxisAlignment.end : CrossAxisAlignment.start,
          mainAxisSize: MainAxisSize.min,
          children: [
            Text(
              message.text,
              style: TextStyle(
                color: isMe ? Colors.white : AppColors.textPrimary,
                fontSize: 15,
                height: 1.4,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              DateFormat('HH:mm').format(message.sentAt),
              style: TextStyle(
                color: isMe
                    ? Colors.white.withOpacity(0.65)
                    : AppColors.textHint,
                fontSize: 11,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _DateProposalSheet extends StatelessWidget {
  final UserModel otherUser;
  final void Function(String) onSend;

  const _DateProposalSheet({
    required this.otherUser,
    required this.onSend,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.all(24),
      child: Column(
        mainAxisSize: MainAxisSize.min,
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            '📍 Договориться о свидании',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 6),
          Text(
            'Предложите ${otherUser.name} место встречи',
            style: const TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 20),
          ...[
            ('☕ Кофе', 'Встретимся за чашечкой кофе?'),
            ('🍕 Ужин', 'Может, сходим поужинать вместе?'),
            ('🌿 Прогулка', 'Предлагаю прогуляться в парке!'),
            ('🎬 Кино', 'Пойдём на фильм вместе?'),
          ].map(
            (item) => ListTile(
              contentPadding: EdgeInsets.zero,
              title: Text(item.$1,
                  style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary)),
              subtitle: Text(item.$2,
                  style: const TextStyle(color: AppColors.textSecondary)),
              onTap: () => onSend(item.$2),
            ),
          ),
          const SizedBox(height: 8),
        ],
      ),
    );
  }
}

class _ReportOption extends StatelessWidget {
  final String label;
  const _ReportOption({required this.label});

  @override
  Widget build(BuildContext context) {
    return ListTile(
      title: Text(label,
          style: const TextStyle(color: AppColors.textPrimary)),
      contentPadding: EdgeInsets.zero,
      onTap: () {
        Navigator.pop(context);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Жалоба отправлена. Спасибо!'),
            backgroundColor: AppColors.success,
          ),
        );
      },
    );
  }
}

extension ListExtension<T> on List<T> {
  List<T> takeLast(int count) {
    if (count >= length) return this;
    return sublist(length - count);
  }
}
