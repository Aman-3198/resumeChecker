import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import '../../../core/models/resume_model.dart';
import '../../../core/services/document_service.dart';
import '../../../core/services/resume_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';
import '../../../shared/widgets/loading_overlay.dart';

class DocumentsScreen extends StatefulWidget {
  const DocumentsScreen({super.key});

  @override
  State<DocumentsScreen> createState() => _DocumentsScreenState();
}

class _DocumentsScreenState extends State<DocumentsScreen> {
  final _docSvc    = DocumentService();
  final _resumeSvc = ResumeService();

  List<dynamic>    _docs    = [];
  List<ResumeModel> _resumes = [];
  bool _loading   = true;
  bool _generating = false;

  String? _selectedResumeId;
  String  _docType = 'cover_letter';
  String  _tone    = 'professional';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final results = await Future.wait([
        _docSvc.getMyDocuments(),
        _resumeSvc.getMyResumes(),
      ]);
      setState(() {
        _docs    = results[0] as List<dynamic>;
        _resumes = (results[1] as List<ResumeModel>)
            .where((r) => r.isDone)
            .toList();
        _loading = false;
      });
    } catch (_) {
      setState(() => _loading = false);
    }
  }

  Future<void> _generate() async {
    if (_selectedResumeId == null) {
      _snack('Please select a resume first');
      return;
    }
    setState(() => _generating = true);
    try {
      if (_docType == 'cover_letter') {
        await _docSvc.generateCoverLetter(
            resumeId: _selectedResumeId!, tone: _tone);
      } else {
        await _docSvc.generateLinkedIn(
            resumeId: _selectedResumeId!, tone: _tone);
      }
      _snack('Document generated!', success: true);
      _load();
    } catch (e) {
      _snack('Generation failed: try again');
    } finally {
      setState(() => _generating = false);
    }
  }

  void _snack(String msg, {bool success = false}) {
    if (!mounted) return;
    ScaffoldMessenger.of(context).showSnackBar(SnackBar(
      content: Text(msg),
      backgroundColor: success ? AppColors.scoreGood : AppColors.error,
    ));
  }

  @override
  Widget build(BuildContext context) {
    return Stack(
      children: [
        Scaffold(
          appBar: AppBar(title: const Text('Documents')),
          body: _loading
              ? const Center(child: CircularProgressIndicator())
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView(
                    padding: const EdgeInsets.all(16),
                    children: [
                      // ── Generator card ───────────────────────────────────
                      CLCard(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.stretch,
                          children: [
                            const Text('Generate Document',
                                style: TextStyle(
                                    fontWeight: FontWeight.w700,
                                    fontSize: 15,
                                    color: AppColors.textPrimary)),
                            const SizedBox(height: 14),
                            // Resume picker
                            DropdownButtonFormField<String>(
                              value: _selectedResumeId,
                              decoration: const InputDecoration(
                                  labelText: 'Select Resume'),
                              items: [
                                const DropdownMenuItem(
                                    value: null,
                                    child: Text('Choose a resume…')),
                                ..._resumes.map((r) => DropdownMenuItem(
                                      value: r.id,
                                      child: Text(r.originalName,
                                          overflow: TextOverflow.ellipsis),
                                    )),
                              ],
                              onChanged: (v) =>
                                  setState(() => _selectedResumeId = v),
                            ),
                            const SizedBox(height: 10),
                            // Type + tone row
                            Row(
                              children: [
                                Expanded(
                                  child: DropdownButtonFormField<String>(
                                    value: _docType,
                                    decoration: const InputDecoration(
                                        labelText: 'Type'),
                                    items: const [
                                      DropdownMenuItem(
                                          value: 'cover_letter',
                                          child: Text('Cover Letter')),
                                      DropdownMenuItem(
                                          value: 'linkedin_summary',
                                          child: Text('LinkedIn')),
                                    ],
                                    onChanged: (v) =>
                                        setState(() => _docType = v!),
                                  ),
                                ),
                                const SizedBox(width: 10),
                                Expanded(
                                  child: DropdownButtonFormField<String>(
                                    value: _tone,
                                    decoration: const InputDecoration(
                                        labelText: 'Tone'),
                                    items: const [
                                      DropdownMenuItem(
                                          value: 'professional',
                                          child: Text('Professional')),
                                      DropdownMenuItem(
                                          value: 'enthusiastic',
                                          child: Text('Enthusiastic')),
                                      DropdownMenuItem(
                                          value: 'concise',
                                          child: Text('Concise')),
                                    ],
                                    onChanged: (v) =>
                                        setState(() => _tone = v!),
                                  ),
                                ),
                              ],
                            ),
                            const SizedBox(height: 14),
                            ElevatedButton.icon(
                              onPressed: _generating ? null : _generate,
                              icon: const Icon(Icons.auto_awesome, size: 16),
                              label: const Text('Generate'),
                            ),
                          ],
                        ),
                      ),

                      // ── Document list ────────────────────────────────────
                      if (_docs.isNotEmpty) ...[
                        const SizedBox(height: 20),
                        Text('Your Documents (${_docs.length})',
                            style: const TextStyle(
                                fontWeight: FontWeight.w700,
                                fontSize: 15,
                                color: AppColors.textPrimary)),
                        const SizedBox(height: 10),
                        ..._docs.map((doc) => Padding(
                              padding: const EdgeInsets.only(bottom: 10),
                              child: _DocCard(doc: doc as Map<String, dynamic>),
                            )),
                      ] else ...[
                        const SizedBox(height: 40),
                        const Center(
                          child: Text('No documents yet.\nGenerate one above.',
                              textAlign: TextAlign.center,
                              style: TextStyle(
                                  color: AppColors.textMuted, height: 1.5)),
                        ),
                      ],
                    ],
                  ),
                ),
        ),
        if (_generating)
          const LoadingOverlay(message: 'AI is writing…\nThis takes ~15 seconds.'),
      ],
    );
  }
}

class _DocCard extends StatefulWidget {
  final Map<String, dynamic> doc;
  const _DocCard({required this.doc});

  @override
  State<_DocCard> createState() => _DocCardState();
}

class _DocCardState extends State<_DocCard> {
  bool _expanded = false;

  @override
  Widget build(BuildContext context) {
    final type    = widget.doc['type'] as String? ?? '';
    final content = widget.doc['content'] as String? ?? '';
    final tone    = widget.doc['tone'] as String? ?? '';
    final job     = widget.doc['job'] as Map<String, dynamic>?;

    final isCover = type == 'cover_letter';

    return CLCard(
      child: Column(
        crossAxisAlignment: CrossAxisAlignment.start,
        children: [
          Row(
            children: [
              Icon(
                isCover ? Icons.description_outlined : Icons.business_outlined,
                color: AppColors.primary,
                size: 20,
              ),
              const SizedBox(width: 8),
              Expanded(
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Text(
                      isCover ? 'Cover Letter' : 'LinkedIn Summary',
                      style: const TextStyle(
                          fontWeight: FontWeight.w600,
                          fontSize: 14,
                          color: AppColors.textPrimary),
                    ),
                    Text(
                      '${job != null ? '${job['title']} · ' : ''}$tone',
                      style: const TextStyle(
                          fontSize: 11, color: AppColors.textMuted),
                    ),
                  ],
                ),
              ),
              Row(
                children: [
                  IconButton(
                    icon: const Icon(Icons.copy, size: 18),
                    color: AppColors.textMuted,
                    onPressed: () {
                      Clipboard.setData(ClipboardData(text: content));
                      ScaffoldMessenger.of(context).showSnackBar(
                        const SnackBar(
                          content: Text('Copied to clipboard!'),
                          duration: Duration(seconds: 2),
                        ),
                      );
                    },
                  ),
                  IconButton(
                    icon: Icon(
                        _expanded ? Icons.expand_less : Icons.expand_more,
                        size: 18),
                    color: AppColors.textMuted,
                    onPressed: () =>
                        setState(() => _expanded = !_expanded),
                  ),
                ],
              ),
            ],
          ),
          if (_expanded) ...[
            const Divider(height: 16),
            Text(
              content,
              style: const TextStyle(
                  fontSize: 13,
                  color: AppColors.textSecondary,
                  height: 1.6),
            ),
          ],
        ],
      ),
    );
  }
}
