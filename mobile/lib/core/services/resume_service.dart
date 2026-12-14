import 'package:dio/dio.dart';
import '../api/api_client.dart';
import '../models/resume_model.dart';

class ResumeService {
  Future<List<ResumeModel>> getMyResumes() async {
    final res = await ApiClient.instance.get('/resumes');
    final list = res.data['data']['resumes'] as List<dynamic>;
    return list
        .map((e) => ResumeModel.fromJson(e as Map<String, dynamic>))
        .toList();
  }

  Future<Map<String, dynamic>> getAnalysis(String resumeId) async {
    final res = await ApiClient.instance.get('/resumes/$resumeId/analysis');
    return res.data['data'] as Map<String, dynamic>;
  }

  Future<ResumeModel> uploadResume({
    required String filePath,
    required String fileName,
    required String targetRole,
  }) async {
    final formData = FormData.fromMap({
      'resume': await MultipartFile.fromFile(filePath, filename: fileName),
      'targetRole': targetRole,
    });
    final res = await ApiClient.instance.post(
      '/resumes',
      data: formData,
      options: Options(contentType: 'multipart/form-data'),
    );
    return ResumeModel.fromJson(
        res.data['data']['resume'] as Map<String, dynamic>);
  }
}
