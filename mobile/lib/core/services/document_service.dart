import '../api/api_client.dart';

class DocumentService {
  Future<List<dynamic>> getMyDocuments() async {
    final res = await ApiClient.instance.get('/documents');
    return res.data['data']['documents'] as List<dynamic>;
  }

  Future<Map<String, dynamic>> generateCoverLetter({
    required String resumeId,
    String? jobId,
    String tone = 'professional',
  }) async {
    final res = await ApiClient.instance.post('/documents/cover-letter', data: {
      'resumeId': resumeId,
      if (jobId != null) 'jobId': jobId,
      'tone': tone,
    });
    return res.data['data']['document'] as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> generateLinkedIn({
    required String resumeId,
    String tone = 'professional',
  }) async {
    final res = await ApiClient.instance.post('/documents/linkedin-summary', data: {
      'resumeId': resumeId,
      'tone': tone,
    });
    return res.data['data']['document'] as Map<String, dynamic>;
  }
}
