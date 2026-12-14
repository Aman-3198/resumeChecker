import 'package:flutter/material.dart';
import '../../../core/models/application_model.dart';
import '../../../core/services/application_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';
import '../../../shared/widgets/status_badge.dart';

class KanbanScreen extends StatefulWidget {
  const KanbanScreen({super.key});

  @override
  State<KanbanScreen> createState() => _KanbanScreenState();
}

class _KanbanScreenState extends State<KanbanScreen>
    with SingleTickerProviderStateMixin {
  final _svc = ApplicationService();
  KanbanColumns? _columns;
  bool _loading = true;
  late TabController _tabController;

  static const _statuses = ['saved', 'applied', 'interview', 'offer', 'rejected'];
  static const _labels = ['Saved', 'Applied', 'Interview', 'Offer', 'Rejected'];

  @override
  void initState() {
    super.initState();
    _tabController = TabController(length: _statuses.length, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tabController.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final cols = await _svc.getKanban();
      setState(() { _columns = cols; _loading = false; });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _moveTo(String appId, String newStatus) async {
    try {
      await _svc.updateStatus(appId, newStatus);
      await _load();
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Moved to $newStatus')),
        );
      }
    } catch (_) {}
  }

  Future<void> _delete(String appId) async {
    final confirm = await showDialog<bool>(
      context: context,
      builder: (_) => AlertDialog(
        title: const Text('Remove Application'),
        content: const Text('Remove this application from tracking?'),
        actions: [
          TextButton(
            onPressed: () => Navigator.pop(context, false),
            child: const Text('Cancel'),
          ),
          TextButton(
            onPressed: () => Navigator.pop(context, true),
            child: const Text('Remove', style: TextStyle(color: AppColors.error)),
          ),
        ],
      ),
    );
    if (confirm == true) {
      await _svc.deleteApplication(appId);
      _load();
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Application Tracker'),
        bottom: TabBar(
          controller: _tabController,
          isScrollable: true,
          tabs: List.generate(
            _statuses.length,
            (i) => Tab(
              text: '${_labels[i]}'
                  '${_columns != null ? " (${_columns!.get(_statuses[i]).length})" : ""}',
            ),
          ),
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _load,
              child: TabBarView(
                controller: _tabController,
                children: _statuses.map((status) {
                  final apps = _columns?.get(status) ?? [];
                  if (apps.isEmpty) {
                    return const Center(
                      child: Text(
                        'No applications here',
                        style: TextStyle(color: AppColors.textMuted),
                      ),
                    );
                  }
                  return ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: apps.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (_, i) => _AppCard(
                      app: apps[i],
                      currentStatus: status,
                      onMoveTo: _moveTo,
                      onDelete: _delete,
                    ),
                  );
                }).toList(),
              ),
            ),
    );
  }
}

class _AppCard extends StatelessWidget {
  final ApplicationModel app;
  final String currentStatus;
  final Future<void> Function(String appId, String status) onMoveTo;
  final Future<void> Function(String appId) onDelete;

  const _AppCard({
    required this.app,
    required this.currentStatus,
    required this.onMoveTo,
    required this.onDelete,
  });

  static const _allStatuses = ['saved', 'applied', 'interview', 'offer', 'rejected'];

  @override
  Widget build(BuildContext context) {
    return CLCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      app.job?.title ?? 'Unknown Role',
                      style: const TextStyle(
                        fontWeight: FontWeight.w600,
                        fontSize: 14,
                      ),
                    ),
                    if (app.job?.company != null)
                      Text(
                        app.job!.company,
                        style: const TextStyle(
                          color: AppColors.textSecondary,
                          fontSize: 12,
                        ),
                      ),
                  ],
                ),
              ),
              Row(
                children: [
                  StatusBadge.forStatus(currentStatus),
                  const SizedBox(width: 6),
                  IconButton(
                    icon: const Icon(Icons.delete_outline,
                        size: 18, color: AppColors.textMuted),
                    onPressed: () => onDelete(app.id),
                    padding: EdgeInsets.zero,
                    constraints: const BoxConstraints(),
                  ),
                ],
              ),
            ],
          ),
          if (app.job?.location != null) ...[
            const SizedBox(height: 4),
            Row(
              children: [
                const Icon(Icons.location_on_outlined,
                    size: 12, color: AppColors.textMuted),
                const SizedBox(width: 3),
                Text(
                  app.job!.location!,
                  style: const TextStyle(
                      fontSize: 11, color: AppColors.textMuted),
                ),
              ],
            ),
          ],
          const SizedBox(height: 10),
          const Text(
            'Move to:',
            style: TextStyle(fontSize: 11, color: AppColors.textMuted),
          ),
          const SizedBox(height: 4),
          Wrap(
            spacing: 6,
            children: _allStatuses
                .where((s) => s != currentStatus)
                .map(
                  (s) => ActionChip(
                    label: Text(s),
                    labelStyle: const TextStyle(fontSize: 11),
                    padding: const EdgeInsets.symmetric(horizontal: 4),
                    onPressed: () => onMoveTo(app.id, s),
                    backgroundColor: AppColors.border,
                  ),
                )
                .toList(),
          ),
        ],
      ),
    );
  }
}
