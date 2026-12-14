class UserModel {
  final String id;
  final String name;
  final String email;
  final String role;
  final String? department;
  final String? college;
  final String? targetRole;
  final int readinessScore;

  const UserModel({
    required this.id,
    required this.name,
    required this.email,
    required this.role,
    this.department,
    this.college,
    this.targetRole,
    this.readinessScore = 0,
  });

  factory UserModel.fromJson(Map<String, dynamic> json) => UserModel(
        id: json['_id'] as String,
        name: json['name'] as String,
        email: json['email'] as String,
        role: json['role'] as String,
        department: json['department'] as String?,
        college: json['college'] as String?,
        targetRole: json['targetRole'] as String?,
        readinessScore: (json['readinessScore'] as num?)?.toInt() ?? 0,
      );

  bool get isOfficer => role == 'placement_officer' || role == 'admin';
}
