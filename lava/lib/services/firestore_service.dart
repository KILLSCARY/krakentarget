import 'package:cloud_firestore/cloud_firestore.dart';
import '../models/user_model.dart';
import '../models/match_model.dart';
import '../models/message_model.dart';

class FirestoreService {
  final FirebaseFirestore _db = FirebaseFirestore.instance;

  // ── Users ───────────────────────────────────────────────────────────

  Future<void> createUser(UserModel user) async {
    await _db.collection('users').doc(user.uid).set(user.toFirestore());
  }

  Future<void> updateUser(String uid, Map<String, dynamic> data) async {
    await _db.collection('users').doc(uid).update(data);
  }

  Future<UserModel?> getUser(String uid) async {
    final doc = await _db.collection('users').doc(uid).get();
    if (!doc.exists) return null;
    return UserModel.fromFirestore(doc);
  }

  Stream<UserModel?> watchUser(String uid) {
    return _db.collection('users').doc(uid).snapshots().map(
          (doc) => doc.exists ? UserModel.fromFirestore(doc) : null,
        );
  }

  Future<void> setOnline(String uid, bool isOnline) async {
    await _db.collection('users').doc(uid).update({
      'isOnline': isOnline,
      'lastSeen': FieldValue.serverTimestamp(),
    });
  }

  // ── Discovery ────────────────────────────────────────────────────────

  Future<List<UserModel>> getDiscoverProfiles({
    required String currentUserId,
    required String lookingFor,
    int limit = 20,
  }) async {
    final seenIds = await _getSeenUserIds(currentUserId);
    seenIds.add(currentUserId);

    Query query = _db
        .collection('users')
        .where('gender', isEqualTo: lookingFor)
        .limit(limit + seenIds.length);

    final snapshot = await query.get();
    final users = snapshot.docs
        .map((doc) => UserModel.fromFirestore(doc))
        .where((u) => !seenIds.contains(u.uid))
        .take(limit)
        .toList();

    // Sort boosted users first
    users.sort((a, b) {
      if (a.isBoostActive && !b.isBoostActive) return -1;
      if (!a.isBoostActive && b.isBoostActive) return 1;
      return 0;
    });

    return users;
  }

  Future<Set<String>> _getSeenUserIds(String uid) async {
    final likes = await _db
        .collection('likes')
        .where('fromUserId', isEqualTo: uid)
        .get();
    return likes.docs.map((d) => d['toUserId'] as String).toSet();
  }

  // ── Likes ────────────────────────────────────────────────────────────

  Future<bool> likeUser({
    required String fromUserId,
    required String toUserId,
    bool isSuperLike = false,
  }) async {
    final like = LikeModel(
      id: '${fromUserId}_$toUserId',
      fromUserId: fromUserId,
      toUserId: toUserId,
      isSuperLike: isSuperLike,
      createdAt: DateTime.now(),
    );
    await _db.collection('likes').doc(like.id).set(like.toFirestore());

    // Check mutual like
    final mutualDoc = await _db
        .collection('likes')
        .doc('${toUserId}_$fromUserId')
        .get();

    if (mutualDoc.exists) {
      await _createMatch(fromUserId, toUserId);
      return true; // it's a match!
    }
    return false;
  }

  Future<void> passUser({
    required String fromUserId,
    required String toUserId,
  }) async {
    await _db.collection('passes').doc('${fromUserId}_$toUserId').set({
      'fromUserId': fromUserId,
      'toUserId': toUserId,
      'createdAt': FieldValue.serverTimestamp(),
    });
  }

  Future<List<UserModel>> getUsersWhoLikedMe(String uid) async {
    final snapshot = await _db
        .collection('likes')
        .where('toUserId', isEqualTo: uid)
        .orderBy('createdAt', descending: true)
        .get();

    final likerIds = snapshot.docs.map((d) => d['fromUserId'] as String).toList();
    if (likerIds.isEmpty) return [];

    final users = await Future.wait(likerIds.map((id) => getUser(id)));
    return users.whereType<UserModel>().toList();
  }

  Future<List<UserModel>> getUsersILiked(String uid) async {
    final snapshot = await _db
        .collection('likes')
        .where('fromUserId', isEqualTo: uid)
        .orderBy('createdAt', descending: true)
        .get();

    final likedIds = snapshot.docs.map((d) => d['toUserId'] as String).toList();
    if (likedIds.isEmpty) return [];

    final users = await Future.wait(likedIds.map((id) => getUser(id)));
    return users.whereType<UserModel>().toList();
  }

  // ── Matches ───────────────────────────────────────────────────────────

  Future<void> _createMatch(String user1Id, String user2Id) async {
    final matchId = [user1Id, user2Id]..sort();
    final id = '${matchId[0]}_${matchId[1]}';

    final exists = await _db.collection('matches').doc(id).get();
    if (exists.exists) return;

    final match = MatchModel(
      id: id,
      user1Id: user1Id,
      user2Id: user2Id,
      matchedAt: DateTime.now(),
    );
    await _db.collection('matches').doc(id).set(match.toFirestore());
  }

  Stream<List<MatchModel>> watchMatches(String uid) {
    return _db
        .collection('matches')
        .where(Filter.or(
          Filter('user1Id', isEqualTo: uid),
          Filter('user2Id', isEqualTo: uid),
        ))
        .orderBy('lastMessageAt', descending: true)
        .snapshots()
        .map((s) => s.docs.map((d) => MatchModel.fromFirestore(d)).toList());
  }

  // ── Messages ──────────────────────────────────────────────────────────

  Future<void> sendMessage(MessageModel message) async {
    final ref = _db
        .collection('matches')
        .doc(message.matchId)
        .collection('messages')
        .doc();

    final batch = _db.batch();
    batch.set(ref, message.toFirestore());
    batch.update(_db.collection('matches').doc(message.matchId), {
      'lastMessage': message.text,
      'lastMessageAt': FieldValue.serverTimestamp(),
      'lastMessageSenderId': message.senderId,
    });
    await batch.commit();
  }

  Stream<List<MessageModel>> watchMessages(String matchId) {
    return _db
        .collection('matches')
        .doc(matchId)
        .collection('messages')
        .orderBy('sentAt', descending: false)
        .snapshots()
        .map((s) => s.docs.map((d) => MessageModel.fromFirestore(d)).toList());
  }

  Future<void> markMessagesRead(String matchId, String myUserId) async {
    final unread = await _db
        .collection('matches')
        .doc(matchId)
        .collection('messages')
        .where('senderId', isNotEqualTo: myUserId)
        .where('isRead', isEqualTo: false)
        .get();

    final batch = _db.batch();
    for (final doc in unread.docs) {
      batch.update(doc.reference, {'isRead': true});
    }
    await batch.commit();
  }

  // ── Reports / Blocks ──────────────────────────────────────────────────

  Future<void> reportUser({
    required String reporterId,
    required String reportedId,
    required String reason,
  }) async {
    await _db.collection('reports').add({
      'reporterId': reporterId,
      'reportedId': reportedId,
      'reason': reason,
      'createdAt': FieldValue.serverTimestamp(),
      'status': 'pending',
    });
  }

  Future<void> blockUser({
    required String blockerId,
    required String blockedId,
  }) async {
    await _db.collection('blocks').doc('${blockerId}_$blockedId').set({
      'blockerId': blockerId,
      'blockedId': blockedId,
      'createdAt': FieldValue.serverTimestamp(),
    });
  }
}
