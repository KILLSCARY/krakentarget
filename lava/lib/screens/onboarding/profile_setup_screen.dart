import 'dart:io';
import 'package:flutter/material.dart';
import 'package:flutter_animate/flutter_animate.dart';
import '../../theme/app_theme.dart';
import '../../components/gradient_button.dart';
import '../../components/lava_text_field.dart';
import '../../models/user_model.dart';
import '../../services/firestore_service.dart';
import '../../services/storage_service.dart';

class ProfileSetupScreen extends StatefulWidget {
  final String uid;
  final String name;

  const ProfileSetupScreen({
    super.key,
    required this.uid,
    required this.name,
  });

  @override
  State<ProfileSetupScreen> createState() => _ProfileSetupScreenState();
}

class _ProfileSetupScreenState extends State<ProfileSetupScreen> {
  final _firestoreService = FirestoreService();
  final _storageService = StorageService();

  int _step = 0;
  bool _isLoading = false;

  // Step 0: Basic info
  int _age = 22;
  String _gender = '';
  String _lookingFor = '';

  // Step 1: About
  final _cityCtrl = TextEditingController();
  final _bioCtrl = TextEditingController();
  DatingGoal _goal = DatingGoal.dating;

  // Step 2: Interests
  final List<String> _selectedInterests = [];
  static const _interestOptions = [
    '🎵 Музыка', '🎬 Кино', '📚 Чтение', '🏋️ Спорт',
    '✈️ Путешествия', '🍕 Еда', '🎮 Игры', '🎨 Искусство',
    '🐕 Животные', '🌿 Природа', '💃 Танцы', '📸 Фото',
    '🧘 Йога', '🚴 Велоспорт', '🎸 Гитара', '♟️ Шахматы',
  ];

  // Step 3: Photos
  final List<File> _photos = [];

  @override
  void dispose() {
    _cityCtrl.dispose();
    _bioCtrl.dispose();
    super.dispose();
  }

  Future<void> _finish() async {
    if (_photos.isEmpty) {
      _showError('Добавьте хотя бы одну фотографию');
      return;
    }

    setState(() => _isLoading = true);
    try {
      final photoUrls = await _storageService.uploadMultiplePhotos(
        widget.uid,
        _photos,
      );

      final user = UserModel(
        uid: widget.uid,
        email: '',
        name: widget.name,
        age: _age,
        gender: _gender,
        lookingFor: _lookingFor,
        city: _cityCtrl.text.trim(),
        bio: _bioCtrl.text.trim(),
        photoUrls: photoUrls,
        interests: _selectedInterests,
        goal: _goal,
        createdAt: DateTime.now(),
      );

      await _firestoreService.createUser(user);
      if (!mounted) return;
      Navigator.pushReplacementNamed(context, '/home');
    } catch (e) {
      if (mounted) _showError('Ошибка сохранения профиля. Попробуйте ещё раз.');
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _showError(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(content: Text(msg)),
    );
  }

  bool get _canProceed {
    switch (_step) {
      case 0:
        return _gender.isNotEmpty && _lookingFor.isNotEmpty;
      case 1:
        return _cityCtrl.text.trim().isNotEmpty && _bioCtrl.text.trim().length >= 20;
      case 2:
        return _selectedInterests.length >= 3;
      case 3:
        return _photos.isNotEmpty;
      default:
        return false;
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: SafeArea(
        child: Column(
          children: [
            // Progress
            Padding(
              padding: const EdgeInsets.fromLTRB(24, 20, 24, 0),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: List.generate(
                      4,
                      (i) => Expanded(
                        child: Container(
                          margin: const EdgeInsets.only(right: 6),
                          height: 4,
                          decoration: BoxDecoration(
                            color: i <= _step
                                ? AppColors.primary
                                : AppColors.divider,
                            borderRadius: BorderRadius.circular(2),
                          ),
                        ),
                      ),
                    ),
                  ),
                  const SizedBox(height: 16),
                  Text(
                    'Шаг ${_step + 1} из 4',
                    style: const TextStyle(
                      color: AppColors.textHint,
                      fontSize: 13,
                    ),
                  ),
                ],
              ),
            ),

            // Content
            Expanded(
              child: AnimatedSwitcher(
                duration: const Duration(milliseconds: 300),
                transitionBuilder: (child, animation) => SlideTransition(
                  position: Tween<Offset>(
                    begin: const Offset(0.3, 0),
                    end: Offset.zero,
                  ).animate(animation),
                  child: FadeTransition(opacity: animation, child: child),
                ),
                child: KeyedSubtree(
                  key: ValueKey(_step),
                  child: _buildStep(),
                ),
              ),
            ),

            // Navigation
            Padding(
              padding: const EdgeInsets.all(24),
              child: Row(
                children: [
                  if (_step > 0)
                    Padding(
                      padding: const EdgeInsets.only(right: 12),
                      child: GestureDetector(
                        onTap: () => setState(() => _step--),
                        child: Container(
                          width: 56,
                          height: 56,
                          decoration: BoxDecoration(
                            color: AppColors.surfaceElevated,
                            borderRadius: BorderRadius.circular(16),
                            border: Border.all(color: AppColors.divider),
                          ),
                          child: const Icon(
                            Icons.arrow_back_ios_rounded,
                            color: AppColors.textPrimary,
                            size: 20,
                          ),
                        ),
                      ),
                    ),
                  Expanded(
                    child: GradientButton(
                      text: _step == 3 ? 'Завершить' : 'Далее',
                      isLoading: _isLoading,
                      onPressed: _canProceed
                          ? () {
                              if (_step < 3) {
                                setState(() => _step++);
                              } else {
                                _finish();
                              }
                            }
                          : null,
                    ),
                  ),
                ],
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildStep() {
    switch (_step) {
      case 0:
        return _buildBasicStep();
      case 1:
        return _buildAboutStep();
      case 2:
        return _buildInterestsStep();
      case 3:
        return _buildPhotosStep();
      default:
        return const SizedBox();
    }
  }

  Widget _buildBasicStep() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Text(
            'Привет, ${widget.name}! 👋',
            style: const TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w800,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Расскажите немного о себе',
            style: TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 32),

          const Text(
            'Ваш возраст',
            style: TextStyle(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              IconButton(
                onPressed: _age > 18 ? () => setState(() => _age--) : null,
                icon: const Icon(Icons.remove_circle_outline_rounded),
                color: AppColors.primary,
                iconSize: 32,
              ),
              const SizedBox(width: 16),
              Text(
                '$_age',
                style: const TextStyle(
                  fontSize: 42,
                  fontWeight: FontWeight.w800,
                  color: AppColors.textPrimary,
                ),
              ),
              const SizedBox(width: 16),
              IconButton(
                onPressed: _age < 80 ? () => setState(() => _age++) : null,
                icon: const Icon(Icons.add_circle_outline_rounded),
                color: AppColors.primary,
                iconSize: 32,
              ),
            ],
          ),

          const SizedBox(height: 28),
          const Text(
            'Ваш пол',
            style: TextStyle(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _GenderChip(
                label: 'Мужчина',
                icon: '👨',
                selected: _gender == 'male',
                onTap: () => setState(() => _gender = 'male'),
              ),
              const SizedBox(width: 12),
              _GenderChip(
                label: 'Женщина',
                icon: '👩',
                selected: _gender == 'female',
                onTap: () => setState(() => _gender = 'female'),
              ),
            ],
          ),

          const SizedBox(height: 28),
          const Text(
            'Кого вы ищете',
            style: TextStyle(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 12),
          Row(
            children: [
              _GenderChip(
                label: 'Мужчину',
                icon: '👨',
                selected: _lookingFor == 'male',
                onTap: () => setState(() => _lookingFor = 'male'),
              ),
              const SizedBox(width: 12),
              _GenderChip(
                label: 'Женщину',
                icon: '👩',
                selected: _lookingFor == 'female',
                onTap: () => setState(() => _lookingFor = 'female'),
              ),
            ],
          ),
        ],
      ),
    );
  }

  Widget _buildAboutStep() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'О вас',
            style: TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w800,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Заполните профиль, чтобы нравиться больше',
            style: TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 32),

          LavaTextField(
            label: 'Город',
            hint: 'Москва, Санкт-Петербург...',
            controller: _cityCtrl,
            prefixIcon: const Icon(Icons.location_city_rounded,
                color: AppColors.textHint),
            onChanged: (_) => setState(() {}),
          ),
          const SizedBox(height: 16),

          LavaTextField(
            label: 'О себе',
            hint: 'Расскажите что-нибудь интересное о себе...',
            controller: _bioCtrl,
            maxLines: 4,
            maxLength: 300,
            onChanged: (_) => setState(() {}),
            validator: (v) {
              if (v == null || v.trim().length < 20) {
                return 'Минимум 20 символов';
              }
              return null;
            },
          ),
          const SizedBox(height: 24),

          const Text(
            'Цель знакомства',
            style: TextStyle(
              color: AppColors.textSecondary,
              fontWeight: FontWeight.w600,
            ),
          ),
          const SizedBox(height: 12),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: DatingGoal.values.map((g) {
              final selected = _goal == g;
              return GestureDetector(
                onTap: () => setState(() => _goal = g),
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(
                      horizontal: 16, vertical: 10),
                  decoration: BoxDecoration(
                    color: selected
                        ? AppColors.primary.withOpacity(0.15)
                        : AppColors.surfaceElevated,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: selected ? AppColors.primary : AppColors.divider,
                      width: selected ? 1.5 : 1,
                    ),
                  ),
                  child: Text(
                    g.label,
                    style: TextStyle(
                      color: selected
                          ? AppColors.primary
                          : AppColors.textSecondary,
                      fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
                      fontSize: 14,
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildInterestsStep() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Ваши интересы',
            style: TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w800,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          Text(
            'Выберите не менее 3 (${_selectedInterests.length} выбрано)',
            style: const TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 24),
          Wrap(
            spacing: 10,
            runSpacing: 10,
            children: _interestOptions.map((interest) {
              final selected = _selectedInterests.contains(interest);
              return GestureDetector(
                onTap: () {
                  setState(() {
                    if (selected) {
                      _selectedInterests.remove(interest);
                    } else if (_selectedInterests.length < 10) {
                      _selectedInterests.add(interest);
                    }
                  });
                },
                child: AnimatedContainer(
                  duration: const Duration(milliseconds: 200),
                  padding: const EdgeInsets.symmetric(
                      horizontal: 16, vertical: 10),
                  decoration: BoxDecoration(
                    color: selected
                        ? AppColors.primary.withOpacity(0.15)
                        : AppColors.surfaceElevated,
                    borderRadius: BorderRadius.circular(24),
                    border: Border.all(
                      color: selected ? AppColors.primary : AppColors.divider,
                      width: selected ? 1.5 : 1,
                    ),
                  ),
                  child: Text(
                    interest,
                    style: TextStyle(
                      color: selected
                          ? AppColors.primary
                          : AppColors.textSecondary,
                      fontWeight: selected ? FontWeight.w600 : FontWeight.w400,
                    ),
                  ),
                ),
              );
            }).toList(),
          ),
        ],
      ),
    );
  }

  Widget _buildPhotosStep() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Ваши фотографии',
            style: TextStyle(
              fontSize: 26,
              fontWeight: FontWeight.w800,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Добавьте от 1 до 6 фотографий. Первая — главная',
            style: TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 24),

          GridView.builder(
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            gridDelegate: const SliverGridDelegateWithFixedCrossAxisCount(
              crossAxisCount: 3,
              crossAxisSpacing: 10,
              mainAxisSpacing: 10,
              childAspectRatio: 0.75,
            ),
            itemCount: 6,
            itemBuilder: (context, i) {
              if (i < _photos.length) {
                return _PhotoTile(
                  file: _photos[i],
                  isFirst: i == 0,
                  onDelete: () => setState(() => _photos.removeAt(i)),
                );
              }
              return _AddPhotoTile(
                onTap: i == _photos.length
                    ? () async {
                        final file = await _storageService.pickImage();
                        if (file != null) {
                          setState(() => _photos.add(file));
                        }
                      }
                    : null,
              );
            },
          ),

          if (_photos.isEmpty) ...[
            const SizedBox(height: 24),
            Container(
              padding: const EdgeInsets.all(16),
              decoration: BoxDecoration(
                color: AppColors.primary.withOpacity(0.1),
                borderRadius: BorderRadius.circular(12),
                border: Border.all(
                  color: AppColors.primary.withOpacity(0.3),
                ),
              ),
              child: const Row(
                children: [
                  Icon(Icons.info_outline_rounded,
                      color: AppColors.primary, size: 20),
                  SizedBox(width: 10),
                  Expanded(
                    child: Text(
                      'Профили с фото получают в 9 раз больше лайков',
                      style: TextStyle(
                        color: AppColors.primary,
                        fontSize: 13,
                      ),
                    ),
                  ),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }
}

class _GenderChip extends StatelessWidget {
  final String label;
  final String icon;
  final bool selected;
  final VoidCallback onTap;

  const _GenderChip({
    required this.label,
    required this.icon,
    required this.selected,
    required this.onTap,
  });

  @override
  Widget build(BuildContext context) {
    return Expanded(
      child: GestureDetector(
        onTap: onTap,
        child: AnimatedContainer(
          duration: const Duration(milliseconds: 200),
          padding: const EdgeInsets.symmetric(vertical: 16),
          decoration: BoxDecoration(
            color: selected
                ? AppColors.primary.withOpacity(0.15)
                : AppColors.surfaceElevated,
            borderRadius: BorderRadius.circular(16),
            border: Border.all(
              color: selected ? AppColors.primary : AppColors.divider,
              width: selected ? 2 : 1,
            ),
          ),
          child: Column(
            children: [
              Text(icon, style: const TextStyle(fontSize: 28)),
              const SizedBox(height: 6),
              Text(
                label,
                style: TextStyle(
                  color: selected
                      ? AppColors.primary
                      : AppColors.textSecondary,
                  fontWeight: selected ? FontWeight.w700 : FontWeight.w400,
                ),
              ),
            ],
          ),
        ),
      ),
    );
  }
}

class _PhotoTile extends StatelessWidget {
  final File file;
  final bool isFirst;
  final VoidCallback onDelete;

  const _PhotoTile({
    required this.file,
    required this.isFirst,
    required this.onDelete,
  });

  @override
  Widget build(BuildContext context) {
    return Stack(
      fit: StackFit.expand,
      children: [
        ClipRRect(
          borderRadius: BorderRadius.circular(12),
          child: Image.file(file, fit: BoxFit.cover),
        ),
        if (isFirst)
          Positioned(
            bottom: 6,
            left: 6,
            child: Container(
              padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
              decoration: BoxDecoration(
                gradient: AppColors.primaryGradient,
                borderRadius: BorderRadius.circular(6),
              ),
              child: const Text(
                'Главная',
                style: TextStyle(
                  color: Colors.white,
                  fontSize: 10,
                  fontWeight: FontWeight.w600,
                ),
              ),
            ),
          ),
        Positioned(
          top: 4,
          right: 4,
          child: GestureDetector(
            onTap: onDelete,
            child: Container(
              width: 24,
              height: 24,
              decoration: const BoxDecoration(
                color: Colors.black54,
                shape: BoxShape.circle,
              ),
              child: const Icon(Icons.close_rounded,
                  color: Colors.white, size: 16),
            ),
          ),
        ),
      ],
    );
  }
}

class _AddPhotoTile extends StatelessWidget {
  final VoidCallback? onTap;

  const _AddPhotoTile({this.onTap});

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        decoration: BoxDecoration(
          color: AppColors.surfaceElevated,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(
            color: onTap != null ? AppColors.divider : Colors.transparent,
            style: onTap != null ? BorderStyle.solid : BorderStyle.none,
          ),
        ),
        child: onTap != null
            ? const Center(
                child: Icon(
                  Icons.add_photo_alternate_outlined,
                  color: AppColors.textHint,
                  size: 32,
                ),
              )
            : null,
      ),
    );
  }
}
