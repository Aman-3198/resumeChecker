class JobModel {
  final String id;
  final String title;
  final String company;
  final String? location;
  final String type;
  final String? description;
  final List<String> requiredSkills;
  final String experienceLevel;
  final bool isActive;
  final DateTime createdAt;

  const JobModel({
    required this.id,
    required this.title,
    required this.company,
    this.location,
    required this.type,
    this.description,
    required this.requiredSkills,
    required this.experienceLevel,
    required this.isActive,
    required this.createdAt,
  });

  factory JobModel.fromJson(Map<String, dynamic> json) => JobModel(
        id: json['_id'] as String,
        title: json['title'] as String,
        company: json['company'] as String,
        location: json['location'] as String?,
        type: json['type'] as String? ?? 'internship',
        description: json['description'] as String?,
        requiredSkills: (json['requiredSkills'] as List<dynamic>?)
                ?.map((e) => e as String)
                .toList() ??
            [],
        experienceLevel: json['experienceLevel'] as String? ?? 'fresher',
        isActive: json['isActive'] as bool? ?? true,
        createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ??
            DateTime.now(),
      );
}
