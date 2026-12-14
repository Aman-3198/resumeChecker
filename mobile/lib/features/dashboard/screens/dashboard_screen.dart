import 'package:flutter/material.dart';
import '../../../core/models/resume_model.dart';
import '../../../core/models/user_model.dart';
import '../../../core/services/auth_service.dart';
import '../../../core/services/resume_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';
import '../../../shared/widgets/score_ring.dart';

class DashboardScreen extends StatefulWidget {
  final UserModel user;
  final VoidCallback onNavigateToUpload;
  final void Function(String resumeId) onNavigateToAnalysis;
  final VoidCallback onNavigateToJobs;
  final VoidCallback onNavigateToInterview;

  const DashboardScreen({
    super.key,
    required this.user,
    required this.onNavigateToUpload,
    required this.onNavigateToAnalysis,
    required this.onNavigateToJobs,
    required this.onNavigateToInterview,
  });

  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  List<ResumeModel> _resumes = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _loadResumes();
  }

  Future<void> _loadResumes() async {
    try {
      final resumes = await ResumeService().getMyResumes();
      setState(() { _resumes = resumes; _loading = false; });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final latestDone = _resumes.where((r) => r.isDone).firstOrNull;

    return Scaffold(
      appBar: AppBar(
        title: Text('Hi, ${widget.user.name.split(' ').first} 👋'),
        actions: [
          IconButton(
            icon: const Icon(Icons.refresh),
            onPressed: _loadResumes,
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : RefreshIndicator(
              onRefresh: _loadResumes,
              child: ListView(
                padding: const EdgeInsets.all(16),
                children: [
                  // ── Score snapshot ───────────────────────────────────
                  if (latestDone != null)
                    CLCard(
                      child: Row(
                        children: [
                          ScoreRing(
                            score: latestDone.atsScore ?? 0,
                            size: 90,
                            lineWidth: 9,
                            label: 'ATS Score',
                          ),
                          const SizedBox(width: 16),
                          Expanded(
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  latestDone.originalName,
                                  style: const TextStyle(
                                    fontWeight: FontWeight.w600,
                                    fontSize: 14,
                                  ),
                                  maxLines: 1,
                                  overflow: TextOverflow.ellipsis,
                                ),
                                if (latestDone.targetRole != null) ...[
                                  const SizedBox(height: 2),
                                  Text(
                                    latestDone.targetRole!,
                                    style: const TextStyle(
                                      color: AppColors.textSecondary,
                                      fontSize: 12,
                                    ),
                                  ),
                                ],
                                const SizedBox(height: 8),
                                if (latestDone.skills.isNotEmpty)
                                  Wrap(
                                    spacing: 4,
                                    runSpacing: 4,
                                    children: latestDone.skills
                                        .take(4)
                                        .map((s) => _skillChip(s))
                                        .toList(),
                                  ),
                                const SizedBox(height: 10),
                                OutlinedButton(
                                  onPressed: () =>
                                      widget.onNavigateToAnalysis(latestDone.id),
                                  style: OutlinedButton.styleFrom(
                                    padding: const EdgeInsets.symmetric(
                                        horizontal: 14, vertical: 8),
                                    textStyle: const TextStyle(fontSize: 12),
                                  ),
                                  child: const Text('View Full Analysis →'),
                                ),
                              ],
                            ),
                          ),
                        ],
                      ),
                    )
                  else
                    CLCard(
                      onTap: widget.onNavigateToUpload,
                      child: Column(
                        children: [
                          const Icon(Icons.upload_file,
                              size: 40, color: AppColors.border),
                          const SizedBox(height: 8),
                          const Text(
                            'Upload your resume to get started',
                            style: TextStyle(
                              fontWeight: FontWeight.w600,
                              color: AppColors.textSecondary,
                            ),
                          ),
                          const SizedBox(height: 4),
                          const Text(
                            'Get ATS score, skill-gap roadmap, and job matches',
                            style: TextStyle(
                              fontSize: 12,
                              color: AppColors.textMuted,
                            ),
                            textAlign: TextAlign.center,
                          ),
                          const SizedBox(height: 12),
                          ElevatedButton.icon(
                            onPressed: widget.onNavigateToUpload,
                            icon: const Icon(Icons.upload, size: 16),
                            label: const Text('Upload Resume'),
                          ),
                        ],
                      ),
                    ),

                  const SizedBox(height: 20),

                  // ── Quick actions ─────────────────────────────────────
                  const Text(
                    'Quick Actions',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 16,
                      color: AppColors.textPrimary,
                    ),
                  ),
                  const SizedBox(height: 10),
                  GridView.count(
                    crossAxisCount: 2,
                    shrinkWrap: true,
                    physics: const NeverScrollableScrollPhysics(),
                    crossAxisSpacing: 10,
                    mainAxisSpacing: 10,
                    childAspectRatio: 1.5,
                    children: [
                      _actionCard(
                        icon: Icons.upload_file,
                        label: 'Upload Resume',
                        color: const Color(0xFFEFF6FF),
                        iconColor: AppColors.primary,
                        onTap: widget.onNavigateToUpload,
                      ),
                      _actionCard(
                        icon: Icons.work_outline,
                        label: 'Browse Jobs',
                        color: const Color(0xFFF0FDF4),
                        iconColor: AppColors.scoreGood,
                        onTap: widget.onNavigateToJobs,
                      ),
                      _actionCard(
                        icon: Icons.chat_bubble_outline,
                        label: 'Mock Interview',
                        color: const Color(0xFFF5F3FF),
                        iconColor: const Color(0xFF7C3AED),
                        onTap: widget.onNavigateToInterview,
                      ),
                      _actionCard(
                        icon: Icons.bar_chart,
                        label: 'My Resumes',
                        color: const Color(0xFFFFF7ED),
                        iconColor: AppColors.scoreFair,
                        onTap: widget.onNavigateToUpload,
                      ),
                    ],
                  ),

                  // ── Recent resumes ────────────────────────────────────
                  if (_resumes.isNotEmpty) ...[
                    const SizedBox(height: 20),
                    const Text(
                      'Recent Resumes',
                      style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 16,
                        color: AppColors.textPrimary,
                      ),
                    ),
                    const SizedBox(height: 10),
                    ..._resumes.take(3).map((r) => Padding(
                          padding: const EdgeInsets.only(bottom: 8),
                          child: CLCard(
                            onTap: r.isDone
                                ? () => widget.onNavigateToAnalysis(r.id)
                                : null,
                            child: Row(
                              children: [
                                const Icon(Icons.description_outlined,
                                    size: 20, color: AppColors.textMuted),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: Column(
                                    crossAxisAlignment:
                                        CrossAxisAlignment.start,
                                    children: [
                                      Text(
                                        r.originalName,
                                        style: const TextStyle(
                                          fontSize: 13,
                                          fontWeight: FontWeight.w500,
                                        ),
                                        maxLines: 1,
                                        overflow: TextOverflow.ellipsis,
                                      ),
                                      Text(
                                        r.targetRole ?? '',
                                        style: const TextStyle(
                                          fontSize: 11,
                                          color: AppColors.textMuted,
                                        ),
                                      ),
                                    ],
                                  ),
                                ),
                                _analysisBadge(r.analysisStatus),
                              ],
                            ),
                          ),
                        )),
                  ],
                ],
              ),
            ),
    );
  }

  Widget _skillChip(String skill) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
        decoration: BoxDecoration(
          color: const Color(0xFFEFF6FF),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(
          skill,
          style: const TextStyle(
            fontSize: 10,
            color: AppColors.primary,
            fontWeight: FontWeight.w500,
          ),
        ),
      );

  Widget _actionCard({
    required IconData icon,
    required String label,
    required Color color,
    required Color iconColor,
    required VoidCallback onTap,
  }) {
    return GestureDetector(
      onTap: onTap,
      child: Container(
        padding: const EdgeInsets.all(14),
        decoration: BoxDecoration(
          color: color,
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: AppColors.border),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Icon(icon, color: iconColor, size: 24),
            Text(
              label,
              style: const TextStyle(
                fontWeight: FontWeight.w600,
                fontSize: 13,
                color: AppColors.textPrimary,
              ),
            ),
          ],
        ),
      ),
    );
  }

  Widget _analysisBadge(String status) {
    Color bg, fg;
    switch (status) {
      case 'done':
        bg = const Color(0xFFDCFCE7);
        fg = const Color(0xFF15803D);
        break;
      case 'processing':
        bg = const Color(0xFFFEF3C7);
        fg = const Color(0xFFB45309);
        break;
      case 'failed':
        bg = const Color(0xFFFEE2E2);
        fg = AppColors.error;
        break;
      default:
        bg = Colors.grey.shade100;
        fg = Colors.grey.shade600;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
          color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text(
        status,
        style: TextStyle(fontSize: 10, fontWeight: FontWeight.w600, color: fg),
      ),
    );
  }
}
