import '../api/api_client.dart';
import '../models/job_model.dart';

class JobService {
  Future<Map<String, dynamic>> getJobs({
    String? q,
    String? type,
    String? location,
    int page = 1,
    int limit = 20,
  }) async {
    final params = <String, dynamic>{'page': page, 'limit': limit};
    if (q != null && q.isNotEmpty) params['q'] = q;
    if (type != null && type.isNotEmpty) params['type'] = type;
    if (location != null && location.isNotEmpty) params['location'] = location;

    final res = await ApiClient.instance.get('/jobs', queryParameters: params);
    final data = res.data['data'] as Map<String, dynamic>;
    final jobs = (data['jobs'] as List<dynamic>)
        .map((e) => JobModel.fromJson(e as Map<String, dynamic>))
        .toList();
    return {'jobs': jobs, 'pagination': data['pagination']};
  }

  Future<void> saveJob(String jobId) async {
    await ApiClient.instance.post('/applications', data: {
      'jobId': jobId,
      'status': 'saved',
    });
  }
}
