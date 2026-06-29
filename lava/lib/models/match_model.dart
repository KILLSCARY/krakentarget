import 'package:cloud_firestore/cloud_firestore.dart';

class LikeModel {
  final String id;
  final String fromUserId;
  final String toUserId;
  final bool isSuperLike;
  final DateTime createdAt;

  const LikeModel({
    required this.id,
    required this.fromUserId,
    required this.toUserId,
    this.isSuperLike = false,
    required this.createdAt,
  });

  factory LikeModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return LikeModel(
      id: doc.id,
      fromUserId: data['fromUserId'] ?? '',
      toUserId: data['toUserId'] ?? '',
      isSuperLike: data['isSuperLike'] ?? false,
      createdAt: (data['createdAt'] as Timestamp).toDate(),
    );
  }

  Map<String, dynamic> toFirestore() => {
        'fromUserId': fromUserId,
        'toUserId': toUserId,
        'isSuperLike': isSuperLike,
        'createdAt': Timestamp.fromDate(createdAt),
      };
}

class MatchModel {
  final String id;
  final String user1Id;
  final String user2Id;
  final DateTime matchedAt;
  final String? lastMessage;
  final DateTime? lastMessageAt;
  final String? lastMessageSenderId;
  final int unreadCount;

  const MatchModel({
    required this.id,
    required this.user1Id,
    required this.user2Id,
    required this.matchedAt,
    this.lastMessage,
    this.lastMessageAt,
    this.lastMessageSenderId,
    this.unreadCount = 0,
  });

  factory MatchModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return MatchModel(
      id: doc.id,
      user1Id: data['user1Id'] ?? '',
      user2Id: data['user2Id'] ?? '',
      matchedAt: (data['matchedAt'] as Timestamp).toDate(),
      lastMessage: data['lastMessage'],
      lastMessageAt: data['lastMessageAt'] != null
          ? (data['lastMessageAt'] as Timestamp).toDate()
          : null,
      lastMessageSenderId: data['lastMessageSenderId'],
      unreadCount: data['unreadCount'] ?? 0,
    );
  }

  Map<String, dynamic> toFirestore() => {
        'user1Id': user1Id,
        'user2Id': user2Id,
        'matchedAt': Timestamp.fromDate(matchedAt),
        'lastMessage': lastMessage,
        'lastMessageAt':
            lastMessageAt != null ? Timestamp.fromDate(lastMessageAt!) : null,
        'lastMessageSenderId': lastMessageSenderId,
        'unreadCount': unreadCount,
      };

  String otherUserId(String myId) => user1Id == myId ? user2Id : user1Id;
}
