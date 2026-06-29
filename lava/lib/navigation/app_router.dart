import 'package:flutter/material.dart';
import '../screens/auth/welcome_screen.dart';
import '../screens/auth/login_screen.dart';
import '../screens/auth/register_screen.dart';
import '../screens/auth/terms_screen.dart';
import '../screens/onboarding/profile_setup_screen.dart';
import '../screens/main/home_screen.dart';
import '../screens/main/premium_screen.dart';
import '../screens/chat/chat_detail_screen.dart';
import '../screens/profile/view_profile_screen.dart';
import '../screens/profile/edit_profile_screen.dart';
import '../models/user_model.dart';
import '../models/match_model.dart';

class AppRouter {
  static Route<dynamic> generateRoute(RouteSettings settings) {
    switch (settings.name) {
      case '/':
        return _slide(const WelcomeScreen());

      case '/login':
        return _slide(const LoginScreen());

      case '/register':
        return _slide(const RegisterScreen());

      case '/terms':
        final isPrivacy = settings.arguments as bool? ?? false;
        return _slide(TermsScreen(isPrivacy: isPrivacy));

      case '/onboarding':
        final args = settings.arguments as Map<String, dynamic>;
        return _slide(ProfileSetupScreen(
          uid: args['uid'] as String,
          name: args['name'] as String,
        ));

      case '/home':
        final idx = settings.arguments as int? ?? 0;
        return _fade(HomeScreen(initialIndex: idx));

      case '/premium':
        return _slide(const PremiumScreen());

      case '/profile/view':
        final user = settings.arguments as UserModel;
        return _slide(ViewProfileScreen(user: user));

      case '/profile/edit':
        final user = settings.arguments as UserModel;
        return _slide(EditProfileScreen(user: user));

      case '/chat':
        final args = settings.arguments as Map<String, dynamic>;
        return _slide(ChatDetailScreen(
          match: args['match'] as MatchModel,
          otherUser: args['otherUser'] as UserModel,
        ));

      default:
        return MaterialPageRoute(
          builder: (_) => Scaffold(
            body: Center(
              child: Text(
                'Страница не найдена: ${settings.name}',
                style: const TextStyle(color: Colors.white),
              ),
            ),
          ),
        );
    }
  }

  static Route<dynamic> _slide(Widget page) {
    return PageRouteBuilder(
      pageBuilder: (_, __, ___) => page,
      transitionsBuilder: (_, animation, __, child) {
        return SlideTransition(
          position: Tween<Offset>(
            begin: const Offset(1, 0),
            end: Offset.zero,
          ).animate(CurvedAnimation(
            parent: animation,
            curve: Curves.easeOutCubic,
          )),
          child: child,
        );
      },
      transitionDuration: const Duration(milliseconds: 300),
    );
  }

  static Route<dynamic> _fade(Widget page) {
    return PageRouteBuilder(
      pageBuilder: (_, __, ___) => page,
      transitionsBuilder: (_, animation, __, child) {
        return FadeTransition(opacity: animation, child: child);
      },
      transitionDuration: const Duration(milliseconds: 400),
    );
  }
}
