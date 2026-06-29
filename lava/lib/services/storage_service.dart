import 'dart:io';
import 'package:firebase_storage/firebase_storage.dart';
import 'package:image_picker/image_picker.dart';
import 'package:uuid/uuid.dart';

class StorageService {
  final FirebaseStorage _storage = FirebaseStorage.instance;
  final ImagePicker _picker = ImagePicker();
  static const _uuid = Uuid();

  Future<File?> pickImage({bool fromCamera = false}) async {
    final XFile? file = await _picker.pickImage(
      source: fromCamera ? ImageSource.camera : ImageSource.gallery,
      maxWidth: 1080,
      maxHeight: 1080,
      imageQuality: 85,
    );
    return file != null ? File(file.path) : null;
  }

  Future<String> uploadUserPhoto(String userId, File file) async {
    final ext = file.path.split('.').last;
    final fileName = '${_uuid.v4()}.$ext';
    final ref = _storage.ref('users/$userId/photos/$fileName');

    final task = await ref.putFile(
      file,
      SettableMetadata(contentType: 'image/$ext'),
    );
    return await task.ref.getDownloadURL();
  }

  Future<void> deleteUserPhoto(String userId, String url) async {
    try {
      final ref = _storage.refFromURL(url);
      await ref.delete();
    } catch (_) {}
  }

  Future<List<String>> uploadMultiplePhotos(
    String userId,
    List<File> files,
  ) async {
    final urls = await Future.wait(
      files.map((f) => uploadUserPhoto(userId, f)),
    );
    return urls;
  }

  Future<String> uploadChatImage(
    String matchId,
    String senderId,
    File file,
  ) async {
    final ext = file.path.split('.').last;
    final fileName = '${_uuid.v4()}.$ext';
    final ref = _storage.ref('chats/$matchId/$fileName');

    final task = await ref.putFile(
      file,
      SettableMetadata(contentType: 'image/$ext'),
    );
    return await task.ref.getDownloadURL();
  }
}
