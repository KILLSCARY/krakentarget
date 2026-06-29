import 'package:cloud_firestore/cloud_firestore.dart';

enum MessageType { text, image, date, system }

class MessageModel {
  final String id;
  final String matchId;
  final String senderId;
  final String text;
  final MessageType type;
  final DateTime sentAt;
  final bool isRead;
  final String? imageUrl;
  final Map<String, dynamic>? dateProposal;

  const MessageModel({
    required this.id,
    required this.matchId,
    required this.senderId,
    required this.text,
    this.type = MessageType.text,
    required this.sentAt,
    this.isRead = false,
    this.imageUrl,
    this.dateProposal,
  });

  factory MessageModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return MessageModel(
      id: doc.id,
      matchId: data['matchId'] ?? '',
      senderId: data['senderId'] ?? '',
      text: data['text'] ?? '',
      type: MessageType.values.firstWhere(
        (t) => t.name == (data['type'] ?? 'text'),
        orElse: () => MessageType.text,
      ),
      sentAt: (data['sentAt'] as Timestamp).toDate(),
      isRead: data['isRead'] ?? false,
      imageUrl: data['imageUrl'],
      dateProposal: data['dateProposal'],
    );
  }

  Map<String, dynamic> toFirestore() => {
        'matchId': matchId,
        'senderId': senderId,
        'text': text,
        'type': type.name,
        'sentAt': Timestamp.fromDate(sentAt),
        'isRead': isRead,
        'imageUrl': imageUrl,
        'dateProposal': dateProposal,
      };

  bool get isMine => false;
}
