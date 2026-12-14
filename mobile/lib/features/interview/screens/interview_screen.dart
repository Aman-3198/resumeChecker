import 'package:flutter/material.dart';
import 'package:speech_to_text/speech_to_text.dart';
import 'package:flutter_tts/flutter_tts.dart';
import '../../../core/models/interview_session_model.dart';
import '../../../core/models/resume_model.dart';
import '../../../core/services/interview_service.dart';
import '../../../core/services/resume_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';
import '../../../shared/widgets/loading_overlay.dart';
import '../../../shared/widgets/score_ring.dart';

enum _Phase { setup, question, evaluation, report }

class InterviewScreen extends StatefulWidget {
  const InterviewScreen({super.key});

  @override
  State<InterviewScreen> createState() => _InterviewScreenState();
}

class _InterviewScreenState extends State<InterviewScreen> {
  final _svc = InterviewService();
  final _resumeSvc = ResumeService();
  final _tts = FlutterTts();
  final _stt = SpeechToText();
  final _answerCtrl = TextEditingController();

  List<ResumeModel> _resumes = [];
  String _targetRole = '';
  String? _selectedResumeId;
  String _mode = 'text';
  int _numQ = 5;

  InterviewSessionModel? _session;
  int _currentQIdx = 0;
  AnswerEvaluation? _evaluation;
  bool _loading = false;
  bool _listening = false;
  _Phase _phase = _Phase.setup;

  @override
  void initState() {
    super.initState();
    _resumeSvc.getMyResumes().then((r) {
      setState(() => _resumes = r.where((x) => x.isDone).toList());
    });
    _tts.setLanguage('en-US');
    _tts.setSpeechRate(0.5);
  }

  @override
  void dispose() {
    _answerCtrl.dispose();
    _tts.stop();
    _stt.stop();
    super.dispose();
  }

  Future<void> _start() async {
    if (_targetRole.trim().isEmpty) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Enter a target role')),
      );
      return;
    }
    setState(() => _loading = true);
    try {
      final session = await _svc.startSession(
        targetRole: _targetRole.trim(),
        resumeId: _selectedResumeId,
        mode: _mode,
        numQuestions: _numQ,
      );
      setState(() {
        _session = session;
        _currentQIdx = 0;
        _evaluation = null;
        _phase = _Phase.question;
      });
      if (_mode == 'voice' && session.questions.isNotEmpty) {
        await _tts.speak(session.questions.first);
      }
    } catch (e) {
      _snack('Failed to start: $e', error: true);
    } finally {
      setState(() => _loading = false);
    }
  }

  Future<void> _submit() async {
    final answer = _answerCtrl.text.trim();
    if (answer.isEmpty) {
      _snack('Please provide an answer');
      return;
    }
    setState(() => _loading = true);
    try {
      final eval = await _svc.submitAnswer(
        sessionId: _session!.id,
        questionIndex: _currentQIdx,
        answer: answer,
      );
      setState(() {
        _evaluation = eval;
        _phase = _Phase.evaluation;
      });
    } catch (e) {
      _snack('Submit failed: $e', error: true);
    } finally {
      setState(() => _loading = false);
    }
  }

  void _next() {
    final nextIdx = _currentQIdx + 1;
    if (nextIdx < (_session?.questions.length ?? 0)) {
      setState(() {
        _currentQIdx = nextIdx;
        _evaluation = null;
        _answerCtrl.clear();
        _phase = _Phase.question;
      });
      if (_mode == 'voice') {
        _tts.speak(_session!.questions[nextIdx]);
      }
    } else {
      _complete();
    }
  }

  Future<void> _complete() async {
    setState(() => _loading = true);
    try {
      final completed = await _svc.completeSession(_session!.id);
      setState(() { _session = completed; _phase = _Phase.report; });
    } catch (e) {
      _snack('Complete failed: $e', error: true);
    } finally {
      setState(() => _loading = false);
    }
  }

  void _reset() {
    setState(() {
      _session = null;
      _currentQIdx = 0;
      _evaluation = null;
      _answerCtrl.clear();
      _phase = _Phase.setup;
    });
  }

  Future<void> _toggleVoice() async {
    if (_listening) {
      await _stt.stop();
      setState(() => _listening = false);
      return;
    }
    final available = await _stt.initialize();
    if (!available) {
      _snack('Voice not available on this device');
      return;
    }
    _stt.listen(
      onResult: (r) {
        setState(() => _answerCtrl.text = r.recognizedWords);
      },
      listenFor: const Duration(seconds: 60),
    );
    setState(() => _listening = true);
  }

  void _snack(String msg, {bool error = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(msg),
      backgroundColor: error ? AppColors.error : null,
    ));
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Scaffold(
          appBar: AppBar(
            title: const Text('Mock Interview'),
            actions: [
              if (_phase != _Phase.setup)
                TextButton(onPressed: _reset, child: const Text('Restart')),
            ],
          ),
          body: SafeArea(
            child: _buildBody(),
          ),
        ),
        if (_loading)
          const LoadingOverlay(message: 'AI is thinking...')
      ],
    );
  }

  Widget _buildBody() {
    return switch (_phase) {
      _Phase.setup => _buildSetup(),
      _Phase.question => _buildQuestion(),
      _Phase.evaluation => _buildEvaluation(),
      _Phase.report => _buildReport(),
    };
  }

  // ── Setup ────────────────────────────────────────────────────────────────────
  Widget _buildSetup() {
    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          const Text(
            'Configure Interview',
            style: TextStyle(
              fontSize: 20,
              fontWeight: FontWeight.w700,
              color: AppColors.textPrimary,
            ),
          ),
          const SizedBox(height: 4),
          const Text(
            'AI will ask adaptive questions and evaluate each answer.',
            style: TextStyle(color: AppColors.textSecondary, fontSize: 13),
          ),
          const SizedBox(height: 20),
          TextField(
            decoration: const InputDecoration(
              labelText: 'Target Role *',
              hintText: 'e.g. Frontend Developer',
            ),
            onChanged: (v) => setState(() => _targetRole = v),
          ),
          const SizedBox(height: 14),
          DropdownButtonFormField<String>(
            value: _selectedResumeId,
            decoration: const InputDecoration(labelText: 'Resume (improves questions)'),
            items: [
              const DropdownMenuItem(
                  value: null, child: Text('No resume selected')),
              ..._resumes.map(
                (r) => DropdownMenuItem(
                  value: r.id,
                  child: Text(
                    r.originalName,
                    overflow: TextOverflow.ellipsis,
                  ),
                ),
              ),
            ],
            onChanged: (v) => setState(() => _selectedResumeId = v),
          ),
          const SizedBox(height: 14),
          Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  value: _mode,
                  decoration: const InputDecoration(labelText: 'Mode'),
                  items: const [
                    DropdownMenuItem(value: 'text', child: Text('Text')),
                    DropdownMenuItem(value: 'voice', child: Text('Voice')),
                  ],
                  onChanged: (v) => setState(() => _mode = v!),
                ),
              ),
              const SizedBox(width: 14),
              Expanded(
                child: DropdownButtonFormField<int>(
                  value: _numQ,
                  decoration: const InputDecoration(labelText: 'Questions'),
                  items: [3, 5, 7, 10]
                      .map((n) =>
                          DropdownMenuItem(value: n, child: Text('$n')))
                      .toList(),
                  onChanged: (v) => setState(() => _numQ = v!),
                ),
              ),
            ],
          ),
          const SizedBox(height: 28),
          ElevatedButton(
            onPressed: _loading || _targetRole.trim().isEmpty ? null : _start,
            child: const Text('Start Interview'),
          ),
        ],
      ),
    );
  }

  // ── Question ─────────────────────────────────────────────────────────────────
  Widget _buildQuestion() {
    final question = _session!.questions[_currentQIdx];
    final total = _session!.questions.length;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text(
                'Question ${_currentQIdx + 1} of $total',
                style: const TextStyle(
                    color: AppColors.textMuted, fontSize: 13),
              ),
              LinearProgressIndicator(
                value: (_currentQIdx + 1) / total,
                backgroundColor: AppColors.border,
                color: AppColors.primary,
              ).andWidth(context),
            ],
          ),
          const SizedBox(height: 16),
          CLCard(
            color: const Color(0xFFEFF6FF),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Question',
                  style: TextStyle(
                    fontSize: 11,
                    fontWeight: FontWeight.w600,
                    color: AppColors.primary,
                    letterSpacing: 0.5,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  question,
                  style: const TextStyle(
                    fontSize: 16,
                    fontWeight: FontWeight.w600,
                    color: AppColors.textPrimary,
                    height: 1.4,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 16),
          TextField(
            controller: _answerCtrl,
            maxLines: 6,
            decoration: const InputDecoration(
              hintText: 'Type your answer here...',
              alignLabelWithHint: true,
            ),
          ),
          const SizedBox(height: 10),
          if (_mode == 'voice')
            OutlinedButton.icon(
              onPressed: _toggleVoice,
              icon: Icon(_listening ? Icons.mic_off : Icons.mic),
              label: Text(_listening ? 'Stop Recording' : 'Record Voice'),
              style: OutlinedButton.styleFrom(
                foregroundColor: _listening ? AppColors.error : AppColors.primary,
              ),
            ),
          const SizedBox(height: 14),
          ElevatedButton(
            onPressed: _loading ? null : _submit,
            child: const Text('Submit Answer'),
          ),
        ],
      ),
    );
  }

  // ── Evaluation ───────────────────────────────────────────────────────────────
  Widget _buildEvaluation() {
    final eval = _evaluation!;
    final isLast = _currentQIdx == (_session!.questions.length - 1);

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          CLCard(
            child: Column(
              children: [
                Text(
                  'Score: ${eval.overallScore.toStringAsFixed(1)}/10',
                  style: const TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w700,
                    color: AppColors.primary,
                  ),
                ),
                const SizedBox(height: 16),
                Row(
                  mainAxisAlignment: MainAxisAlignment.spaceEvenly,
                  children: [
                    _scoreDot('Clarity', eval.scores.clarity),
                    _scoreDot('Technical', eval.scores.technicalDepth),
                    _scoreDot('Structure', eval.scores.structure),
                    _scoreDot('Confidence', eval.scores.confidence),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          CLCard(
            color: const Color(0xFFF0FDF4),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Feedback',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    color: AppColors.scoreGood,
                  ),
                ),
                const SizedBox(height: 6),
                Text(
                  eval.feedback,
                  style: const TextStyle(
                    fontSize: 14,
                    height: 1.5,
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 20),
          ElevatedButton(
            onPressed: _loading
                ? null
                : (isLast ? _complete : _next),
            child: Text(isLast ? 'Complete & Get Report' : 'Next Question →'),
          ),
        ],
      ),
    );
  }

  // ── Report ───────────────────────────────────────────────────────────────────
  Widget _buildReport() {
    final fb = _session!.finalFeedback;
    final score = _session!.overallScore ?? 0;

    return SingleChildScrollView(
      padding: const EdgeInsets.all(20),
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.stretch,
        children: [
          Center(
            child: Column(
              children: [
                const Icon(Icons.check_circle, size: 56, color: AppColors.scoreGood),
                const SizedBox(height: 10),
                const Text(
                  'Interview Complete!',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 16),
                ScoreRing(score: score, size: 110, lineWidth: 10, label: 'Overall'),
              ],
            ),
          ),
          const SizedBox(height: 20),
          if (fb?.strengths.isNotEmpty == true)
            CLCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '✅ Strengths',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: AppColors.scoreGood,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ...fb!.strengths.map((s) => Padding(
                        padding: const EdgeInsets.only(bottom: 4),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('• ',
                                style: TextStyle(color: AppColors.scoreGood)),
                            Expanded(
                              child: Text(s,
                                  style: const TextStyle(
                                      fontSize: 13,
                                      color: AppColors.textSecondary)),
                            ),
                          ],
                        ),
                      )),
                ],
              ),
            ),
          const SizedBox(height: 10),
          if (fb?.areasToImprove.isNotEmpty == true)
            CLCard(
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  const Text(
                    '📈 Areas to Improve',
                    style: TextStyle(
                      fontWeight: FontWeight.w700,
                      color: AppColors.scoreFair,
                    ),
                  ),
                  const SizedBox(height: 8),
                  ...fb!.areasToImprove.map((a) => Padding(
                        padding: const EdgeInsets.only(bottom: 4),
                        child: Row(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            const Text('• ',
                                style:
                                    TextStyle(color: AppColors.scoreFair)),
                            Expanded(
                              child: Text(a,
                                  style: const TextStyle(
                                      fontSize: 13,
                                      color: AppColors.textSecondary)),
                            ),
                          ],
                        ),
                      )),
                ],
              ),
            ),
          if (fb?.overallComment.isNotEmpty == true) ...[
            const SizedBox(height: 10),
            CLCard(
              child: Text(
                fb!.overallComment,
                style: const TextStyle(
                    fontSize: 14, height: 1.6,
                    color: AppColors.textSecondary),
              ),
            ),
          ],
          const SizedBox(height: 24),
          ElevatedButton(
            onPressed: _reset,
            child: const Text('Start New Interview'),
          ),
        ],
      ),
    );
  }

  Widget _scoreDot(String label, double score) {
    final color = score >= 7
        ? AppColors.scoreGood
        : score >= 5
            ? AppColors.scoreFair
            : AppColors.scorePoor;
    return Column(
      children: [
        Text(
          score.toStringAsFixed(1),
          style: TextStyle(
              fontSize: 20, fontWeight: FontWeight.w700, color: color),
        ),
        Text(
          label,
          style: const TextStyle(fontSize: 11, color: AppColors.textMuted),
        ),
      ],
    );
  }
}

// Extension helper for progress bar width
extension _WidgetX on Widget {
  Widget andWidth(BuildContext context) {
    return SizedBox(width: MediaQuery.of(context).size.width * 0.35, child: this);
  }
}
