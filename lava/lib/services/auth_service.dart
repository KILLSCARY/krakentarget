import 'package:firebase_auth/firebase_auth.dart';
import 'package:cloud_firestore/cloud_firestore.dart';

class AuthException implements Exception {
  final String message;
  const AuthException(this.message);

  @override
  String toString() => message;
}

class AuthService {
  final FirebaseAuth _auth = FirebaseAuth.instance;
  final FirebaseFirestore _firestore = FirebaseFirestore.instance;

  User? get currentUser => _auth.currentUser;
  Stream<User?> get authStateChanges => _auth.authStateChanges();

  Future<UserCredential> register({
    required String email,
    required String password,
    required String name,
  }) async {
    try {
      final credential = await _auth.createUserWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
      await credential.user?.updateDisplayName(name.trim());
      return credential;
    } on FirebaseAuthException catch (e) {
      throw AuthException(_mapFirebaseError(e.code));
    }
  }

  Future<UserCredential> login({
    required String email,
    required String password,
  }) async {
    try {
      return await _auth.signInWithEmailAndPassword(
        email: email.trim(),
        password: password,
      );
    } on FirebaseAuthException catch (e) {
      throw AuthException(_mapFirebaseError(e.code));
    }
  }

  Future<void> logout() async {
    await _firestore
        .collection('users')
        .doc(_auth.currentUser?.uid)
        .update({'isOnline': false, 'lastSeen': FieldValue.serverTimestamp()});
    await _auth.signOut();
  }

  Future<void> sendPasswordReset(String email) async {
    try {
      await _auth.sendPasswordResetEmail(email: email.trim());
    } on FirebaseAuthException catch (e) {
      throw AuthException(_mapFirebaseError(e.code));
    }
  }

  Future<void> deleteAccount() async {
    try {
      final uid = _auth.currentUser?.uid;
      if (uid != null) {
        await _firestore.collection('users').doc(uid).delete();
      }
      await _auth.currentUser?.delete();
    } on FirebaseAuthException catch (e) {
      throw AuthException(_mapFirebaseError(e.code));
    }
  }

  String _mapFirebaseError(String code) {
    switch (code) {
      case 'email-already-in-use':
        return 'Этот Email уже используется. Войдите в существующий аккаунт.';
      case 'invalid-email':
        return 'Неверный формат Email-адреса.';
      case 'weak-password':
        return 'Пароль слишком простой. Минимум 8 символов.';
      case 'user-not-found':
        return 'Пользователь с таким Email не найден.';
      case 'wrong-password':
        return 'Неверный пароль. Попробуйте снова.';
      case 'user-disabled':
        return 'Ваш аккаунт заблокирован. Обратитесь в поддержку.';
      case 'too-many-requests':
        return 'Слишком много попыток. Подождите несколько минут.';
      case 'network-request-failed':
        return 'Нет подключения к интернету. Проверьте связь.';
      case 'requires-recent-login':
        return 'Для этого действия нужно войти заново.';
      default:
        return 'Что-то пошло не так. Попробуйте ещё раз.';
    }
  }
}
