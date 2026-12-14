import 'dart:async';
import 'package:flutter/material.dart';
import 'package:percent_indicator/percent_indicator.dart';
import 'package:url_launcher/url_launcher.dart';
import '../../../core/models/resume_model.dart';
import '../../../core/services/resume_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';
import '../../../shared/widgets/score_ring.dart';

class AnalysisScreen extends StatefulWidget {
  final String resumeId;

  const AnalysisScreen({super.key, required this.resumeId});

  @override
  State<AnalysisScreen> createState() => _AnalysisScreenState();
}

class _AnalysisScreenState extends State<AnalysisScreen> {
  final _svc = ResumeService();
  Map<String, dynamic>? _analysisData;
  bool _loading = true;
  bool _polling = false;
  Timer? _pollTimer;
  int _pollCount = 0;

  @override
  void initState() {
    super.initState();
    _fetchAnalysis();
  }

  @override
  void dispose() {
    _pollTimer?.cancel();
    super.dispose();
  }

  Future<void> _fetchAnalysis() async {
    try {
      final data = await _svc.getAnalysis(widget.resumeId);
      final resume = ResumeModel.fromJson(data['resume'] as Map<String, dynamic>);

      if (mounted) {
        setState(() {
          _analysisData = data;
          _loading = false;
          _polling = resume.isProcessing;
        });

        if (resume.isProcessing && !_polling) {
          _startPolling();
        } else if (resume.isDone || resume.isFailed) {
          _stopPolling();
        }
      }
    } catch (e) {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _startPolling() {
    _polling = true;
    _pollTimer?.cancel();
    _pollTimer = Timer.periodic(const Duration(seconds: 5), (_) async {
      _pollCount++;
      if (_pollCount > 60) { // give up after 5 min
        _stopPolling();
        return;
      }
      await _fetchAnalysis();
    });
  }

  void _stopPolling() {
    _pollTimer?.cancel();
    _polling = false;
    _pollCount = 0;
  }

  @override
  Widget build(BuildContext context) {
    if (_loading) {
      return Scaffold(
        appBar: AppBar(title: const Text('Analysis')),
        body: const Center(child: CircularProgressIndicator()),
      );
    }

    final data = _analysisData;
    if (data == null) {
      return Scaffold(
        appBar: AppBar(title: const Text('Analysis')),
        body: const Center(child: Text('Analysis not found.')),
      );
    }

    final resume = ResumeModel.fromJson(data['resume'] as Map<String, dynamic>);

    // ── Still processing ──────────────────────────────────────────────────────
    if (resume.isProcessing) {
      return Scaffold(
        appBar: AppBar(title: const Text('Analysing…')),
        body: _buildProcessingView(),
      );
    }

    // ── Failed ────────────────────────────────────────────────────────────────
    if (resume.isFailed) {
      return Scaffold(
        appBar: AppBar(title: const Text('Analysis Failed')),
        body: Center(
          child: Padding(
            padding: const EdgeInsets.all(24),
            child: Column(
              mainAxisAlignment: MainAxisAlignment.center,
              children: [
                const Icon(Icons.error_outline, size: 52, color: AppColors.error),
                const SizedBox(height: 12),
                const Text(
                  'Analysis failed',
                  style: TextStyle(
                    fontSize: 20,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  resume.analysisError ?? 'An unknown error occurred.',
                  textAlign: TextAlign.center,
                  style: const TextStyle(
                      color: AppColors.textSecondary, fontSize: 13),
                ),
                const SizedBox(height: 24),
                ElevatedButton(
                  onPressed: () => Navigator.of(context).pop(),
                  child: const Text('Go Back'),
                ),
              ],
            ),
          ),
        ),
      );
    }

    // ── Done ──────────────────────────────────────────────────────────────────
    final roadmap   = data['roadmap'] as Map<String, dynamic>?;
    final matchList = (data['matches'] as List<dynamic>?)
            ?.map((e) => e as Map<String, dynamic>)
            .toList() ??
        [];

    return DefaultTabController(
      length: 4,
      child: Scaffold(
        appBar: AppBar(
          title: Text(resume.originalName, overflow: TextOverflow.ellipsis),
          bottom: const TabBar(
            isScrollable: true,
            tabs: [
              Tab(text: 'Score'),
              Tab(text: 'Improvements'),
              Tab(text: 'Roadmap'),
              Tab(text: 'Matches'),
            ],
          ),
        ),
        body: TabBarView(
          children: [
            _buildScoreTab(resume),
            _buildSuggestionsTab(resume),
            _buildRoadmapTab(roadmap),
            _buildMatchesTab(matchList),
          ],
        ),
      ),
    );
  }

  // ── Processing view ───────────────────────────────────────────────────────
  Widget _buildProcessingView() {
    final steps = ['Extracting text', 'ATS scoring', 'Gap mapping', 'Job matching'];
    final currentStep = (_pollCount % steps.length);

    return Center(
      child: Padding(
        padding: const EdgeInsets.all(32),
        child: Column(
          mainAxisAlignment: MainAxisAlignment.center,
          children: [
            const CircularProgressIndicator(
              color: AppColors.primary,
              strokeWidth: 3,
            ),
            const SizedBox(height: 28),
            const Text(
              'Analysing your resume…',
              style: TextStyle(
                fontSize: 20,
                fontWeight: FontWeight.w700,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 8),
            Text(
              steps[currentStep],
              style: const TextStyle(
                  color: AppColors.primary,
                  fontWeight: FontWeight.w600,
                  fontSize: 14),
            ),
            const SizedBox(height: 24),
            const Text(
              'This takes 30–60 seconds.\nPlease keep the app open.',
              textAlign: TextAlign.center,
              style: TextStyle(color: AppColors.textMuted, fontSize: 13, height: 1.5),
            ),
            const SizedBox(height: 32),
            // Step indicators
            Wrap(
              spacing: 8,
              runSpacing: 8,
              alignment: WrapAlignment.center,
              children: steps.asMap().entries.map((e) {
                final done = e.key < currentStep;
                final active = e.key == currentStep;
                return AnimatedContainer(
                  duration: const Duration(milliseconds: 300),
                  padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
                  decoration: BoxDecoration(
                    color: done
                        ? AppColors.scoreGood.withOpacity(0.15)
                        : active
                            ? AppColors.primary.withOpacity(0.1)
                            : AppColors.border,
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Row(
                    mainAxisSize: MainAxisSize.min,
                    children: [
                      if (done)
                        const Icon(Icons.check, size: 12, color: AppColors.scoreGood),
                      if (active)
                        const SizedBox(
                          width: 10,
                          height: 10,
                          child: CircularProgressIndicator(
                              strokeWidth: 1.5, color: AppColors.primary),
                        ),
                      if (!done && !active)
                        const Icon(Icons.circle_outlined,
                            size: 10, color: AppColors.textMuted),
                      const SizedBox(width: 6),
                      Text(
                        e.value,
                        style: TextStyle(
                          fontSize: 11,
                          fontWeight: active ? FontWeight.w600 : FontWeight.normal,
                          color: done
                              ? AppColors.scoreGood
                              : active
                                  ? AppColors.primary
                                  : AppColors.textMuted,
                        ),
                      ),
                    ],
                  ),
                );
              }).toList(),
            ),
          ],
        ),
      ),
    );
  }

  // ── Score tab ─────────────────────────────────────────────────────────────
  Widget _buildScoreTab(ResumeModel resume) {
    final bd = resume.scoreBreakdown;
    return SingleChildScrollView(
      padding: const EdgeInsets.all(16),
      child: Column(
        children: [
          CLCard(
            child: Column(
              children: [
                Center(
                  child: ScoreRing(
                    score: resume.atsScore ?? 0,
                    size: 120,
                    lineWidth: 11,
                    label: 'ATS Score',
                  ),
                ),
                if (resume.skills.isNotEmpty) ...[
                  const SizedBox(height: 16),
                  const Align(
                    alignment: Alignment.centerLeft,
                    child: Text(
                      'Detected Skills',
                      style: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 13,
                          color: AppColors.textPrimary),
                    ),
                  ),
                  const SizedBox(height: 8),
                  Wrap(
                    spacing: 6,
                    runSpacing: 6,
                    children: resume.skills
                        .map((s) => _skillChip(s))
                        .toList(),
                  ),
                ],
              ],
            ),
          ),
          if (bd != null) ...[
            const SizedBox(height: 14),
            CLCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    'Score Breakdown',
                    style: TextStyle(
                        fontWeight: FontWeight.w700,
                        fontSize: 14,
                        color: AppColors.textPrimary),
                  ),
                  const SizedBox(height: 14),
                  _breakdownRow('Keywords', bd.keywords.score, bd.keywords.max, AppColors.primary),
                  _breakdownRow('Formatting', bd.formatting.score, bd.formatting.max, const Color(0xFF7C3AED)),
                  _breakdownRow('Impact', bd.impact.score, bd.impact.max, AppColors.scoreGood),
                  _breakdownRow('Structure', bd.structure.score, bd.structure.max, AppColors.scoreFair),
                  _breakdownRow('Relevance', bd.relevance.score, bd.relevance.max, AppColors.scorePoor),
                ],
              ),
            ),
          ],
          if (resume.rejectionReasons.isNotEmpty) ...[
            const SizedBox(height: 14),
            CLCard(
              color: const Color(0xFFFFF1F2),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Row(
                    children: [
                      Icon(Icons.warning_amber_outlined,
                          color: AppColors.error, size: 18),
                      SizedBox(width: 6),
                      Text(
                        'Rejection Risks',
                        style: TextStyle(
                          fontWeight: FontWeight.w700,
                          color: AppColors.error,
                          fontSize: 14,
                        ),
                      ),
                    ],
                  ),
                  const SizedBox(height: 10),
                  ...resume.rejectionReasons.asMap().entries.map((e) =>
                      Padding(
                        padding: const EdgeInsets.only(bottom: 8),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            CircleAvatar(
                              radius: 9,
                              backgroundColor: AppColors.error,
                              child: Text(
                                '${e.key + 1}',
                                style: const TextStyle(
                                    fontSize: 10,
                                    color: Colors.white,
                                    fontWeight: FontWeight.bold),
                              ),
                            ),
                            const SizedBox(width: 8),
                            Expanded(
                              child: Text(
                                e.value,
                                style: const TextStyle(
                                    fontSize: 13,
                                    color: AppColors.textSecondary,
                                    height: 1.4),
                              ),
                            ),
                          ],
                        ),
                      )),
                ],
              ),
            ),
          ],
        ],
      ),
    );
  }

  // ── Suggestions tab ───────────────────────────────────────────────────────
  Widget _buildSuggestionsTab(ResumeModel resume) {
    if (resume.suggestions.isEmpty) {
      return const Center(
        child: Text('No suggestions — resume looks great!',
            style: TextStyle(color: AppColors.textMuted)),
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: resume.suggestions.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (_, i) => _SuggestionTile(item: resume.suggestions[i]),
    );
  }

  // ── Roadmap tab ───────────────────────────────────────────────────────────
  Widget _buildRoadmapTab(Map<String, dynamic>? roadmap) {
    if (roadmap == null) {
      return const Center(
        child: Text('Roadmap not ready yet.',
            style: TextStyle(color: AppColors.textMuted)),
      );
    }
    final items = (roadmap['items'] as List<dynamic>? ?? [])
        .map((e) => e as Map<String, dynamic>)
        .toList();
    final pct = (roadmap['gapClosurePercent'] as num?)?.toInt() ?? 0;

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        CLCard(
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Row(
                mainAxisAlignment: MainAxisAlignment.spaceBetween,
                children: [
                  const Text('Gap Closure',
                      style: TextStyle(
                          fontWeight: FontWeight.w700,
                          fontSize: 14,
                          color: AppColors.textPrimary)),
                  Text('$pct%',
                      style: const TextStyle(
                          fontWeight: FontWeight.w700,
                          color: AppColors.primary)),
                ],
              ),
              const SizedBox(height: 10),
              LinearPercentIndicator(
                lineHeight: 8,
                percent: pct / 100,
                backgroundColor: AppColors.border,
                progressColor: AppColors.primary,
                barRadius: const Radius.circular(4),
                padding: EdgeInsets.zero,
              ),
              const SizedBox(height: 8),
              Row(
                children: [
                  _statPill('Have', '${roadmap['skillsAlreadyHave'] ?? 0}', AppColors.scoreGood),
                  const SizedBox(width: 8),
                  _statPill('Need', '${roadmap['totalSkillsRequired'] ?? 0}', AppColors.scoreFair),
                ],
              ),
            ],
          ),
        ),
        const SizedBox(height: 14),
        ...items.map((item) => Padding(
              padding: const EdgeInsets.only(bottom: 10),
              child: _RoadmapTile(item: item),
            )),
      ],
    );
  }

  // ── Matches tab ───────────────────────────────────────────────────────────
  Widget _buildMatchesTab(List<Map<String, dynamic>> matches) {
    if (matches.isEmpty) {
      return const Center(
        child: Text('No matches yet.',
            style: TextStyle(color: AppColors.textMuted)),
      );
    }
    return ListView.separated(
      padding: const EdgeInsets.all(16),
      itemCount: matches.length,
      separatorBuilder: (_, __) => const SizedBox(height: 10),
      itemBuilder: (_, i) => _MatchTile(match: matches[i]),
    );
  }

  // ── Helpers ───────────────────────────────────────────────────────────────
  Widget _skillChip(String skill) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
        decoration: BoxDecoration(
          color: const Color(0xFFEFF6FF),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(skill,
            style: const TextStyle(
                fontSize: 11,
                color: AppColors.primary,
                fontWeight: FontWeight.w500)),
      );

  Widget _breakdownRow(String label, int score, int max, Color color) {
    final pct = max > 0 ? score / max : 0.0;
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
              Text('$score/$max',
                  style: TextStyle(
                      fontSize: 12,
                      fontWeight: FontWeight.w600,
                      color: color)),
            ],
          ),
          const SizedBox(height: 4),
          LinearPercentIndicator(
            lineHeight: 7,
            percent: pct.clamp(0.0, 1.0),
            backgroundColor: AppColors.border,
            progressColor: color,
            barRadius: const Radius.circular(4),
            padding: EdgeInsets.zero,
          ),
        ],
      ),
    );
  }

  Widget _statPill(String label, String value, Color color) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 10, vertical: 4),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(
          '$label: $value',
          style: TextStyle(fontSize: 12, fontWeight: FontWeight.w600, color: color),
        ),
      );
}

// ── Suggestion tile ───────────────────────────────────────────────────────────
class _SuggestionTile extends StatefulWidget {
  final SuggestionModel item;
  const _SuggestionTile({required this.item});

  @override
  State<_SuggestionTile> createState() => _SuggestionTileState();
}

class _SuggestionTileState extends State<_SuggestionTile> {
  bool _expanded = false;

  Color get _borderColor {
    switch (widget.item.severity) {
      case 'critical': return AppColors.error.withOpacity(0.3);
      case 'major':    return AppColors.scoreFair.withOpacity(0.4);
      default:         return AppColors.border;
    }
  }

  Color get _bgColor {
    switch (widget.item.severity) {
      case 'critical': return const Color(0xFFFFF1F2);
      case 'major':    return const Color(0xFFFFFBEB);
      default:         return Colors.white;
    }
  }

  @override
  Widget build(BuildContext context) {
    return GestureDetector(
      onTap: () => setState(() => _expanded = !_expanded),
      child: AnimatedContainer(
        duration: const Duration(milliseconds: 200),
        decoration: BoxDecoration(
          color: _bgColor,
          border: Border.all(color: _borderColor),
          borderRadius: BorderRadius.circular(12),
        ),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Padding(
              padding: const EdgeInsets.all(14),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Row(
                    children: [
                      _SeverityBadge(severity: widget.item.severity),
                      const SizedBox(width: 8),
                      Text('Line ${widget.item.lineNumber}',
                          style: const TextStyle(
                              fontSize: 11, color: AppColors.textMuted)),
                      const Spacer(),
                      Icon(_expanded ? Icons.expand_less : Icons.expand_more,
                          size: 18, color: AppColors.textMuted),
                    ],
                  ),
                  const SizedBox(height: 8),
                  Text(
                    widget.item.originalText,
                    style: const TextStyle(
                      fontSize: 13,
                      color: AppColors.textSecondary,
                      decoration: TextDecoration.lineThrough,
                      decorationColor: AppColors.error,
                    ),
                  ),
                  const SizedBox(height: 4),
                  Text(
                    widget.item.problem,
                    style: const TextStyle(
                        fontSize: 12, color: AppColors.textMuted),
                  ),
                ],
              ),
            ),
            if (_expanded)
              Container(
                width: double.infinity,
                margin: const EdgeInsets.fromLTRB(14, 0, 14, 14),
                padding: const EdgeInsets.all(12),
                decoration: BoxDecoration(
                  color: const Color(0xFFF0FDF4),
                  borderRadius: BorderRadius.circular(8),
                  border: Border.all(
                      color: AppColors.scoreGood.withOpacity(0.3)),
                ),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    const Text('✅ Suggested rewrite',
                        style: TextStyle(
                            fontSize: 11,
                            fontWeight: FontWeight.w700,
                            color: AppColors.scoreGood)),
                    const SizedBox(height: 6),
                    Text(widget.item.improvedRewrite,
                        style: const TextStyle(
                            fontSize: 13,
                            color: Color(0xFF166534),
                            height: 1.4)),
                  ],
                ),
              ),
          ],
        ),
      ),
    );
  }
}

class _SeverityBadge extends StatelessWidget {
  final String severity;
  const _SeverityBadge({required this.severity});

  @override
  Widget build(BuildContext context) {
    Color bg, fg;
    switch (severity) {
      case 'critical': bg = const Color(0xFFFEE2E2); fg = AppColors.error; break;
      case 'major':    bg = const Color(0xFFFEF3C7); fg = const Color(0xFFB45309); break;
      default:         bg = Colors.grey.shade100; fg = Colors.grey.shade600;
    }
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
      decoration: BoxDecoration(color: bg, borderRadius: BorderRadius.circular(20)),
      child: Text(severity,
          style: TextStyle(fontSize: 10, fontWeight: FontWeight.w700, color: fg)),
    );
  }
}

// ── Roadmap tile ──────────────────────────────────────────────────────────────
class _RoadmapTile extends StatefulWidget {
  final Map<String, dynamic> item;
  const _RoadmapTile({required this.item});

  @override
  State<_RoadmapTile> createState() => _RoadmapTileState();
}

class _RoadmapTileState extends State<_RoadmapTile> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final priority = widget.item['priority'] as String? ?? 'medium';
    final skill    = widget.item['skill'] as String? ?? '';
    final resources = (widget.item['resources'] as List<dynamic>? ?? [])
        .map((e) => e as Map<String, dynamic>)
        .toList();

    Color priorityColor;
    switch (priority) {
      case 'high':   priorityColor = AppColors.error; break;
      case 'low':    priorityColor = AppColors.scoreGood; break;
      default:       priorityColor = AppColors.scoreFair;
    }

    return CLCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          GestureDetector(
            onTap: () => setState(() => _expanded = !_expanded),
            child: Row(
              children: [
                Container(
                  width: 7,
                  height: 7,
                  decoration: BoxDecoration(
                    color: priorityColor,
                    shape: BoxShape.circle,
                  ),
                ),
                const SizedBox(width: 10),
                Expanded(
                  child: Text(skill,
                      style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          fontSize: 14,
                          color: AppColors.textPrimary)),
                ),
                Container(
                  padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
                  decoration: BoxDecoration(
                    color: priorityColor.withOpacity(0.1),
                    borderRadius: BorderRadius.circular(20),
                  ),
                  child: Text(priority,
                      style: TextStyle(
                          fontSize: 10,
                          fontWeight: FontWeight.w700,
                          color: priorityColor)),
                ),
                const SizedBox(width: 6),
                Icon(_expanded ? Icons.expand_less : Icons.expand_more,
                    size: 18, color: AppColors.textMuted),
              ],
            ),
          ),
          if (_expanded && resources.isNotEmpty) ...[
            const SizedBox(height: 10),
            const Divider(height: 1),
            const SizedBox(height: 10),
            const Text('Resources',
                style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textMuted,
                    letterSpacing: 0.4)),
            const SizedBox(height: 6),
            ...resources.map((r) => Padding(
                  padding: const EdgeInsets.only(bottom: 8),
                  child: GestureDetector(
                    onTap: () async {
                      final uri = Uri.tryParse(r['url'] as String? ?? '');
                      if (uri != null) await launchUrl(uri);
                    },
                    child: Row(
                      children: [
                        const Text('🔗 ', style: TextStyle(fontSize: 13)),
                        Expanded(
                          child: Text(
                            r['name'] as String? ?? '',
                            style: const TextStyle(
                                fontSize: 13,
                                color: AppColors.primary,
                                decoration: TextDecoration.underline),
                          ),
                        ),
                        Text(
                          '${r['estimatedHours']}h',
                          style: const TextStyle(
                              fontSize: 11, color: AppColors.textMuted),
                        ),
                      ],
                    ),
                  ),
                )),
          ],
        ],
      ),
    );
  }
}

// ── Match tile ────────────────────────────────────────────────────────────────
class _MatchTile extends StatefulWidget {
  final Map<String, dynamic> match;
  const _MatchTile({required this.match});

  @override
  State<_MatchTile> createState() => _MatchTileState();
}

class _MatchTileState extends State<_MatchTile> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final score = (widget.match['score'] as num?)?.toInt() ?? 0;
    final job   = widget.match['job'] as Map<String, dynamic>? ?? {};
    final reasons = (widget.match['reasons'] as List<dynamic>?)?.cast<String>() ?? [];
    final matched = (widget.match['matchedSkills'] as List<dynamic>?)?.cast<String>() ?? [];
    final missing = (widget.match['missingSkills'] as List<dynamic>?)?.cast<String>() ?? [];

    Color scoreColor;
    if (score >= 70)      scoreColor = AppColors.scoreGood;
    else if (score >= 50) scoreColor = AppColors.scoreFair;
    else                  scoreColor = AppColors.scorePoor;

    return CLCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          GestureDetector(
            onTap: () => setState(() => _expanded = !_expanded),
            child: Row(
              children: [
                Expanded(
                  child: Column(
                    crossAxisAlignment: CrossAxisAlignment.start,
                    children: [
                      Text(job['title'] as String? ?? 'Unknown',
                          style: const TextStyle(
                              fontWeight: FontWeight.w700,
                              fontSize: 14,
                              color: AppColors.textPrimary)),
                      Text(job['company'] as String? ?? '',
                          style: const TextStyle(
                              fontSize: 12,
                              color: AppColors.textSecondary)),
                    ],
                  ),
                ),
                Column(
                  children: [
                    Text('$score%',
                        style: TextStyle(
                            fontSize: 22,
                            fontWeight: FontWeight.w800,
                            color: scoreColor)),
                    Text('match',
                        style: const TextStyle(
                            fontSize: 10,
                            color: AppColors.textMuted)),
                  ],
                ),
                const SizedBox(width: 6),
                Icon(_expanded ? Icons.expand_less : Icons.expand_more,
                    size: 18, color: AppColors.textMuted),
              ],
            ),
          ),
          // Score bar
          const SizedBox(height: 8),
          LinearPercentIndicator(
            lineHeight: 5,
            percent: score / 100,
            backgroundColor: AppColors.border,
            progressColor: scoreColor,
            barRadius: const Radius.circular(4),
            padding: EdgeInsets.zero,
          ),
          if (_expanded) ...[
            const SizedBox(height: 12),
            if (reasons.isNotEmpty) ...[
              const Text('Why it matches',
                  style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                      color: AppColors.textSecondary)),
              const SizedBox(height: 4),
              ...reasons.map((r) => Padding(
                    padding: const EdgeInsets.only(bottom: 3),
                    child: Text('✓ $r',
                        style: const TextStyle(
                            fontSize: 12, color: AppColors.textSecondary)),
                  )),
            ],
            if (matched.isNotEmpty) ...[
              const SizedBox(height: 8),
              const Text('Skills you have',
                  style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                      color: AppColors.scoreGood)),
              const SizedBox(height: 4),
              Wrap(
                spacing: 6,
                runSpacing: 4,
                children: matched
                    .map((s) => _chip(s, AppColors.scoreGood))
                    .toList(),
              ),
            ],
            if (missing.isNotEmpty) ...[
              const SizedBox(height: 8),
              const Text('Skills to learn',
                  style: TextStyle(
                      fontWeight: FontWeight.w700,
                      fontSize: 12,
                      color: AppColors.scorePoor)),
              const SizedBox(height: 4),
              Wrap(
                spacing: 6,
                runSpacing: 4,
                children: missing
                    .map((s) => _chip(s, AppColors.scorePoor))
                    .toList(),
              ),
            ],
          ],
        ],
      ),
    );
  }

  Widget _chip(String label, Color color) => Container(
        padding: const EdgeInsets.symmetric(horizontal: 7, vertical: 2),
        decoration: BoxDecoration(
          color: color.withOpacity(0.1),
          borderRadius: BorderRadius.circular(20),
        ),
        child: Text(label,
            style: TextStyle(fontSize: 11, color: color, fontWeight: FontWeight.w500)),
      );
}
