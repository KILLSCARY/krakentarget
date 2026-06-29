import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import 'package:intl/intl.dart';
import '../../models/match_model.dart';
import '../../models/user_model.dart';
import '../../services/firestore_service.dart';
import '../../services/auth_service.dart';
import '../../theme/app_theme.dart';
import '../chat/chat_detail_screen.dart';

class ChatsScreen extends StatefulWidget {
  const ChatsScreen({super.key});

  @override
  State<ChatsScreen> createState() => _ChatsScreenState();
}

class _ChatsScreenState extends State<ChatsScreen> {
  final _firestore = FirestoreService();
  final _auth = AuthService();
  final _userCache = <String, UserModel>{};

  String get _myId => _auth.currentUser?.uid ?? '';

  Future<UserModel?> _getUser(String uid) async {
    if (_userCache.containsKey(uid)) return _userCache[uid];
    final user = await _firestore.getUser(uid);
    if (user != null) _userCache[uid] = user;
    return user;
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Чаты')),
      body: StreamBuilder<List<MatchModel>>(
        stream: _firestore.watchMatches(_myId),
        builder: (context, snapshot) {
          if (snapshot.connectionState == ConnectionState.waiting) {
            return const Center(
              child: CircularProgressIndicator(color: AppColors.primary),
            );
          }

          final matches = snapshot.data ?? [];
          if (matches.isEmpty) {
            return const Center(
              child: Column(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Text('💬', style: TextStyle(fontSize: 64)),
                  SizedBox(height: 20),
                  Text(
                    'Ещё нет мэтчей',
                    style: TextStyle(
                      fontSize: 20,
                      fontWeight: FontWeight.w700,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  SizedBox(height: 8),
                  Text(
                    'Свайпайте и находите\nсвоих людей',
                    textAlign: TextAlign.center,
                    style: TextStyle(
                      color: AppColors.textSecondary,
                      height: 1.6,
                    ),
                  ),
                ],
              ),
            );
          }

          return ListView.separated(
            padding: const EdgeInsets.symmetric(vertical: 8),
            itemCount: matches.length,
            separatorBuilder: (_, __) => const Divider(
              indent: 80,
              height: 1,
              color: AppColors.divider,
            ),
            itemBuilder: (context, i) {
              final match = matches[i];
              final otherId = match.otherUserId(_myId);

              return FutureBuilder<UserModel?>(
                future: _getUser(otherId),
                builder: (context, userSnap) {
                  if (!userSnap.hasData) {
                    return const SizedBox(height: 72);
                  }
                  final user = userSnap.data!;
                  return _ChatTile(
                    match: match,
                    user: user,
                    myId: _myId,
                    onTap: () {
                      Navigator.push(
                        context,
                        MaterialPageRoute(
                          builder: (_) => ChatDetailScreen(
                            match: match,
                            otherUser: user,
                          ),
                        ),
                      );
                    },
                  );
                },
              );
            },
          );
        },
      ),
    );
  }
}

class _ChatTile extends StatelessWidget {
  final MatchModel match;
  final UserModel user;
  final String myId;
  final VoidCallback onTap;

  const _ChatTile({
    required this.match,
    required this.user,
    required this.myId,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    final hasMessage = match.lastMessage != null;
    final isMyMessage = match.lastMessageSenderId == myId;
    final timeStr = match.lastMessageAt != null
        ? _formatTime(match.lastMessageAt!)
        : '';

    return ListTile(
      contentPadding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
      onTap: onTap,
      leading: Stack(
        children: [
          CircleAvatar(
            radius: 28,
            backgroundColor: AppColors.surfaceElevated,
            backgroundImage: user.mainPhotoUrl.isNotEmpty
                ? CachedNetworkImageProvider(user.mainPhotoUrl)
                : null,
            child: user.mainPhotoUrl.isEmpty
                ? Text(
                    user.name.isNotEmpty ? user.name[0].toUpperCase() : '?',
                    style: const TextStyle(
                      color: AppColors.textPrimary,
                      fontSize: 20,
                    ),
                  )
                : null,
          ),
          if (user.isOnline)
            Positioned(
              bottom: 0,
              right: 0,
              child: Container(
                width: 14,
                height: 14,
                decoration: BoxDecoration(
                  color: AppColors.success,
                  shape: BoxShape.circle,
                  border: Border.all(color: AppColors.background, width: 2),
                ),
              ),
            ),
        ],
      ),
      title: Row(
        children: [
          Expanded(
            child: Text(
              user.name,
              style: TextStyle(
                fontWeight: match.unreadCount > 0
                    ? FontWeight.w700
                    : FontWeight.w600,
                color: AppColors.textPrimary,
                fontSize: 16,
              ),
            ),
          ),
          if (timeStr.isNotEmpty)
            Text(
              timeStr,
              style: TextStyle(
                color: match.unreadCount > 0
                    ? AppColors.primary
                    : AppColors.textHint,
                fontSize: 12,
              ),
            ),
        ],
      ),
      subtitle: hasMessage
          ? Text(
              isMyMessage ? 'Вы: ${match.lastMessage}' : match.lastMessage!,
              maxLines: 1,
              overflow: TextOverflow.ellipsis,
              style: TextStyle(
                color: match.unreadCount > 0
                    ? AppColors.textSecondary
                    : AppColors.textHint,
                fontWeight: match.unreadCount > 0
                    ? FontWeight.w500
                    : FontWeight.w400,
              ),
            )
          : Text(
              'Вы совпали ${_formatTime(match.matchedAt)}',
              style: const TextStyle(
                color: AppColors.primary,
                fontSize: 13,
                fontStyle: FontStyle.italic,
              ),
            ),
      trailing: match.unreadCount > 0
          ? Container(
              padding: const EdgeInsets.all(6),
              decoration: const BoxDecoration(
                gradient: AppColors.primaryGradient,
                shape: BoxShape.circle,
              ),
              child: Text(
                match.unreadCount > 99 ? '99+' : '${match.unreadCount}',
                style: const TextStyle(
                  color: Colors.white,
                  fontSize: 11,
                  fontWeight: FontWeight.w700,
                ),
              ),
            )
          : null,
    );
  }

  String _formatTime(DateTime dt) {
    final now = DateTime.now();
    if (now.difference(dt).inDays == 0) {
      return DateFormat('HH:mm').format(dt);
    } else if (now.difference(dt).inDays == 1) {
      return 'Вчера';
    }
    return DateFormat('dd.MM').format(dt);
  }
}
