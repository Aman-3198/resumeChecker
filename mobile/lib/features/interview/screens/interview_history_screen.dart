import 'package:flutter/material.dart';
import '../../../core/models/interview_session_model.dart';
import '../../../core/services/interview_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';
import '../../../shared/widgets/score_ring.dart';

class InterviewHistoryScreen extends StatefulWidget {
  const InterviewHistoryScreen({super.key});

  @override
  State<InterviewHistoryScreen> createState() => _InterviewHistoryScreenState();
}

class _InterviewHistoryScreenState extends State<InterviewHistoryScreen> {
  final _svc = InterviewService();
  List<InterviewSessionModel> _sessions = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final sessions = await _svc.getMySessions();
      setState(() {
        _sessions = sessions;
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Interview History')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _sessions.isEmpty
              ? const Center(
                  child: Column(
                    mainAxisAlignment: MainAxisAlignment.center,
                    children: [
                      Icon(Icons.chat_bubble_outline,
                          size: 48, color: AppColors.border),
                      SizedBox(height: 12),
                      Text('No interviews yet',
                          style: TextStyle(
                              color: AppColors.textMuted, fontSize: 15)),
                      SizedBox(height: 4),
                      Text('Complete a mock interview to see your history.',
                          style: TextStyle(
                              color: AppColors.textMuted, fontSize: 12)),
                    ],
                  ),
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: _sessions.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (_, i) =>
                        _SessionCard(session: _sessions[i]),
                  ),
                ),
    );
  }
}

class _SessionCard extends StatelessWidget {
  final InterviewSessionModel session;
  const _SessionCard({required this.session});

  @override
  Widget build(BuildContext context) {
    final score = session.overallScore ?? 0;
    final isCompleted = session.status == 'completed';

    return CLCard(
      onTap: isCompleted
          ? () => _showDetail(context, session)
          : null,
      child: Row(
        children: [
          if (isCompleted)
            ScoreRing(score: score, size: 56, lineWidth: 6)
          else
            Container(
              width: 56,
              height: 56,
              decoration: BoxDecoration(
                color: AppColors.border,
                borderRadius: BorderRadius.circular(28),
              ),
              child: const Icon(Icons.chat_bubble_outline,
                  color: AppColors.textMuted, size: 24),
            ),
          const SizedBox(width: 14),
          Expanded(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(session.targetRole,
                    style: const TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                        color: AppColors.textPrimary)),
                const SizedBox(height: 2),
                Row(
                  children: [
                    _statusChip(session.status),
                    const SizedBox(width: 6),
                    Text(
                      '${session.questions.length} questions · ${session.mode}',
                      style: const TextStyle(
                          fontSize: 11, color: AppColors.textMuted),
                    ),
                  ],
                ),
                const SizedBox(height: 2),
                Text(
                  _formatDate(session.createdAt),
                  style: const TextStyle(
                      fontSize: 11, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
          if (isCompleted)
            const Icon(Icons.chevron_right, color: AppColors.textMuted),
        ],
      ),
    );
  }

  void _showDetail(BuildContext context, InterviewSessionModel session) {
    final fb = session.finalFeedback;
    showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      shape: const RoundedRectangleBorder(
        borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
      ),
      builder: (_) => DraggableScrollableSheet(
        initialChildSize: 0.7,
        maxChildSize: 0.95,
        expand: false,
        builder: (_, ctrl) => ListView(
          controller: ctrl,
          padding: const EdgeInsets.all(24),
          children: [
            Center(
              child: Container(
                width: 40, height: 4,
                decoration: BoxDecoration(
                    color: AppColors.border,
                    borderRadius: BorderRadius.circular(2)),
              ),
            ),
            const SizedBox(height: 16),
            Text(session.targetRole,
                style: const TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary)),
            Text(_formatDate(session.createdAt),
                style: const TextStyle(
                    color: AppColors.textMuted, fontSize: 12)),
            const SizedBox(height: 16),
            Center(
              child: ScoreRing(
                score: session.overallScore ?? 0,
                size: 100,
                lineWidth: 10,
                label: 'Overall Score',
              ),
            ),
            if (fb != null) ...[
              const SizedBox(height: 20),
              _section('✅ Strengths', fb.strengths,
                  AppColors.scoreGood),
              const SizedBox(height: 14),
              _section('📈 Areas to Improve', fb.areasToImprove,
                  AppColors.scoreFair),
              if (fb.overallComment.isNotEmpty) ...[
                const SizedBox(height: 14),
                Container(
                  padding: const EdgeInsets.all(14),
                  decoration: BoxDecoration(
                    color: AppColors.surface,
                    borderRadius: BorderRadius.circular(12),
                    border: Border.all(color: AppColors.border),
                  ),
                  child: Text(fb.overallComment,
                      style: const TextStyle(
                          fontSize: 13,
                          color: AppColors.textSecondary,
                          height: 1.5)),
                ),
              ],
            ],
          ],
        ),
      ),
    );
  }

  Widget _section(String title, List<String> items, Color color) {
    if (items.isEmpty) return const SizedBox.shrink();
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(title,
            style: TextStyle(
                fontWeight: FontWeight.w700,
                color: color,
                fontSize: 13)),
        const SizedBox(height: 8),
        ...items.map((item) => Padding(
              padding: const EdgeInsets.only(bottom: 5),
              child: Row(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text('• ', style: TextStyle(color: color)),
                  Expanded(
                    child: Text(item,
                        style: const TextStyle(
                            fontSize: 13,
                            color: AppColors.textSecondary,
                            height: 1.4)),
                  ),
                ],
              ),
            )),
      ],
    );
  }

  Widget _statusChip(String status) {
    Color bg, fg;
    switch (status) {
      case 'completed':
        bg = const Color(0xFFDCFCE7); fg = const Color(0xFF15803D);
        break;
      case 'active':
        bg = const Color(0xFFDBEAFE); fg = AppColors.primary;
        break;
      default:
        bg = Colors.grey.shade100; fg = Colors.grey.shade600;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 6, vertical: 2),
      decoration:
          BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text(status,
          style: TextStyle(
              fontSize: 10, fontWeight: FontWeight.w700, color: fg)),
    );
  }

  String _formatDate(DateTime dt) {
    return '${dt.day}/${dt.month}/${dt.year}';
  }
}
