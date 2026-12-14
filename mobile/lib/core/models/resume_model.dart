class ScoreCategoryModel {
  final int score;
  final int max;
  final String feedback;

  const ScoreCategoryModel({
    required this.score,
    required this.max,
    required this.feedback,
  });

  factory ScoreCategoryModel.fromJson(Map<String, dynamic> json) =>
      ScoreCategoryModel(
        score: (json['score'] as num?)?.toInt() ?? 0,
        max: (json['max'] as num?)?.toInt() ?? 0,
        feedback: json['feedback'] as String? ?? '',
      );
}

class ScoreBreakdownModel {
  final ScoreCategoryModel keywords;
  final ScoreCategoryModel formatting;
  final ScoreCategoryModel impact;
  final ScoreCategoryModel structure;
  final ScoreCategoryModel relevance;

  const ScoreBreakdownModel({
    required this.keywords,
    required this.formatting,
    required this.impact,
    required this.structure,
    required this.relevance,
  });

  factory ScoreBreakdownModel.fromJson(Map<String, dynamic> json) =>
      ScoreBreakdownModel(
        keywords:   ScoreCategoryModel.fromJson(json['keywords']   as Map<String, dynamic>? ?? {}),
        formatting: ScoreCategoryModel.fromJson(json['formatting'] as Map<String, dynamic>? ?? {}),
        impact:     ScoreCategoryModel.fromJson(json['impact']     as Map<String, dynamic>? ?? {}),
        structure:  ScoreCategoryModel.fromJson(json['structure']  as Map<String, dynamic>? ?? {}),
        relevance:  ScoreCategoryModel.fromJson(json['relevance']  as Map<String, dynamic>? ?? {}),
      );
}

class SuggestionModel {
  final int lineNumber;
  final String originalText;
  final String problem;
  final String improvedRewrite;
  final String severity;

  const SuggestionModel({
    required this.lineNumber,
    required this.originalText,
    required this.problem,
    required this.improvedRewrite,
    required this.severity,
  });

  factory SuggestionModel.fromJson(Map<String, dynamic> json) =>
      SuggestionModel(
        lineNumber: (json['lineNumber'] as num?)?.toInt() ?? 0,
        originalText: json['originalText'] as String? ?? '',
        problem: json['problem'] as String? ?? '',
        improvedRewrite: json['improvedRewrite'] as String? ?? '',
        severity: json['severity'] as String? ?? 'minor',
      );
}

class ResumeModel {
  final String id;
  final String originalName;
  final String? targetRole;
  final int? atsScore;
  final String analysisStatus;
  final List<String> skills;
  final List<String> rejectionReasons;
  final List<SuggestionModel> suggestions;
  final ScoreBreakdownModel? scoreBreakdown;
  final String? analysisError;
  final DateTime createdAt;

  const ResumeModel({
    required this.id,
    required this.originalName,
    this.targetRole,
    this.atsScore,
    required this.analysisStatus,
    required this.skills,
    this.rejectionReasons = const [],
    this.suggestions = const [],
    this.scoreBreakdown,
    this.analysisError,
    required this.createdAt,
  });

  factory ResumeModel.fromJson(Map<String, dynamic> json) => ResumeModel(
        id: json['_id'] as String,
        originalName: json['originalName'] as String,
        targetRole: json['targetRole'] as String?,
        atsScore: (json['atsScore'] as num?)?.toInt(),
        analysisStatus: json['analysisStatus'] as String? ?? 'pending',
        skills: (json['skills'] as List<dynamic>?)
                ?.map((e) => e as String)
                .toList() ??
            [],
        rejectionReasons: (json['rejectionReasons'] as List<dynamic>?)
                ?.map((e) => e as String)
                .toList() ??
            [],
        suggestions: (json['suggestions'] as List<dynamic>?)
                ?.map((e) =>
                    SuggestionModel.fromJson(e as Map<String, dynamic>))
                .toList() ??
            [],
        scoreBreakdown: json['scoreBreakdown'] != null
            ? ScoreBreakdownModel.fromJson(
                json['scoreBreakdown'] as Map<String, dynamic>)
            : null,
        analysisError: json['analysisError'] as String?,
        createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ??
            DateTime.now(),
      );

  bool get isDone       => analysisStatus == 'done';
  bool get isFailed     => analysisStatus == 'failed';
  bool get isProcessing =>
      analysisStatus == 'processing' || analysisStatus == 'pending';
}
