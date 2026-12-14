import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/models/job_model.dart';
import '../../../core/services/job_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';
import '../../../shared/widgets/status_badge.dart';

class JobBoardScreen extends StatefulWidget {
  const JobBoardScreen({super.key});

  @override
  State<JobBoardScreen> createState() => _JobBoardScreenState();
}

class _JobBoardScreenState extends State<JobBoardScreen> {
  final _jobService = JobService();
  final _searchCtrl = TextEditingController();
  List<JobModel> _jobs = [];
  bool _loading = true;
  int _page = 1;
  bool _hasMore = true;
  String _typeFilter = '';
  bool _saving = false;

  @override
  void initState() {
    super.initState();
    _loadJobs(reset: true);
  }

  Future<void> _loadJobs({bool reset = false}) async {
    if (reset) { _page = 1; _hasMore = true; }
    if (!_hasMore && !reset) return;

    setState(() => _loading = true);
    try {
      final result = await _jobService.getJobs(
        q: _searchCtrl.text.isEmpty ? null : _searchCtrl.text,
        type: _typeFilter.isEmpty ? null : _typeFilter,
        page: _page,
        limit: 20,
      );
      final newJobs = result['jobs'] as List<JobModel>;
      final pagination = result['pagination'] as Map<String, dynamic>;
      final total = (pagination['total'] as num?)?.toInt() ?? 0;
      setState(() {
        _jobs = reset ? newJobs : [..._jobs, ...newJobs];
        _hasMore = _jobs.length < total;
        _page++;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _saveJob(String jobId) async {
    if (_saving) return;
    setState(() => _saving = true);
    try {
      await _jobService.saveJob(jobId);
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Saved to applications!'),
            backgroundColor: AppColors.scoreGood,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(
            content: Text(e.toString().contains('already') ? 'Already saved!' : 'Failed to save'),
            backgroundColor: AppColors.error,
          ),
        );
      }
    } finally {
      setState(() => _saving = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Job Board'),
      ),
      body: Column(
        children: [
          // ── Search & filter bar ──────────────────────────────────────
          Container(
            color: Colors.white,
            padding: const EdgeInsets.fromLTRB(16, 8, 16, 12),
            child: Column(
              children: [
                TextField(
                  controller: _searchCtrl,
                  decoration: InputDecoration(
                    hintText: 'Search roles, companies, skills...',
                    prefixIcon: const Icon(Icons.search, size: 20),
                    suffixIcon: _searchCtrl.text.isNotEmpty
                        ? IconButton(
                            icon: const Icon(Icons.clear, size: 18),
                            onPressed: () {
                              _searchCtrl.clear();
                              _loadJobs(reset: true);
                            },
                          )
                        : null,
                    isDense: true,
                    contentPadding: const EdgeInsets.symmetric(vertical: 10),
                  ),
                  onSubmitted: (_) => _loadJobs(reset: true),
                ),
                const SizedBox(height: 8),
                SingleChildScrollView(
                  scrollDirection: Axis.horizontal,
                  child: Row(
                    children: ['', 'internship', 'full-time', 'part-time']
                        .map((t) => Padding(
                              padding: const EdgeInsets.only(right: 8),
                              child: FilterChip(
                                label: Text(t.isEmpty ? 'All' : t),
                                selected: _typeFilter == t,
                                onSelected: (sel) {
                                  setState(() => _typeFilter = t);
                                  _loadJobs(reset: true);
                                },
                                selectedColor:
                                    AppColors.primary.withOpacity(0.15),
                                checkmarkColor: AppColors.primary,
                              ),
                            ))
                        .toList(),
                  ),
                ),
              ],
            ),
          ),

          // ── Job list ─────────────────────────────────────────────────
          Expanded(
            child: _loading && _jobs.isEmpty
                ? const Center(child: CircularProgressIndicator())
                : _jobs.isEmpty
                    ? const Center(
                        child: Text(
                          'No jobs found',
                          style: TextStyle(color: AppColors.textMuted),
                        ),
                      )
                    : NotificationListener<ScrollNotification>(
                        onNotification: (n) {
                          if (n.metrics.pixels >= n.metrics.maxScrollExtent - 200) {
                            _loadJobs();
                          }
                          return false;
                        },
                        child: RefreshIndicator(
                          onRefresh: () => _loadJobs(reset: true),
                          child: ListView.separated(
                            padding: const EdgeInsets.all(16),
                            itemCount: _jobs.length + (_hasMore ? 1 : 0),
                            separatorBuilder: (_, __) =>
                                const SizedBox(height: 10),
                            itemBuilder: (ctx, i) {
                              if (i == _jobs.length) {
                                return const Center(
                                  child: Padding(
                                    padding: EdgeInsets.all(16),
                                    child: CircularProgressIndicator(),
                                  ),
                                );
                              }
                              return _JobCard(
                                job: _jobs[i],
                                onSave: () => _saveJob(_jobs[i].id),
                              );
                            },
                          ),
                        ),
                      ),
          ),
        ],
      ),
    );
  }
}

class _JobCard extends StatelessWidget {
  final JobModel job;
  final VoidCallback onSave;

  const _JobCard({required this.job, required this.onSave});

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
                      job.title,
                      style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 15,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 2),
                    Text(
                      job.company,
                      style: const TextStyle(
                        color: AppColors.textSecondary,
                        fontSize: 13,
                      ),
                    ),
                  ],
                ),
              ),
              StatusBadge.forType(job.type),
            ],
          ),
          if (job.location != null) ...[
            const SizedBox(height: 6),
            Row(
              children: [
                const Icon(Icons.location_on_outlined,
                    size: 13, color: AppColors.textMuted),
                const SizedBox(width: 3),
                Text(
                  job.location!,
                  style: const TextStyle(
                    fontSize: 12,
                    color: AppColors.textMuted,
                  ),
                ),
              ],
            ),
          ],
          if (job.requiredSkills.isNotEmpty) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 6,
              runSpacing: 4,
              children: job.requiredSkills
                  .take(5)
                  .map((s) => Container(
                        padding: const EdgeInsets.symmetric(
                            horizontal: 8, vertical: 2),
                        decoration: BoxDecoration(
                          color: Colors.grey.shade100,
                          borderRadius: BorderRadius.circular(20),
                        ),
                        child: Text(
                          s,
                          style: const TextStyle(
                              fontSize: 11, color: AppColors.textSecondary),
                        ),
                      ))
                  .toList(),
            ),
          ],
          const SizedBox(height: 12),
          Row(
            children: [
              OutlinedButton.icon(
                onPressed: onSave,
                icon: const Icon(Icons.bookmark_border, size: 15),
                label: const Text('Save'),
                style: OutlinedButton.styleFrom(
                  padding:
                      const EdgeInsets.symmetric(horizontal: 12, vertical: 8),
                  textStyle: const TextStyle(fontSize: 12),
                ),
              ),
              if (job.description != null) ...[
                const SizedBox(width: 8),
                ElevatedButton.icon(
                  onPressed: () => _showDetails(context),
                  icon: const Icon(Icons.open_in_new, size: 15),
                  label: const Text('Details'),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(
                        horizontal: 12, vertical: 8),
                    textStyle: const TextStyle(fontSize: 12),
                  ),
                ),
              ],
            ],
          ),
        ],
      ),
    );
  }

  void _showDetails(BuildContext context) {
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.6,
        maxChildSize: 0.9,
        expand: false,
        builder: (_, ctrl) => SingleChildScrollView(
          controller: ctrl,
          padding: const EdgeInsets.all(24),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Center(
                child: Container(
                  width: 40,
                  height: 4,
                  decoration: BoxDecoration(
                    color: AppColors.border,
                    borderRadius: BorderRadius.circular(2),
                  ),
                ),
              ),
              const SizedBox(height: 16),
              Text(job.title,
                  style: const TextStyle(
                      fontSize: 20, fontWeight: FontWeight.w700)),
              Text(job.company,
                  style: const TextStyle(
                      color: AppColors.textSecondary, fontSize: 15)),
              const SizedBox(height: 12),
              if (job.description != null)
                Text(job.description!,
                    style: const TextStyle(
                        fontSize: 14, height: 1.6,
                        color: AppColors.textSecondary)),
              const SizedBox(height: 20),
              const Text('Required Skills',
                  style: TextStyle(
                      fontWeight: FontWeight.w700, fontSize: 14)),
              const SizedBox(height: 8),
              Wrap(
                spacing: 6,
                children: job.requiredSkills
                    .map((s) => Chip(label: Text(s)))
                    .toList(),
              ),
            ],
          ),
        ),
      ),
    );
  }
}
