import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../models/user_model.dart';
import '../../services/firestore_service.dart';
import '../../services/auth_service.dart';
import '../../theme/app_theme.dart';

class LikesScreen extends StatefulWidget {
  const LikesScreen({super.key});

  @override
  State<LikesScreen> createState() => _LikesScreenState();
}

class _LikesScreenState extends State<LikesScreen>
    with SingleTickerProviderStateMixin {
  late TabController _tabController;
  final _firestore = FirestoreService();
  final _auth = AuthService();

  List<UserModel> _likedMe = [];
  List<UserModel> _iLiked = [];
  bool _isLoading = true;
  bool _isPremium = false;

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: 2, vsync: this);
    _loadData();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _loadData() async {
    final uid = _auth.currentUser?.uid;
    if (uid == null) return;

    final results = await Future.wait([
      _firestore.getUsersWhoLikedMe(uid),
      _firestore.getUsersILiked(uid),
    ]);

    setState(() {
      _likedMe = results[0];
      _iLiked = results[1];
      _isLoading = false;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Лайки'),
        bottom: TabBar(
          controller: _tabController,
          indicatorColor: AppColors.primary,
          indicatorWeight: 3,
          labelColor: AppColors.primary,
          unselectedLabelColor: AppColors.textHint,
          tabs: [
            Tab(text: 'Понравился ты (${_likedMe.length})'),
            Tab(text: 'Ты лайкнул (${_iLiked.length})'),
          ],
        ),
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.primary))
          : TabBarView(
              controller: _tabController,
              children: [
                _buildLikedMeTab(),
                _buildILikedTab(),
              ],
            ),
    );
  }

  Widget _buildLikedMeTab() {
    if (_likedMe.isEmpty) {
      return _EmptyState(
        emoji: '💘',
        title: 'Ещё нет лайков',
        subtitle: 'Пока никто не лайкнул ваш профиль.\nЗаполните профиль лучше!',
      );
    }

    return GridView.builder(
      padding: const EdgeInsets.all(16),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.7,
      ),
      itemCount: _likedMe.length,
      itemBuilder: (context, i) {
        final user = _likedMe[i];
        return _LikeCard(
          user: user,
          isBlurred: !_isPremium,
          onTap: _isPremium
              ? () => Navigator.pushNamed(context, '/profile/view',
                  arguments: user)
              : () => _showPremiumDialog(),
        );
      },
    );
  }

  Widget _buildILikedTab() {
    if (_iLiked.isEmpty) {
      return _EmptyState(
        emoji: '❤️',
        title: 'Вы ещё никого не лайкнули',
        subtitle: 'Перейдите в раздел Знакомства\nи начните свайпать!',
      );
    }

    return GridView.builder(
      padding: const EdgeInsets.all(16),
      gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
        crossAxisCount: 2,
        crossAxisSpacing: 12,
        mainAxisSpacing: 12,
        childAspectRatio: 0.7,
      ),
      itemCount: _iLiked.length,
      itemBuilder: (context, i) {
        final user = _iLiked[i];
        return _LikeCard(
          user: user,
          isBlurred: false,
          onTap: () =>
              Navigator.pushNamed(context, '/profile/view', arguments: user),
        );
      },
    );
  }

  void _showPremiumDialog() {
    showDialog(
      context: context,
      builder: (_) => AlertDialog(
        backgroundColor: AppColors.surfaceElevated,
        shape: RoundedRectangleBorder(borderRadius: BorderRadius.circular(20)),
        title: const Text(
          '✨ Premium',
          style: TextStyle(color: AppColors.textPrimary, fontWeight: FontWeight.w700),
        ),
        content: const Text(
          'Откройте Premium, чтобы видеть, кому вы понравились, и начать первыми.',
          style: TextStyle(color: AppColors.textSecondary),
        ),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context),
            child: const Text('Позже'),
          ),
          ElevatedButton(
            onPressed: () {
              Navigator.pop(context);
              Navigator.pushNamed(context, '/premium');
            },
            style: ElevatedButton.styleFrom(
              backgroundColor: AppColors.primary,
            ),
            child: const Text('Попробовать'),
          ),
        ],
      ),
    );
  }
}

class _LikeCard extends StatelessWidget {
  final UserModel user;
  final bool isBlurred;
  final VoidCallback onTap;

  const _LikeCard({
    required this.user,
    required this.isBlurred,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: ClipRRect(
        borderRadius: BorderRadius.circular(16),
        child: Stack(
          fit: StackFit.expand,
          children: [
            user.mainPhotoUrl.isNotEmpty
                ? CachedNetworkImage(
                    imageUrl: user.mainPhotoUrl,
                    fit: BoxFit.cover,
                    placeholder: (_, __) =>
                        Container(color: AppColors.surfaceElevated),
                    errorWidget: (_, __, ___) =>
                        Container(color: AppColors.surfaceElevated),
                  )
                : Container(color: AppColors.surfaceElevated),

            if (isBlurred)
              Container(
                color: Colors.black.withOpacity(0.6),
                child: Column(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    const Icon(Icons.lock_rounded,
                        color: AppColors.gold, size: 32),
                    const SizedBox(height: 8),
                    const Text(
                      'Premium',
                      style: TextStyle(
                        color: AppColors.gold,
                        fontWeight: FontWeight.w700,
                      ),
                    ),
                  ],
                ),
              ),

            const Positioned.fill(
              child: DecoratedBox(
                decoration: BoxDecoration(
                  gradient: AppColors.cardOverlay,
                ),
              ),
            ),

            Positioned(
              bottom: 10,
              left: 10,
              right: 10,
              child: Text(
                isBlurred ? '???' : '${user.name}, ${user.age}',
                style: const TextStyle(
                  color: Colors.white,
                  fontWeight: FontWeight.w700,
                  fontSize: 15,
                ),
                maxLines: 1,
                overflow: TextOverflow.ellipsis,
              ),
            ),
          ],
        ),
      ),
    );
  }
}

class _EmptyState extends StatelessWidget {
  final String emoji;
  final String title;
  final String subtitle;

  const _EmptyState({
    required this.emoji,
    required this.title,
    required this.subtitle,
  });

  @override
  Widget build(BuildContext context) {
    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            Text(emoji, style: const TextStyle(fontSize: 64)),
            const SizedBox(height: 20),
            Text(
              title,
              style: const TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              subtitle,
              textAlign: TextAlign.center,
              style: const TextStyle(
                color: AppColors.textSecondary,
                fontSize: 14,
                height: 1.6,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
