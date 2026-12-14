class AnswerScore {
  final double clarity;
  final double technicalDepth;
  final double structure;
  final double confidence;

  const AnswerScore({
    required this.clarity,
    required this.technicalDepth,
    required this.structure,
    required this.confidence,
  });

  factory AnswerScore.fromJson(Map<String, dynamic> json) => AnswerScore(
        clarity: (json['clarity'] as num?)?.toDouble() ?? 0,
        technicalDepth: (json['technicalDepth'] as num?)?.toDouble() ?? 0,
        structure: (json['structure'] as num?)?.toDouble() ?? 0,
        confidence: (json['confidence'] as num?)?.toDouble() ?? 0,
      );
}

class AnswerEvaluation {
  final AnswerScore scores;
  final double overallScore;
  final String feedback;

  const AnswerEvaluation({
    required this.scores,
    required this.overallScore,
    required this.feedback,
  });

  factory AnswerEvaluation.fromJson(Map<String, dynamic> json) =>
      AnswerEvaluation(
        scores: AnswerScore.fromJson(json['scores'] as Map<String, dynamic>),
        overallScore: (json['overallScore'] as num?)?.toDouble() ?? 0,
        feedback: json['feedback'] as String? ?? '',
      );
}

class FinalFeedback {
  final int overallScore;
  final List<String> strengths;
  final List<String> areasToImprove;
  final String overallComment;
  final List<String> recommendedResources;

  const FinalFeedback({
    required this.overallScore,
    required this.strengths,
    required this.areasToImprove,
    required this.overallComment,
    required this.recommendedResources,
  });

  factory FinalFeedback.fromJson(Map<String, dynamic> session) {
    final fb = session['finalFeedback'] as Map<String, dynamic>? ?? {};
    return FinalFeedback(
      overallScore: (session['overallScore'] as num?)?.toInt() ?? 0,
      strengths: (fb['strengths'] as List<dynamic>?)?.cast<String>() ?? [],
      areasToImprove:
          (fb['areasToImprove'] as List<dynamic>?)?.cast<String>() ?? [],
      overallComment: fb['overallComment'] as String? ?? '',
      recommendedResources:
          (fb['recommendedResources'] as List<dynamic>?)?.cast<String>() ?? [],
    );
  }
}

class InterviewSessionModel {
  final String id;
  final String targetRole;
  final String mode;
  final String status;
  final List<String> questions;
  final int? overallScore;
  final FinalFeedback? finalFeedback;
  final DateTime createdAt;

  const InterviewSessionModel({
    required this.id,
    required this.targetRole,
    required this.mode,
    required this.status,
    required this.questions,
    this.overallScore,
    this.finalFeedback,
    required this.createdAt,
  });

  factory InterviewSessionModel.fromJson(Map<String, dynamic> json) =>
      InterviewSessionModel(
        id: json['_id'] as String,
        targetRole: json['targetRole'] as String,
        mode: json['mode'] as String? ?? 'text',
        status: json['status'] as String? ?? 'active',
        questions:
            (json['questions'] as List<dynamic>?)?.cast<String>() ?? [],
        overallScore: (json['overallScore'] as num?)?.toInt(),
        finalFeedback: json['finalFeedback'] != null
            ? FinalFeedback.fromJson(json)
            : null,
        createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ??
            DateTime.now(),
      );
}
