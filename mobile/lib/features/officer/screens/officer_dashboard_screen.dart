import 'package:fl_chart/fl_chart.dart';
import 'package:flutter/material.dart';
import '../../../core/services/officer_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';

class OfficerDashboardScreen extends StatefulWidget {
  const OfficerDashboardScreen({super.key});

  @override
  State<OfficerDashboardScreen> createState() => _OfficerDashboardScreenState();
}

class _OfficerDashboardScreenState extends State<OfficerDashboardScreen>
    with SingleTickerProviderStateMixin {
  final _svc = OfficerService();
  Map<String, dynamic>? _dashboard;
  Map<String, dynamic>? _analytics;
  List<dynamic> _notReady = [];
  bool _loading = true;
  int _threshold = 50;
  late TabController _tabCtrl;

  @override
  void initState() {
    super.initState();
    _tabCtrl = TabController(length: 3, vsync: this);
    _load();
  }

  @override
  void dispose() {
    _tabCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        _svc.getDashboard(),
        _svc.getAnalytics(),
        _svc.getNotReadyStudents(threshold: _threshold),
      ]);
      setState(() {
        _dashboard  = results[0] as Map<String, dynamic>;
        _analytics  = results[1] as Map<String, dynamic>;
        _notReady   = results[2] as List<dynamic>;
        _loading    = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text('Officer Dashboard'),
        actions: [
          IconButton(icon: const Icon(Icons.refresh), onPressed: _load),
        ],
        bottom: TabBar(
          controller: _tabCtrl,
          tabs: const [
            Tab(text: 'Overview'),
            Tab(text: 'Analytics'),
            Tab(text: 'Not Ready'),
          ],
        ),
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : TabBarView(
              controller: _tabCtrl,
              children: [
                _buildOverview(),
                _buildAnalytics(),
                _buildNotReady(),
              ],
            ),
    );
  }

  // ── Overview ──────────────────────────────────────────────────────────────
  Widget _buildOverview() {
    final summary  = _dashboard?['summary'] as Map<String, dynamic>? ?? {};
    final students = _dashboard?['students'] as List<dynamic>? ?? [];

    return RefreshIndicator(
      onRefresh: _load,
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // Stat cards
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            crossAxisSpacing: 10,
            mainAxisSpacing: 10,
            childAspectRatio: 1.6,
            children: [
              _statCard('Total Students', '${summary['totalStudents'] ?? 0}',
                  Icons.people_outline, AppColors.primary),
              _statCard('Ready (≥70)', '${summary['readyCount'] ?? 0}',
                  Icons.check_circle_outline, AppColors.scoreGood),
              _statCard('Not Ready (<50)', '${summary['notReadyCount'] ?? 0}',
                  Icons.warning_amber_outlined, AppColors.scorePoor),
              _statCard('Avg Readiness', '${summary['avgReadiness'] ?? 0}%',
                  Icons.trending_up, AppColors.primary),
            ],
          ),

          const SizedBox(height: 20),

          const Text('Students',
              style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 15,
                  color: AppColors.textPrimary)),
          const SizedBox(height: 10),

          ...students.map((s) {
            final score = (s['readinessScore'] as num?)?.toInt() ?? 0;
            return Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: CLCard(
                onTap: () => _showStudentDetail(s['_id'] as String),
                child: Row(
                  children: [
                    CircleAvatar(
                      radius: 20,
                      backgroundColor: AppColors.primary.withOpacity(0.1),
                      child: Text(
                        ((s['name'] as String?)?.isNotEmpty == true)
                            ? (s['name'] as String)[0].toUpperCase()
                            : '?',
                        style: const TextStyle(
                            color: AppColors.primary,
                            fontWeight: FontWeight.w700),
                      ),
                    ),
                    const SizedBox(width: 12),
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(s['name'] as String? ?? '',
                              style: const TextStyle(
                                  fontWeight: FontWeight.w600,
                                  fontSize: 13,
                                  color: AppColors.textPrimary)),
                          Text(
                            '${s['department'] ?? '—'} · ${(s['batch'] as Map?)?['name'] ?? '—'}',
                            style: const TextStyle(
                                fontSize: 11,
                                color: AppColors.textMuted),
                          ),
                        ],
                      ),
                    ),
                    _readinessBadge(score),
                  ],
                ),
              ),
            );
          }),
        ],
      ),
    );
  }

  // ── Analytics ─────────────────────────────────────────────────────────────
  Widget _buildAnalytics() {
    final distRaw = _analytics?['scoreDistribution'] as Map<String, dynamic>? ?? {};
    final deptData = _analytics?['byDepartment'] as List<dynamic>? ?? [];

    // Build pie sections from distribution
    final distEntries = distRaw.entries.toList();
    final pieColors = [
      AppColors.scorePoor,
      AppColors.scoreFair,
      AppColors.primary,
      AppColors.scoreGood,
    ];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        // Pie chart
        CLCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              const Text('Score Distribution',
                  style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 14,
                      color: AppColors.textPrimary)),
              const SizedBox(height: 16),
              SizedBox(
                height: 180,
                child: PieChart(
                  PieChartData(
                    sections: distEntries.asMap().entries.map((e) {
                      final val = (e.value.value as num).toDouble();
                      return PieChartSectionData(
                        value: val,
                        title: val > 0 ? '${val.toInt()}' : '',
                        color: pieColors[e.key % pieColors.length],
                        radius: 60,
                        titleStyle: const TextStyle(
                            fontSize: 12,
                            fontWeight: FontWeight.bold,
                            color: Colors.white),
                      );
                    }).toList(),
                    sectionsSpace: 2,
                    centerSpaceRadius: 36,
                  ),
                ),
              ),
              const SizedBox(height: 10),
              Wrap(
                spacing: 12,
                runSpacing: 6,
                children: distEntries.asMap().entries.map((e) => Row(
                      mainAxisSize: MainAxisSize.min,
                      children: [
                        Container(
                            width: 10,
                            height: 10,
                            decoration: BoxDecoration(
                                color: pieColors[e.key % pieColors.length],
                                shape: BoxShape.circle)),
                        const SizedBox(width: 4),
                        Text(e.value.key,
                            style: const TextStyle(
                                fontSize: 11,
                                color: AppColors.textSecondary)),
                      ],
                    )).toList(),
              ),
            ],
          ),
        ),

        const SizedBox(height: 14),

        // Bar chart by department
        if (deptData.isNotEmpty)
          CLCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('Avg Score by Department',
                    style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                        color: AppColors.textPrimary)),
                const SizedBox(height: 16),
                SizedBox(
                  height: 180,
                  child: BarChart(
                    BarChartData(
                      barGroups: deptData.asMap().entries.map((e) {
                        final avg =
                            ((e.value as Map)['avgScore'] as num?)?.toDouble() ??
                                0;
                        Color barColor = avg >= 70
                            ? AppColors.scoreGood
                            : avg >= 50
                                ? AppColors.scoreFair
                                : AppColors.scorePoor;
                        return BarChartGroupData(
                          x: e.key,
                          barRods: [
                            BarChartRodData(
                              toY: avg,
                              color: barColor,
                              width: 18,
                              borderRadius: BorderRadius.circular(4),
                            )
                          ],
                        );
                      }).toList(),
                      titlesData: FlTitlesData(
                        bottomTitles: AxisTitles(
                          sideTitles: SideTitles(
                            showTitles: true,
                            getTitlesWidget: (val, _) {
                              final idx = val.toInt();
                              if (idx < 0 || idx >= deptData.length) {
                                return const SizedBox.shrink();
                              }
                              final dept =
                                  (deptData[idx] as Map)['department'] as String? ?? '';
                              return Padding(
                                padding: const EdgeInsets.only(top: 4),
                                child: Text(
                                  dept.length > 5 ? dept.substring(0, 5) : dept,
                                  style: const TextStyle(
                                      fontSize: 10,
                                      color: AppColors.textMuted),
                                ),
                              );
                            },
                          ),
                        ),
                        leftTitles: AxisTitles(
                          sideTitles: SideTitles(
                            showTitles: true,
                            reservedSize: 28,
                            getTitlesWidget: (val, _) => Text(
                              '${val.toInt()}',
                              style: const TextStyle(
                                  fontSize: 10, color: AppColors.textMuted),
                            ),
                          ),
                        ),
                        topTitles: const AxisTitles(
                            sideTitles: SideTitles(showTitles: false)),
                        rightTitles: const AxisTitles(
                            sideTitles: SideTitles(showTitles: false)),
                      ),
                      gridData: FlGridData(
                        getDrawingHorizontalLine: (_) =>
                            FlLine(color: AppColors.border, strokeWidth: 1),
                        drawVerticalLine: false,
                      ),
                      borderData: FlBorderData(show: false),
                      maxY: 100,
                    ),
                  ),
                ),
              ],
            ),
          ),
      ],
    );
  }

  // ── Not Ready ─────────────────────────────────────────────────────────────
  Widget _buildNotReady() {
    return Column(
      children: [
        // Threshold slider
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 0),
          child: CLCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceBetween,
                  children: [
                    const Text('Threshold',
                        style: TextStyle(
                            fontWeight: FontWeight.w600,
                            fontSize: 13,
                            color: AppColors.textPrimary)),
                    Text('$_threshold',
                        style: const TextStyle(
                            fontWeight: FontWeight.w700,
                            color: AppColors.primary)),
                  ],
                ),
                Slider(
                  value: _threshold.toDouble(),
                  min: 0,
                  max: 100,
                  divisions: 20,
                  activeColor: AppColors.primary,
                  onChanged: (v) => setState(() => _threshold = v.toInt()),
                  onChangeEnd: (_) => _load(),
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 8),
        Expanded(
          child: _notReady.isEmpty
              ? const Center(
                  child: Text('All students above threshold! 🎉',
                      style: TextStyle(color: AppColors.textMuted)))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView.separated(
                    padding: const EdgeInsets.all(16),
                    itemCount: _notReady.length,
                    separatorBuilder: (_, __) => const SizedBox(height: 10),
                    itemBuilder: (_, i) {
                      final s = _notReady[i] as Map<String, dynamic>;
                      final score =
                          (s['readinessScore'] as num?)?.toInt() ?? 0;
                      return CLCard(
                        color: const Color(0xFFFFF1F2),
                        onTap: () => _showStudentDetail(s['_id'] as String),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(s['name'] as String? ?? '',
                                      style: const TextStyle(
                                          fontWeight: FontWeight.w600,
                                          fontSize: 13)),
                                  Text(
                                    '${s['email'] ?? ''} · ${s['department'] ?? '—'}',
                                    style: const TextStyle(
                                        fontSize: 11,
                                        color: AppColors.textMuted),
                                  ),
                                  if (s['targetRole'] != null)
                                    Text('🎯 ${s['targetRole']}',
                                        style: const TextStyle(
                                            fontSize: 11,
                                            color: AppColors.textMuted)),
                                ],
                              ),
                            ),
                            Column(
                              children: [
                                _readinessBadge(score),
                                const SizedBox(height: 4),
                                const Text('details →',
                                    style: TextStyle(
                                        fontSize: 10,
                                        color: AppColors.primary)),
                              ],
                            ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
        ),
      ],
    );
  }

  // ── Student detail bottom sheet ───────────────────────────────────────────
  void _showStudentDetail(String studentId) async {
    try {
      final data = await _svc.getStudentDetail(studentId);
      if (!mounted) return;
      showModalBottomSheet(
        context: context,
        isScrollControlled: true,
        shape: const RoundedRectangleBorder(
          borderRadius: BorderRadius.vertical(top: Radius.circular(20)),
        ),
        builder: (_) => _StudentDetailSheet(data: data),
      );
    } catch (_) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Failed to load student details')),
      );
    }
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  Widget _statCard(String label, String value, IconData icon, Color color) =>
      Container(
        decoration: BoxDecoration(
          color: color.withOpacity(0.07),
          borderRadius: BorderRadius.circular(12),
          border: Border.all(color: color.withOpacity(0.2)),
        ),
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          mainAxisAlignment: MainAxisAlignment.spaceBetween,
          children: [
            Icon(icon, color: color, size: 20),
            Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(value,
                    style: TextStyle(
                        fontSize: 22,
                        fontWeight: FontWeight.w800,
                        color: color)),
                Text(label,
                    style: const TextStyle(
                        fontSize: 11, color: AppColors.textSecondary)),
              ],
            ),
          ],
        ),
      );

  Widget _readinessBadge(int score) {
    Color bg, fg;
    String label;
    if (score >= 70) {
      bg = const Color(0xFFDCFCE7); fg = const Color(0xFF15803D); label = 'Ready';
    } else if (score >= 50) {
      bg = const Color(0xFFFEF3C7); fg = const Color(0xFFB45309); label = 'At Risk';
    } else {
      bg = const Color(0xFFFEE2E2); fg = AppColors.scorePoor; label = 'Not Ready';
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration:
          BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text('$label · $score',
          style: TextStyle(
              fontSize: 10, fontWeight: FontWeight.w700, color: fg)),
    );
  }
}

// ── Student detail bottom sheet widget ───────────────────────────────────────
class _StudentDetailSheet extends StatelessWidget {
  final Map<String, dynamic> data;
  const _StudentDetailSheet({required this.data});

  @override
  Widget build(BuildContext context) {
    final student = data['student'] as Map<String, dynamic>? ?? {};
    final bd = data['readinessBreakdown'] as Map<String, dynamic>? ?? {};
    final composite = (data['compositeScore'] as num?)?.toInt() ?? 0;

    return DraggableScrollableSheet(
      initialChildSize: 0.65,
      maxChildSize: 0.9,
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
          Row(
            children: [
              CircleAvatar(
                radius: 24,
                backgroundColor: AppColors.primary.withOpacity(0.1),
                child: Text(
                  ((student['name'] as String?)?.isNotEmpty == true)
                      ? (student['name'] as String)[0].toUpperCase()
                      : '?',
                  style: const TextStyle(
                      color: AppColors.primary,
                      fontWeight: FontWeight.w700,
                      fontSize: 18),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(student['name'] as String? ?? '',
                        style: const TextStyle(
                            fontWeight: FontWeight.w700, fontSize: 16)),
                    Text(student['email'] as String? ?? '',
                        style: const TextStyle(
                            fontSize: 12, color: AppColors.textMuted)),
                  ],
                ),
              ),
              Column(
                children: [
                  Text('$composite',
                      style: const TextStyle(
                          fontSize: 28,
                          fontWeight: FontWeight.w800,
                          color: AppColors.primary)),
                  const Text('/ 100',
                      style:
                          TextStyle(fontSize: 11, color: AppColors.textMuted)),
                ],
              ),
            ],
          ),
          const SizedBox(height: 20),
          const Divider(),
          const SizedBox(height: 16),
          const Text('Readiness Breakdown',
              style: TextStyle(
                  fontWeight: FontWeight.w700,
                  fontSize: 14,
                  color: AppColors.textPrimary)),
          const SizedBox(height: 14),
          _bdRow('Resume Score', bd['resumeScore'], '35%', AppColors.primary),
          _bdRow('Interview Avg', bd['interviewScore'], '30%', const Color(0xFF7C3AED)),
          _bdRow('Gap Closure', bd['gapClosure'], '20%', AppColors.scoreGood),
          _bdRow('Applications', bd['applicationActivity'], '15%', AppColors.scoreFair),
          if (composite < 50) ...[
            const SizedBox(height: 16),
            Container(
              padding: const EdgeInsets.all(14),
              decoration: BoxDecoration(
                color: const Color(0xFFFFF1F2),
                borderRadius: BorderRadius.circular(10),
                border: Border.all(color: AppColors.scorePoor.withOpacity(0.3)),
              ),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text('Why Not Ready',
                      style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: AppColors.scorePoor,
                          fontSize: 13)),
                  const SizedBox(height: 8),
                  if ((bd['resumeScore'] as num? ?? 0) < 50)
                    _reason('Resume ATS score below 50'),
                  if ((bd['interviewScore'] as num? ?? 0) < 50)
                    _reason('No completed mock interview'),
                  if ((bd['gapClosure'] as num? ?? 0) < 30)
                    _reason('Skill-gap roadmap largely incomplete'),
                  if ((bd['applicationActivity'] as num? ?? 0) < 20)
                    _reason('No application activity tracked'),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  Widget _bdRow(String label, dynamic value, String weight, Color color) {
    final v = (value as num?)?.toInt() ?? 0;
    return Padding(
      padding: const EdgeInsets.only(bottom: 12),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(label,
                  style: const TextStyle(
                      fontSize: 13, color: AppColors.textSecondary)),
              Text('$v/100 · $weight',
                  style: TextStyle(
                      fontSize: 11,
                      fontWeight: FontWeight.w600,
                      color: color)),
            ],
          ),
          const SizedBox(height: 4),
          ClipRRect(
            borderRadius: BorderRadius.circular(4),
            child: LinearProgressIndicator(
              value: v / 100,
              minHeight: 7,
              backgroundColor: AppColors.border,
              valueColor: AlwaysStoppedAnimation(color),
            ),
          ),
        ],
      ),
    );
  }

  Widget _reason(String text) => Padding(
        padding: const EdgeInsets.only(bottom: 5),
        child: Row(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('• ',
                style: TextStyle(color: AppColors.scorePoor, fontSize: 13)),
            Expanded(
              child: Text(text,
                  style: const TextStyle(
                      fontSize: 12, color: AppColors.textSecondary)),
            ),
          ],
        ),
      );
}
