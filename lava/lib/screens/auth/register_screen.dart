import 'package:flutter/material.dart';
import 'package:flutter/gestures.dart';
import '../../theme/app_theme.dart';
import '../../components/gradient_button.dart';
import '../../components/lava_text_field.dart';
import '../../services/auth_service.dart';
import 'terms_screen.dart';

class RegisterScreen extends StatefulWidget {
  const RegisterScreen({super.key});

  @override
  State<RegisterScreen> createState() => _RegisterScreenState();
}

class _RegisterScreenState extends State<RegisterScreen> {
  final _formKey = GlobalKey<FormState>();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _passwordCtrl = TextEditingController();
  final _confirmCtrl = TextEditingController();
  final _authService = AuthService();

  bool _isLoading = false;
  bool _termsAccepted = false;
  bool _privacyAccepted = false;
  int _currentStep = 0; // 0 = form, 1 = terms

  @override
  void dispose() {
    _nameCtrl.dispose();
    _emailCtrl.dispose();
    _passwordCtrl.dispose();
    _confirmCtrl.dispose();
    super.dispose();
  }

  Future<void> _proceedToTerms() async {
    if (!_formKey.currentState!.validate()) return;
    setState(() => _currentStep = 1);
  }

  Future<void> _register() async {
    if (!_termsAccepted || !_privacyAccepted) {
      _showError('Примите пользовательское соглашение и политику конфиденциальности');
      return;
    }

    setState(() => _isLoading = true);
    try {
      final credential = await _authService.register(
        email: _emailCtrl.text,
        password: _passwordCtrl.text,
        name: _nameCtrl.text,
      );

      if (!mounted) return;
      Navigator.pushReplacementNamed(
        context,
        '/onboarding',
        arguments: {'uid': credential.user!.uid, 'name': _nameCtrl.text},
      );
    } on AuthException catch (e) {
      if (mounted) _showError(e.message);
    } finally {
      if (mounted) setState(() => _isLoading = false);
    }
  }

  void _showError(String msg) {
    ScaffoldMessenger.of(context).showSnackBar(
      SnackBar(
        content: Row(
          children: [
            const Icon(Icons.error_rounded, color: AppColors.error, size: 20),
            const SizedBox(width: 10),
            Expanded(child: Text(msg)),
          ],
        ),
        backgroundColor: AppColors.surfaceElevated,
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        leading: IconButton(
          icon: const Icon(Icons.arrow_back_ios_rounded),
          onPressed: () {
            if (_currentStep == 1) {
              setState(() => _currentStep = 0);
            } else {
              Navigator.pop(context);
            }
          },
        ),
        title: Text(_currentStep == 0 ? 'Создать аккаунт' : 'Соглашения'),
      ),
      body: SafeArea(
        child: AnimatedSwitcher(
          duration: const Duration(milliseconds: 300),
          child: _currentStep == 0
              ? _buildForm()
              : _buildTermsStep(),
        ),
      ),
    );
  }

  Widget _buildForm() {
    return SingleChildScrollView(
      key: const ValueKey(0),
      padding: const EdgeInsets.all(24),
      child: Form(
        key: _formKey,
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text(
              'Добро пожаловать',
              style: TextStyle(
                fontSize: 28,
                fontWeight: FontWeight.w800,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            const Text(
              'Заполните все поля для регистрации',
              style: TextStyle(color: AppColors.textSecondary),
            ),
            const SizedBox(height: 32),

            LavaTextField(
              label: 'Имя',
              hint: 'Как вас зовут?',
              controller: _nameCtrl,
              prefixIcon: const Icon(Icons.person_outline_rounded,
                  color: AppColors.textHint),
              validator: (v) {
                if (v == null || v.trim().isEmpty) return 'Введите ваше имя';
                if (v.trim().length < 2) return 'Имя слишком короткое';
                return null;
              },
              textInputAction: TextInputAction.next,
            ),
            const SizedBox(height: 16),

            LavaTextField(
              label: 'Email',
              hint: 'your@email.com',
              controller: _emailCtrl,
              keyboardType: TextInputType.emailAddress,
              prefixIcon: const Icon(Icons.email_outlined,
                  color: AppColors.textHint),
              validator: (v) {
                if (v == null || v.trim().isEmpty) return 'Введите Email';
                final re = RegExp(r'^[^\s@]+@[^\s@]+\.[^\s@]+$');
                if (!re.hasMatch(v.trim())) return 'Неверный формат Email';
                return null;
              },
              textInputAction: TextInputAction.next,
            ),
            const SizedBox(height: 16),

            LavaTextField(
              label: 'Пароль',
              hint: 'Минимум 8 символов',
              controller: _passwordCtrl,
              obscureText: true,
              prefixIcon: const Icon(Icons.lock_outline_rounded,
                  color: AppColors.textHint),
              validator: (v) {
                if (v == null || v.isEmpty) return 'Введите пароль';
                if (v.length < 8) return 'Пароль минимум 8 символов';
                return null;
              },
              textInputAction: TextInputAction.next,
            ),
            const SizedBox(height: 16),

            LavaTextField(
              label: 'Подтвердить пароль',
              hint: 'Повторите пароль',
              controller: _confirmCtrl,
              obscureText: true,
              prefixIcon: const Icon(Icons.lock_outline_rounded,
                  color: AppColors.textHint),
              validator: (v) {
                if (v == null || v.isEmpty) return 'Подтвердите пароль';
                if (v != _passwordCtrl.text) return 'Пароли не совпадают';
                return null;
              },
              textInputAction: TextInputAction.done,
              onSubmitted: (_) => _proceedToTerms(),
            ),
            const SizedBox(height: 32),

            GradientButton(
              text: 'Продолжить',
              onPressed: _proceedToTerms,
            ),

            const SizedBox(height: 20),
            Row(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Text(
                  'Уже есть аккаунт? ',
                  style: TextStyle(color: AppColors.textSecondary),
                ),
                GestureDetector(
                  onTap: () => Navigator.pushReplacementNamed(context, '/login'),
                  child: const Text(
                    'Войти',
                    style: TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                    ),
                  ),
                ),
              ],
            ),
          ],
        ),
      ),
    );
  }

  Widget _buildTermsStep() {
    return SingleChildScrollView(
      key: const ValueKey(1),
      padding: const EdgeInsets.all(24),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          const Text(
            'Прочитайте соглашения',
            style: TextStyle(
              fontSize: 24,
              fontWeight: FontWeight.w800,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 8),
          const Text(
            'Для использования LAVA необходимо принять следующие документы',
            style: TextStyle(color: AppColors.textSecondary),
          ),
          const SizedBox(height: 28),

          _TermsCard(
            title: 'Пользовательское соглашение',
            icon: Icons.description_outlined,
            accepted: _termsAccepted,
            onReadTap: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => const TermsScreen(isPrivacy: false),
              ),
            ),
            onAcceptChanged: (v) => setState(() => _termsAccepted = v ?? false),
          ),

          const SizedBox(height: 14),

          _TermsCard(
            title: 'Политика конфиденциальности',
            icon: Icons.privacy_tip_outlined,
            accepted: _privacyAccepted,
            onReadTap: () => Navigator.push(
              context,
              MaterialPageRoute(
                builder: (_) => const TermsScreen(isPrivacy: true),
              ),
            ),
            onAcceptChanged: (v) =>
                setState(() => _privacyAccepted = v ?? false),
          ),

          const SizedBox(height: 32),

          GradientButton(
            text: 'Создать аккаунт',
            isLoading: _isLoading,
            onPressed: (_termsAccepted && _privacyAccepted) ? _register : null,
          ),

          const SizedBox(height: 16),

          Text(
            'Принимая соглашения, вы подтверждаете, что вам исполнилось 18 лет',
            textAlign: TextAlign.center,
            style: TextStyle(
              fontSize: 12,
              color: Colors.white.withOpacity(0.35),
            ),
          ),
        ],
      ),
    );
  }
}

class _TermsCard extends StatelessWidget {
  final String title;
  final IconData icon;
  final bool accepted;
  final VoidCallback onReadTap;
  final ValueChanged<bool?> onAcceptChanged;

  const _TermsCard({
    required this.title,
    required this.icon,
    required this.accepted,
    required this.onReadTap,
    required this.onAcceptChanged,
  });

  @override
  Widget build(BuildContext context) {
    return Container(
      decoration: BoxDecoration(
        color: AppColors.surfaceElevated,
        borderRadius: BorderRadius.circular(16),
        border: Border.all(
          color: accepted ? AppColors.primary : AppColors.divider,
          width: accepted ? 1.5 : 1,
        ),
      ),
      child: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(16),
            child: Row(
              children: [
                Container(
                  width: 42,
                  height: 42,
                  decoration: BoxDecoration(
                    color: AppColors.primary.withOpacity(0.15),
                    borderRadius: BorderRadius.circular(10),
                  ),
                  child: Icon(icon, color: AppColors.primary, size: 22),
                ),
                const SizedBox(width: 14),
                Expanded(
                  child: Text(
                    title,
                    style: const TextStyle(
                      fontWeight: FontWeight.w600,
                      color: AppColors.textPrimary,
                      fontSize: 15,
                    ),
                  ),
                ),
                TextButton(
                  onPressed: onReadTap,
                  style: TextButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 12, vertical: 6),
                    minimumSize: Size.zero,
                  ),
                  child: const Text(
                    'Читать',
                    style: TextStyle(
                      color: AppColors.primary,
                      fontSize: 13,
                    ),
                  ),
                ),
              ],
            ),
          ),
          Divider(
            color: AppColors.divider,
            height: 1,
            indent: 16,
            endIndent: 16,
          ),
          CheckboxListTile(
            value: accepted,
            onChanged: onAcceptChanged,
            title: Text(
              'Я прочитал(а) и принимаю $title',
              style: const TextStyle(
                color: AppColors.textSecondary,
                fontSize: 13,
              ),
            ),
            activeColor: AppColors.primary,
            checkColor: Colors.white,
            controlAffinity: ListTileControlAffinity.leading,
            contentPadding: const EdgeInsets.symmetric(
              horizontal: 12,
              vertical: 4,
            ),
          ),
        ],
      ),
    );
  }
}
