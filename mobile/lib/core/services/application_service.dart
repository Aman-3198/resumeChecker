import '../api/api_client.dart';
import '../models/application_model.dart';

class ApplicationService {
  Future<KanbanColumns> getKanban() async {
    final res = await ApiClient.instance.get('/applications/kanban');
    return KanbanColumns.fromJson(
        res.data['data']['columns'] as Map<String, dynamic>);
  }

  Future<void> updateStatus(String appId, String status) async {
    await ApiClient.instance.patch('/applications/$appId', data: {'status': status});
  }

  Future<void> deleteApplication(String appId) async {
    await ApiClient.instance.delete('/applications/$appId');
  }
}
