import '../api/api_client.dart';

class OfficerService {
  Future<Map<String, dynamic>> getDashboard() async {
    final res = await ApiClient.instance.get('/officer/dashboard');
    return res.data['data'] as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getAnalytics() async {
    final res = await ApiClient.instance.get('/officer/analytics');
    return res.data['data'] as Map<String, dynamic>;
  }

  Future<List<dynamic>> getNotReadyStudents({int threshold = 50}) async {
    final res = await ApiClient.instance.get(
      '/officer/students/not-ready',
      queryParameters: {'threshold': threshold},
    );
    return res.data['data']['students'] as List<dynamic>;
  }

  Future<Map<String, dynamic>> getStudentDetail(String studentId) async {
    final res = await ApiClient.instance.get('/officer/students/$studentId');
    return res.data['data'] as Map<String, dynamic>;
  }
}
