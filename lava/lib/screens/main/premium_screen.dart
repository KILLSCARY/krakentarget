import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../theme/app_theme.dart';
import '../../components/gradient_button.dart';

class PremiumScreen extends StatefulWidget {
  const PremiumScreen({super.key});

  @override
  State<PremiumScreen> createState() => _PremiumScreenState();
}

class _PremiumScreenState extends State<PremiumScreen> {
  int _selectedPlan = 1; // 0=monthly, 1=annual

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: Stack(
        children: [
          // Background
          Container(
            decoration: const BoxDecoration(
              gradient: LinearGradient(
                colors: [Color(0xFF1A0A14), Color(0xFF0A0A0F)],
                begin: Alignment.topCenter,
                end: Alignment.bottomCenter,
              ),
            ),
          ),

          // Golden glow
          Positioned(
            top: -60,
            right: -60,
            child: Container(
              width: 280,
              height: 280,
              decoration: BoxDecoration(
                shape: BoxShape.circle,
                gradient: RadialGradient(
                  colors: [
                    AppColors.gold.withOpacity(0.15),
                    Colors.transparent,
                  ],
                ),
              ),
            ),
          ),

          SafeArea(
            child: Column(
              children: [
                // Top bar
                Padding(
                  padding: const EdgeInsets.fromLTRB(16, 8, 16, 0),
                  child: Row(
                    children: [
                      IconButton(
                        icon: const Icon(Icons.close_rounded),
                        onPressed: () => Navigator.pop(context),
                      ),
                      const Spacer(),
                      TextButton(
                        onPressed: () {},
                        child: const Text(
                          'Восстановить',
                          style: TextStyle(
                            color: AppColors.textHint,
                            fontSize: 13,
                          ),
                        ),
                      ),
                    ],
                  ),
                ),

                Expanded(
                  child: SingleChildScrollView(
                    padding: const EdgeInsets.all(24),
                    child: Column(
                      children: [
                        // Badge
                        Container(
                          padding: const EdgeInsets.symmetric(
                              horizontal: 20, vertical: 10),
                          decoration: BoxDecoration(
                            gradient: AppColors.premiumGradient,
                            borderRadius: BorderRadius.circular(30),
                          ),
                          child: const Row(
                            mainAxisSize: MainAxisSize.min,
                            children: [
                              Icon(Icons.workspace_premium_rounded,
                                  color: Colors.white, size: 18),
                              SizedBox(width: 8),
                              Text(
                                'LAVA PREMIUM',
                                style: TextStyle(
                                  color: Colors.white,
                                  fontWeight: FontWeight.w800,
                                  fontSize: 16,
                                  letterSpacing: 1,
                                ),
                              ),
                            ],
                          ),
                        )
                            .animate()
                            .fadeIn(duration: 400.ms)
                            .scale(begin: const Offset(0.8, 0.8)),

                        const SizedBox(height: 20),

                        const Text(
                          'Больше знакомств,\nбольше мэтчей',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            fontSize: 28,
                            fontWeight: FontWeight.w800,
                            color: AppColors.textPrimary,
                            height: 1.3,
                          ),
                        ).animate(delay: 100.ms).fadeIn().slideY(begin: 0.2),

                        const SizedBox(height: 32),

                        // Features
                        ..._features.asMap().entries.map((entry) {
                          return _FeatureRow(
                            icon: entry.value['icon'] as String,
                            title: entry.value['title'] as String,
                            desc: entry.value['desc'] as String,
                          )
                              .animate(delay: Duration(milliseconds: 150 + entry.key * 80))
                              .fadeIn()
                              .slideX(begin: 0.2);
                        }),

                        const SizedBox(height: 32),

                        // Plans
                        Row(
                          children: [
                            _PlanCard(
                              label: 'Месяц',
                              price: '799 ₽',
                              period: '/мес',
                              badge: null,
                              selected: _selectedPlan == 0,
                              onTap: () => setState(() => _selectedPlan = 0),
                            ),
                            const SizedBox(width: 12),
                            _PlanCard(
                              label: 'Год',
                              price: '333 ₽',
                              period: '/мес',
                              badge: 'ВЫГОДА 58%',
                              selected: _selectedPlan == 1,
                              onTap: () => setState(() => _selectedPlan = 1),
                              sublabel: '3 999 ₽/год',
                            ),
                          ],
                        )
                            .animate(delay: 500.ms)
                            .fadeIn()
                            .slideY(begin: 0.2),

                        const SizedBox(height: 24),

                        GradientButton(
                          text: 'Попробовать бесплатно 3 дня',
                          gradient: AppColors.premiumGradient,
                          onPressed: () {},
                        ).animate(delay: 600.ms).fadeIn(),

                        const SizedBox(height: 12),

                        const Text(
                          'Затем ${_selectedPlanPrice()} · Отмена в любое время',
                          textAlign: TextAlign.center,
                          style: TextStyle(
                            color: AppColors.textHint,
                            fontSize: 13,
                          ),
                        ),

                        const SizedBox(height: 24),

                        // Individual purchases
                        const Text(
                          'Или купите отдельно',
                          style: TextStyle(
                            color: AppColors.textSecondary,
                            fontWeight: FontWeight.w600,
                          ),
                        ),
                        const SizedBox(height: 16),
                        Row(
                          children: [
                            Expanded(
                              child: _SingleItem(
                                icon: '⚡',
                                name: 'Boost',
                                price: '299 ₽',
                                desc: '30 минут в топе',
                              ),
                            ),
                            const SizedBox(width: 12),
                            Expanded(
                              child: _SingleItem(
                                icon: '⭐',
                                name: 'SuperLike × 5',
                                price: '199 ₽',
                                desc: 'Выделитесь среди других',
                              ),
                            ),
                          ],
                        ),
                      ],
                    ),
                  ),
                ),
              ],
            ),
          ),
        ],
      ),
    );
  }

  static String _selectedPlanPrice() => ''; // placeholder

  static const _features = [
    {
      'icon': '👁️',
      'title': 'Кто лайкнул вас',
      'desc': 'Смотрите всех, кому вы понравились',
    },
    {
      'icon': '♾️',
      'title': 'Безлимитные лайки',
      'desc': 'Лайкайте без ограничений каждый день',
    },
    {
      'icon': '🔍',
      'title': 'Расширенные фильтры',
      'desc': 'Поиск по городу, возрасту и целям',
    },
    {
      'icon': '⚡',
      'title': 'Boost каждую неделю',
      'desc': 'Топовые позиции в ленте на 30 минут',
    },
    {
      'icon': '⭐',
      'title': '5 SuperLike в день',
      'desc': 'Дайте знать, что они особенные',
    },
    {
      'icon': '🔄',
      'title': 'Отмена свайпа',
      'desc': 'Вернитесь к предыдущей анкете',
    },
  ];
}

class _FeatureRow extends StatelessWidget {
  final String icon;
  final String title;
  final String desc;

  const _FeatureRow({
    required this.icon,
    required this.title,
    required this.desc,
  });

  @override
  Widget build(BuildContext context) {
    return Padding(
      padding: const EdgeInsets.only(bottom: 14),
      child: Row(
        children: [
          Container(
            width: 44,
            height: 44,
            decoration: BoxDecoration(
              color: AppColors.surfaceElevated,
              borderRadius: BorderRadius.circular(12),
            ),
            child: Center(
              child: Text(icon, style: const TextStyle(fontSize: 22)),
            ),
          ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  title,
                  style: const TextStyle(
                    color: AppColors.textPrimary,
                    fontWeight: FontWeight.w600,
                    fontSize: 15,
                  ),
                ),
                const SizedBox(height: 2),
                Text(
                  desc,
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 13,
                  ),
                ),
              ],
            ),
          ),
          const Icon(
            Icons.check_circle_rounded,
            color: AppColors.primary,
            size: 22,
          ),
        ],
      ),
    );
  }
}

class _PlanCard extends StatelessWidget {
  final String label;
  final String price;
  final String period;
  final String? badge;
  final String? sublabel;
  final bool selected;
  final VoidCallback onTap;

  const _PlanCard({
    required this.label,
    required this.price,
    required this.period,
    required this.selected,
    required this.onTap,
    this.badge,
    this.sublabel,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        padding: const EdgeInsets.all(16),
        decoration: BoxDecoration(
          color: selected
              ? AppColors.primary.withOpacity(0.12)
              : AppColors.surfaceElevated,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(
            color: selected ? AppColors.primary : AppColors.divider,
            width: selected ? 2 : 1,
          ),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            if (badge != null)
              Container(
                padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
                decoration: BoxDecoration(
                  gradient: AppColors.premiumGradient,
                  borderRadius: BorderRadius.circular(6),
                ),
                child: Text(
                  badge!,
                  style: const TextStyle(
                    color: Colors.white,
                    fontSize: 10,
                    fontWeight: FontWeight.w700,
                  ),
                ),
              ),
            const SizedBox(height: 8),
            Text(
              label,
              style: const TextStyle(
                color: AppColors.textSecondary,
                fontSize: 14,
              ),
            ),
            const SizedBox(height: 4),
            Row(
              crossAxisAlignment: CrossAxisAlignment.baseline,
              textBaseline: TextBaseline.alphabetic,
              children: [
                Text(
                  price,
                  style: const TextStyle(
                    color: AppColors.textPrimary,
                    fontSize: 24,
                    fontWeight: FontWeight.w800,
                  ),
                ),
                Text(
                  period,
                  style: const TextStyle(
                    color: AppColors.textSecondary,
                    fontSize: 12,
                  ),
                ),
              ],
            ),
            if (sublabel != null)
              Text(
                sublabel!,
                style: const TextStyle(
                  color: AppColors.textHint,
                  fontSize: 12,
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SingleItem extends StatelessWidget {
  final String icon;
  final String name;
  final String price;
  final String desc;

  const _SingleItem({
    required this.icon,
    required this.name,
    required this.price,
    required this.desc,
  });

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () {},
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: AppColors.surfaceElevated,
          borderRadius: BorderRadius.circular(16),
          border: Border.all(color: AppColors.divider),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(icon, style: const TextStyle(fontSize: 28)),
            const SizedBox(height: 8),
            Text(
              name,
              style: const TextStyle(
                color: AppColors.textPrimary,
                fontWeight: FontWeight.w600,
                fontSize: 14,
              ),
            ),
            const SizedBox(height: 3),
            Text(
              desc,
              style: const TextStyle(
                color: AppColors.textHint,
                fontSize: 12,
              ),
            ),
            const SizedBox(height: 10),
            Text(
              price,
              style: const TextStyle(
                color: AppColors.primary,
                fontWeight: FontWeight.w700,
                fontSize: 16,
              ),
            ),
          ],
        ),
      ),
    );
  }
}
