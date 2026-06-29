import 'package:flutter/material.dart';
import 'package:flutter_card_swiper/flutter_card_swiper.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../models/user_model.dart';
import '../../services/firestore_service.dart';
import '../../services/auth_service.dart';
import '../../components/swipe_card.dart';
import '../../theme/app_theme.dart';

class DiscoverScreen extends StatefulWidget {
  const DiscoverScreen({super.key});

  @override
  State<DiscoverScreen> createState() => _DiscoverScreenState();
}

class _DiscoverScreenState extends State<DiscoverScreen> {
  final _firestore = FirestoreService();
  final _auth = AuthService();
  final _swiperController = CardSwiperController();

  List<UserModel> _profiles = [];
  bool _isLoading = true;
  bool _isMatch = false;
  UserModel? _lastMatch;

  @override
  void initState() {
    super.initState();
    _loadProfiles();
  }

  Future<void> _loadProfiles() async {
    setState(() => _isLoading = true);
    try {
      final uid = _auth.currentUser?.uid;
      if (uid == null) return;

      final me = await _firestore.getUser(uid);
      if (me == null) return;

      final profiles = await _firestore.getDiscoverProfiles(
        currentUserId: uid,
        lookingFor: me.lookingFor,
      );
      setState(() => _profiles = profiles);
    } catch (_) {
    } finally {
      setState(() => _isLoading = false);
    }
  }

  Future<void> _onSwipe(
    int index,
    int? secondaryIndex,
    CardSwiperDirection direction,
  ) async {
    final uid = _auth.currentUser?.uid;
    if (uid == null || index >= _profiles.length) return;
    final profile = _profiles[index];

    if (direction == CardSwiperDirection.right) {
      await _handleLike(uid, profile, isSuperLike: false);
    } else if (direction == CardSwiperDirection.top) {
      await _handleLike(uid, profile, isSuperLike: true);
    } else if (direction == CardSwiperDirection.left) {
      await _firestore.passUser(fromUserId: uid, toUserId: profile.uid);
    }
  }

  Future<void> _handleLike(
    String myId,
    UserModel profile, {
    required bool isSuperLike,
  }) async {
    final isMatch = await _firestore.likeUser(
      fromUserId: myId,
      toUserId: profile.uid,
      isSuperLike: isSuperLike,
    );

    if (isMatch && mounted) {
      setState(() {
        _isMatch = true;
        _lastMatch = profile;
      });
    }
  }

  void _dismissMatch() {
    setState(() {
      _isMatch = false;
      _lastMatch = null;
    });
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      backgroundColor: AppColors.background,
      body: Stack(
        children: [
          SafeArea(
            child: Column(
              children: [
                _buildTopBar(),
                Expanded(
                  child: _isLoading
                      ? const Center(
                          child: CircularProgressIndicator(
                            color: AppColors.primary,
                          ),
                        )
                      : _profiles.isEmpty
                          ? _buildEmpty()
                          : _buildCards(),
                ),
                _buildActionButtons(),
                const SizedBox(height: 8),
              ],
            ),
          ),

          // Match overlay
          if (_isMatch && _lastMatch != null)
            _MatchOverlay(
              matchedUser: _lastMatch!,
              onDismiss: _dismissMatch,
              onMessage: () {
                _dismissMatch();
                Navigator.pushNamed(context, '/home', arguments: 2);
              },
            ),
        ],
      ),
    );
  }

  Widget _buildTopBar() {
    return Padding(
      padding: const EdgeInsets.fromLTRB(20, 12, 20, 8),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceBetween,
        children: [
          // Boost button
          _TopBarButton(
            icon: Icons.bolt_rounded,
            color: AppColors.gold,
            onTap: () => Navigator.pushNamed(context, '/premium'),
          ),

          // Logo
          ShaderMask(
            shaderCallback: (bounds) =>
                AppColors.primaryGradient.createShader(bounds),
            child: const Text(
              'LAVA',
              style: TextStyle(
                fontSize: 26,
                fontWeight: FontWeight.w900,
                color: Colors.white,
                letterSpacing: -0.5,
              ),
            ),
          ),

          // Filter button
          _TopBarButton(
            icon: Icons.tune_rounded,
            color: AppColors.textSecondary,
            onTap: () {},
          ),
        ],
      ),
    );
  }

  Widget _buildCards() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 16),
      child: CardSwiper(
        controller: _swiperController,
        cardsCount: _profiles.length,
        onSwipe: _onSwipe,
        onEnd: _loadProfiles,
        numberOfCardsDisplayed: _profiles.length > 1 ? 2 : 1,
        backCardOffset: const Offset(0, -28),
        padding: const EdgeInsets.all(0),
        cardBuilder: (context, index, realIndex, percentX) {
          return SwipeCard(
            user: _profiles[index],
            isBack: realIndex > 0,
          );
        },
      ),
    );
  }

  Widget _buildEmpty() {
    return Center(
      child: Column(
        mainAxisAlignment: MainAxisAlignment.center,
        children: [
          const Text('🔥', style: TextStyle(fontSize: 72)),
          const SizedBox(height: 20),
          const Text(
            'Новые анкеты скоро появятся',
            style: TextStyle(
              fontSize: 22,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Возвращайтесь позже',
            style: TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 28),
          OutlinedButton(
            onPressed: _loadProfiles,
            style: OutlinedButton.styleFrom(
              side: const BorderSide(color: AppColors.primary),
              foregroundColor: AppColors.primary,
              padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 14),
              shape: RoundedRectangleBorder(
                borderRadius: BorderRadius.circular(16),
              ),
            ),
            child: const Text('Обновить'),
          ),
        ],
      ),
    );
  }

  Widget _buildActionButtons() {
    return Padding(
      padding: const EdgeInsets.symmetric(horizontal: 32, vertical: 12),
      child: Row(
        mainAxisAlignment: MainAxisAlignment.spaceEvenly,
        children: [
          // Pass
          _ActionButton(
            icon: Icons.close_rounded,
            color: const Color(0xFFF75959),
            size: 54,
            iconSize: 28,
            onTap: () => _swiperController.swipe(CardSwiperDirection.left),
          ),

          // SuperLike
          _ActionButton(
            icon: Icons.star_rounded,
            color: AppColors.superLike,
            size: 46,
            iconSize: 22,
            onTap: () => _swiperController.swipe(CardSwiperDirection.top),
          ),

          // Like
          _ActionButton(
            icon: Icons.favorite_rounded,
            color: AppColors.primary,
            size: 64,
            iconSize: 32,
            onTap: () => _swiperController.swipe(CardSwiperDirection.right),
            gradient: AppColors.primaryGradient,
          ),
        ],
      ),
    );
  }
}

class _TopBarButton extends StatelessWidget {
  final IconData icon;
  final Color color;
  final VoidCallback onTap;

  const _TopBarButton({
    required this.icon,
    required this.color,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: 44,
        height: 44,
        decoration: BoxDecoration(
          color: AppColors.surfaceElevated,
          borderRadius: BorderRadius.circular(12),
        ),
        child: Icon(icon, color: color, size: 22),
      ),
    );
  }
}

class _ActionButton extends StatelessWidget {
  final IconData icon;
  final Color color;
  final double size;
  final double iconSize;
  final VoidCallback onTap;
  final Gradient? gradient;

  const _ActionButton({
    required this.icon,
    required this.color,
    required this.size,
    required this.iconSize,
    required this.onTap,
    this.gradient,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        width: size,
        height: size,
        decoration: BoxDecoration(
          color: gradient == null ? AppColors.surfaceElevated : null,
          gradient: gradient,
          shape: BoxShape.circle,
          boxShadow: [
            BoxShadow(
              color: color.withOpacity(0.3),
              blurRadius: 16,
              offset: const Offset(0, 4),
            ),
          ],
        ),
        child: Icon(icon, color: color, size: iconSize),
      ),
    );
  }
}

class _MatchOverlay extends StatelessWidget {
  final UserModel matchedUser;
  final VoidCallback onDismiss;
  final VoidCallback onMessage;

  const _MatchOverlay({
    required this.matchedUser,
    required this.onDismiss,
    required this.onMessage,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onDismiss,
      child: Container(
        color: Colors.black.withOpacity(0.85),
        child: SafeArea(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              const Text('🔥', style: TextStyle(fontSize: 60))
                  .animate()
                  .scale(begin: const Offset(0.3, 0.3))
                  .fadeIn(),

              const SizedBox(height: 16),

              ShaderMask(
                shaderCallback: (bounds) =>
                    AppColors.primaryGradient.createShader(bounds),
                child: const Text(
                  'МЭТЧ!',
                  style: TextStyle(
                    fontSize: 56,
                    fontWeight: FontWeight.w900,
                    color: Colors.white,
                    letterSpacing: -1,
                  ),
                ),
              )
                  .animate(delay: 200.ms)
                  .fadeIn()
                  .slideY(begin: 0.3, end: 0),

              const SizedBox(height: 8),
              Text(
                'Вы понравились друг другу с ${matchedUser.name}',
                textAlign: TextAlign.center,
                style: const TextStyle(
                  color: Colors.white70,
                  fontSize: 16,
                ),
              )
                  .animate(delay: 400.ms)
                  .fadeIn(),

              const SizedBox(height: 48),

              // Avatar
              if (matchedUser.mainPhotoUrl.isNotEmpty)
                CircleAvatar(
                  radius: 64,
                  backgroundImage:
                      NetworkImage(matchedUser.mainPhotoUrl),
                )
                    .animate(delay: 300.ms)
                    .scale(begin: const Offset(0.5, 0.5))
                    .fadeIn(),

              const SizedBox(height: 48),

              Padding(
                padding: const EdgeInsets.symmetric(horizontal: 40),
                child: Column(
                  children: [
                    GestureDetector(
                      onTap: onMessage,
                      child: Container(
                        height: 56,
                        decoration: BoxDecoration(
                          gradient: AppColors.primaryGradient,
                          borderRadius: BorderRadius.circular(16),
                          boxShadow: [
                            BoxShadow(
                              color: AppColors.primary.withOpacity(0.4),
                              blurRadius: 20,
                              offset: const Offset(0, 8),
                            ),
                          ],
                        ),
                        child: const Center(
                          child: Text(
                            'Написать сообщение',
                            style: TextStyle(
                              color: Colors.white,
                              fontSize: 16,
                              fontWeight: FontWeight.w700,
                            ),
                          ),
                        ),
                      ),
                    )
                        .animate(delay: 600.ms)
                        .fadeIn()
                        .slideY(begin: 0.3, end: 0),

                    const SizedBox(height: 14),

                    GestureDetector(
                      onTap: onDismiss,
                      child: Container(
                        height: 56,
                        decoration: BoxDecoration(
                          border: Border.all(color: Colors.white30),
                          borderRadius: BorderRadius.circular(16),
                        ),
                        child: const Center(
                          child: Text(
                            'Продолжить знакомства',
                            style: TextStyle(
                              color: Colors.white70,
                              fontSize: 16,
                              fontWeight: FontWeight.w600,
                            ),
                          ),
                        ),
                      ),
                    )
                        .animate(delay: 700.ms)
                        .fadeIn(),
                  ],
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
