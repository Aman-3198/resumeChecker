import '../api/api_client.dart';
import '../models/interview_session_model.dart';

class InterviewService {
  Future<InterviewSessionModel> startSession({
    required String targetRole,
    String? resumeId,
    String mode = 'text',
    int numQuestions = 5,
  }) async {
    final res = await ApiClient.instance.post('/interviews/sessions', data: {
      'targetRole': targetRole,
      if (resumeId != null) 'resumeId': resumeId,
      'mode': mode,
      'numQuestions': numQuestions,
    });
    return InterviewSessionModel.fromJson(
        res.data['data']['session'] as Map<String, dynamic>);
  }

  Future<AnswerEvaluation> submitAnswer({
    required String sessionId,
    required int questionIndex,
    required String answer,
  }) async {
    final res = await ApiClient.instance.post(
      '/interviews/sessions/$sessionId/answers',
      data: {'questionIndex': questionIndex, 'answer': answer},
    );
    return AnswerEvaluation.fromJson(
        res.data['data']['evaluation'] as Map<String, dynamic>);
  }

  Future<InterviewSessionModel> completeSession(String sessionId) async {
    final res = await ApiClient.instance
        .post('/interviews/sessions/$sessionId/complete');
    return InterviewSessionModel.fromJson(
        res.data['data']['session'] as Map<String, dynamic>);
  }

  Future<List<InterviewSessionModel>> getMySessions() async {
    final res = await ApiClient.instance.get('/interviews/sessions');
    final list = res.data['data']['sessions'] as List<dynamic>;
    return list
        .map((e) => InterviewSessionModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }
}
