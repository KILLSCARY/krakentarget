import 'dart:io';
import 'package:flutter/material.dart';
import 'package:cached_network_image/cached_network_image.dart';
import '../../models/user_model.dart';
import '../../services/firestore_service.dart';
import '../../services/storage_service.dart';
import '../../theme/app_theme.dart';
import '../../components/gradient_button.dart';
import '../../components/lava_text_field.dart';

class EditProfileScreen extends StatefulWidget {
  final UserModel user;

  const EditProfileScreen({super.key, required this.user});

  @override
  State<EditProfileScreen> createState() => _EditProfileScreenState();
}

class _EditProfileScreenState extends State<EditProfileScreen> {
  final _firestore = FirestoreService();
  final _storage = StorageService();

  late TextEditingController _nameCtrl;
  late TextEditingController _bioCtrl;
  late TextEditingController _cityCtrl;
  late DatingGoal _goal;
  late List<String> _photoUrls;
  late List<String> _interests;
  bool _isLoading = false;

  @override
  void initState() {
    super.initState();
    final u = widget.user;
    _nameCtrl = TextEditingController(text: u.name);
    _bioCtrl = TextEditingController(text: u.bio);
    _cityCtrl = TextEditingController(text: u.city);
    _goal = u.goal;
    _photoUrls = List.from(u.photoUrls);
    _interests = List.from(u.interests);
  }

  @override
  void dispose() {
    _nameCtrl.dispose();
    _bioCtrl.dispose();
    _cityCtrl.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    if (_nameCtrl.text.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Имя не может быть пустым')),
      );
      return;
    }

    setState(() => _isLoading = true);
    try {
      await _firestore.updateUser(widget.user.uid, {
        'name': _nameCtrl.text.trim(),
        'bio': _bioCtrl.text.trim(),
        'city': _cityCtrl.text.trim(),
        'goal': _goal.name,
        'photoUrls': _photoUrls,
        'interests': _interests,
      });

      if (mounted) {
        Navigator.pop(context);
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Профиль обновлён'),
            backgroundColor: AppColors.success,
          ),
        );
      }
    } catch (_) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(content: Text('Не удалось сохранить. Попробуйте ещё раз.')),
        );
      }
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  Future<void> _addPhoto() async {
    if (_photoUrls.length >= 6) return;
    final file = await _storage.pickImage();
    if (file == null) return;

    setState(() => _isLoading = true);
    try {
      final url = await _storage.uploadUserPhoto(widget.user.uid, file);
      setState(() => _photoUrls.add(url));
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  static const _interestOptions = [
    '🎵 Музыка', '🎬 Кино', '📚 Чтение', '🏋️ Спорт',
    '✈️ Путешествия', '🍕 Еда', '🎮 Игры', '🎨 Искусство',
    '🐕 Животные', '🌿 Природа', '💃 Танцы', '📸 Фото',
    '🧘 Йога', '🚴 Велоспорт', '🎸 Гитара', '♟️ Шахматы',
  ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Редактировать'),
        actions: [
          TextButton(
            onPressed: _isLoading ? null : _save,
            child: const Text(
              'Сохранить',
              style: TextStyle(
                color: AppColors.primary,
                fontWeight: FontWeight.w700,
                fontSize: 16,
              ),
            ),
          ),
        ],
      ),
      body: _isLoading
          ? const Center(
              child: CircularProgressIndicator(color: AppColors.primary))
          : SingleChildScrollView(
              padding: const EdgeInsets.all(20),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  // Photos
                  const _SectionTitle(title: 'Фотографии'),
                  const SizedBox(height: 12),
                  SizedBox(
                    height: 120,
                    child: ReorderableListView(
                      scrollDirection: Axis.horizontal,
                      onReorder: (old, newIdx) {
                        setState(() {
                          final item = _photoUrls.removeAt(old);
                          _photoUrls.insert(
                              newIdx > old ? newIdx - 1 : newIdx, item);
                        });
                      },
                      children: [
                        ..._photoUrls.asMap().entries.map(
                          (e) => Container(
                            key: ValueKey(e.key),
                            margin: const EdgeInsets.only(right: 8),
                            child: Stack(
                              children: [
                                ClipRRect(
                                  borderRadius: BorderRadius.circular(12),
                                  child: CachedNetworkImage(
                                    imageUrl: e.value,
                                    width: 90,
                                    height: 120,
                                    fit: BoxFit.cover,
                                  ),
                                ),
                                Positioned(
                                  top: 4,
                                  right: 4,
                                  child: GestureDetector(
                                    onTap: () => setState(
                                        () => _photoUrls.removeAt(e.key)),
                                    child: Container(
                                      width: 22,
                                      height: 22,
                                      decoration: const BoxDecoration(
                                        color: Colors.black54,
                                        shape: BoxShape.circle,
                                      ),
                                      child: const Icon(Icons.close_rounded,
                                          color: Colors.white, size: 14),
                                    ),
                                  ),
                                ),
                                if (e.key == 0)
                                  Positioned(
                                    bottom: 4,
                                    left: 4,
                                    child: Container(
                                      padding: const EdgeInsets.symmetric(
                                          horizontal: 5, vertical: 2),
                                      decoration: BoxDecoration(
                                        gradient: AppColors.primaryGradient,
                                        borderRadius: BorderRadius.circular(4),
                                      ),
                                      child: const Text(
                                        'Главная',
                                        style: TextStyle(
                                            color: Colors.white,
                                            fontSize: 9,
                                            fontWeight: FontWeight.w700),
                                      ),
                                    ),
                                  ),
                              ],
                            ),
                          ),
                        ),
                        if (_photoUrls.length < 6)
                          GestureDetector(
                            key: const ValueKey('add'),
                            onTap: _addPhoto,
                            child: Container(
                              width: 90,
                              height: 120,
                              margin: const EdgeInsets.only(right: 8),
                              decoration: BoxDecoration(
                                color: AppColors.surfaceElevated,
                                borderRadius: BorderRadius.circular(12),
                                border: Border.all(color: AppColors.divider),
                              ),
                              child: const Center(
                                child: Icon(
                                  Icons.add_photo_alternate_outlined,
                                  color: AppColors.textHint,
                                  size: 28,
                                ),
                              ),
                            ),
                          ),
                      ],
                    ),
                  ),

                  const SizedBox(height: 24),
                  const _SectionTitle(title: 'Основное'),
                  const SizedBox(height: 12),

                  LavaTextField(
                    label: 'Имя',
                    controller: _nameCtrl,
                    maxLength: 30,
                  ),
                  const SizedBox(height: 14),

                  LavaTextField(
                    label: 'Город',
                    controller: _cityCtrl,
                    prefixIcon: const Icon(Icons.location_city_rounded,
                        color: AppColors.textHint),
                  ),
                  const SizedBox(height: 14),

                  LavaTextField(
                    label: 'О себе',
                    controller: _bioCtrl,
                    maxLines: 4,
                    maxLength: 300,
                  ),

                  const SizedBox(height: 24),
                  const _SectionTitle(title: 'Цель знакомства'),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: DatingGoal.values.map((g) {
                      final sel = _goal == g;
                      return GestureDetector(
                        onTap: () => setState(() => _goal = g),
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 16, vertical: 10),
                          decoration: BoxDecoration(
                            color: sel
                                ? AppColors.primary.withOpacity(0.15)
                                : AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(
                              color: sel ? AppColors.primary : AppColors.divider,
                              width: sel ? 1.5 : 1,
                            ),
                          ),
                          child: Text(
                            g.label,
                            style: TextStyle(
                              color: sel
                                  ? AppColors.primary
                                  : AppColors.textSecondary,
                              fontWeight:
                                  sel ? FontWeight.w600 : FontWeight.w400,
                              fontSize: 14,
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),

                  const SizedBox(height: 24),
                  _SectionTitle(
                    title: 'Интересы (${_interests.length} выбрано)',
                  ),
                  const SizedBox(height: 12),
                  Wrap(
                    spacing: 10,
                    runSpacing: 10,
                    children: _interestOptions.map((interest) {
                      final sel = _interests.contains(interest);
                      return GestureDetector(
                        onTap: () {
                          setState(() {
                            if (sel) {
                              _interests.remove(interest);
                            } else if (_interests.length < 10) {
                              _interests.add(interest);
                            }
                          });
                        },
                        child: AnimatedContainer(
                          duration: const Duration(milliseconds: 200),
                          padding: const EdgeInsets.symmetric(
                              horizontal: 16, vertical: 10),
                          decoration: BoxDecoration(
                            color: sel
                                ? AppColors.primary.withOpacity(0.15)
                                : AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(24),
                            border: Border.all(
                              color: sel ? AppColors.primary : AppColors.divider,
                              width: sel ? 1.5 : 1,
                            ),
                          ),
                          child: Text(
                            interest,
                            style: TextStyle(
                              color: sel
                                  ? AppColors.primary
                                  : AppColors.textSecondary,
                              fontWeight:
                                  sel ? FontWeight.w600 : FontWeight.w400,
                            ),
                          ),
                        ),
                      );
                    }).toList(),
                  ),

                  const SizedBox(height: 32),
                  GradientButton(
                    text: 'Сохранить изменения',
                    isLoading: _isLoading,
                    onPressed: _save,
                  ),
                  const SizedBox(height: 40),
                ],
              ),
            ),
    );
  }
}

class _SectionTitle extends StatelessWidget {
  final String title;
  const _SectionTitle({required this.title});

  @override
  Widget build(BuildContext context) {
    return Text(
      title,
      style: const TextStyle(
        color: AppColors.textSecondary,
        fontSize: 13,
        fontWeight: FontWeight.w600,
        letterSpacing: 0.5,
      ),
    );
  }
}
