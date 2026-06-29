import 'package:cloud_firestore/cloud_firestore.dart';

enum DatingGoal {
  serious('Серьёзные отношения'),
  casual('Лёгкое общение'),
  friendship('Дружба'),
  dating('Свидания'),
  marriage('Брак');

  const DatingGoal(this.label);
  final String label;
}

class UserModel {
  final String uid;
  final String email;
  final String name;
  final int age;
  final String gender;
  final String lookingFor;
  final String city;
  final String bio;
  final List<String> photoUrls;
  final List<String> interests;
  final DatingGoal goal;
  final double? latitude;
  final double? longitude;
  final bool isPremium;
  final bool isBoostActive;
  final DateTime? boostExpiresAt;
  final DateTime createdAt;
  final DateTime? lastSeen;
  final bool isVerified;
  final bool isOnline;

  const UserModel({
    required this.uid,
    required this.email,
    required this.name,
    required this.age,
    required this.gender,
    required this.lookingFor,
    required this.city,
    required this.bio,
    required this.photoUrls,
    required this.interests,
    required this.goal,
    this.latitude,
    this.longitude,
    this.isPremium = false,
    this.isBoostActive = false,
    this.boostExpiresAt,
    required this.createdAt,
    this.lastSeen,
    this.isVerified = false,
    this.isOnline = false,
  });

  factory UserModel.fromFirestore(DocumentSnapshot doc) {
    final data = doc.data() as Map<String, dynamic>;
    return UserModel(
      uid: doc.id,
      email: data['email'] ?? '',
      name: data['name'] ?? '',
      age: data['age'] ?? 18,
      gender: data['gender'] ?? '',
      lookingFor: data['lookingFor'] ?? '',
      city: data['city'] ?? '',
      bio: data['bio'] ?? '',
      photoUrls: List<String>.from(data['photoUrls'] ?? []),
      interests: List<String>.from(data['interests'] ?? []),
      goal: DatingGoal.values.firstWhere(
        (g) => g.name == (data['goal'] ?? 'dating'),
        orElse: () => DatingGoal.dating,
      ),
      latitude: data['latitude']?.toDouble(),
      longitude: data['longitude']?.toDouble(),
      isPremium: data['isPremium'] ?? false,
      isBoostActive: data['isBoostActive'] ?? false,
      boostExpiresAt: data['boostExpiresAt'] != null
          ? (data['boostExpiresAt'] as Timestamp).toDate()
          : null,
      createdAt: data['createdAt'] != null
          ? (data['createdAt'] as Timestamp).toDate()
          : DateTime.now(),
      lastSeen: data['lastSeen'] != null
          ? (data['lastSeen'] as Timestamp).toDate()
          : null,
      isVerified: data['isVerified'] ?? false,
      isOnline: data['isOnline'] ?? false,
    );
  }

  Map<String, dynamic> toFirestore() {
    return {
      'email': email,
      'name': name,
      'age': age,
      'gender': gender,
      'lookingFor': lookingFor,
      'city': city,
      'bio': bio,
      'photoUrls': photoUrls,
      'interests': interests,
      'goal': goal.name,
      'latitude': latitude,
      'longitude': longitude,
      'isPremium': isPremium,
      'isBoostActive': isBoostActive,
      'boostExpiresAt': boostExpiresAt != null
          ? Timestamp.fromDate(boostExpiresAt!)
          : null,
      'createdAt': Timestamp.fromDate(createdAt),
      'lastSeen': lastSeen != null ? Timestamp.fromDate(lastSeen!) : null,
      'isVerified': isVerified,
      'isOnline': isOnline,
    };
  }

  UserModel copyWith({
    String? name,
    int? age,
    String? gender,
    String? lookingFor,
    String? city,
    String? bio,
    List<String>? photoUrls,
    List<String>? interests,
    DatingGoal? goal,
    double? latitude,
    double? longitude,
    bool? isPremium,
    bool? isBoostActive,
    DateTime? boostExpiresAt,
    bool? isVerified,
    bool? isOnline,
    DateTime? lastSeen,
  }) {
    return UserModel(
      uid: uid,
      email: email,
      name: name ?? this.name,
      age: age ?? this.age,
      gender: gender ?? this.gender,
      lookingFor: lookingFor ?? this.lookingFor,
      city: city ?? this.city,
      bio: bio ?? this.bio,
      photoUrls: photoUrls ?? this.photoUrls,
      interests: interests ?? this.interests,
      goal: goal ?? this.goal,
      latitude: latitude ?? this.latitude,
      longitude: longitude ?? this.longitude,
      isPremium: isPremium ?? this.isPremium,
      isBoostActive: isBoostActive ?? this.isBoostActive,
      boostExpiresAt: boostExpiresAt ?? this.boostExpiresAt,
      createdAt: createdAt,
      lastSeen: lastSeen ?? this.lastSeen,
      isVerified: isVerified ?? this.isVerified,
      isOnline: isOnline ?? this.isOnline,
    );
  }

  String get mainPhotoUrl => photoUrls.isNotEmpty ? photoUrls.first : '';

  String get ageCityLabel => '$age, $city';
}
