import 'package:file_picker/file_picker.dart';
import 'package:flutter/material.dart';
import '../../../core/models/resume_model.dart';
import '../../../core/services/resume_service.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/loading_overlay.dart';
import 'analysis_screen.dart';

const _targetRoles = [
  'Frontend Developer',
  'Backend Developer',
  'Full Stack Developer',
  'Data Scientist',
  'Machine Learning Engineer',
  'DevOps Engineer',
  'Android Developer',
  'iOS Developer',
  'UI/UX Designer',
  'Cloud Engineer',
  'Software Engineer',
  'Product Manager',
];

class UploadResumeScreen extends StatefulWidget {
  const UploadResumeScreen({super.key});

  @override
  State<UploadResumeScreen> createState() => _UploadResumeScreenState();
}

class _UploadResumeScreenState extends State<UploadResumeScreen> {
  PlatformFile? _pickedFile;
  String _selectedRole = '';
  final _customRoleCtrl = TextEditingController();
  bool _useCustomRole = false;
  bool _loading = false;
  String? _error;

  @override
  void dispose() {
    _customRoleCtrl.dispose();
    super.dispose();
  }

  Future<void> _pickFile() async {
    final result = await FilePicker.platform.pickFiles(
      type: FileType.custom,
      allowedExtensions: ['pdf', 'docx'],
      withData: true,
    );
    if (result != null && result.files.isNotEmpty) {
      final f = result.files.first;
      if ((f.size ?? 0) > 5 * 1024 * 1024) {
        setState(() => _error = 'File too large. Maximum 5 MB.');
        return;
      }
      setState(() { _pickedFile = f; _error = null; });
    }
  }

  Future<void> _upload() async {
    final role = _useCustomRole ? _customRoleCtrl.text.trim() : _selectedRole;
    if (_pickedFile == null) {
      setState(() => _error = 'Please select a file first');
      return;
    }
    if (role.isEmpty) {
      setState(() => _error = 'Please select or enter a target role');
      return;
    }
    if (_pickedFile!.path == null) {
      setState(() => _error = 'Could not access file path. Try again.');
      return;
    }

    setState(() { _loading = true; _error = null; });
    try {
      final resume = await ResumeService().uploadResume(
        filePath: _pickedFile!.path!,
        fileName: _pickedFile!.name,
        targetRole: role,
      );

      if (!mounted) return;
      Navigator.of(context).pushReplacement(
        MaterialPageRoute(
          builder: (_) => AnalysisScreen(resumeId: resume.id),
        ),
      );
    } catch (e) {
      setState(() {
        _error = e.toString().contains('413')
            ? 'File too large (max 5 MB)'
            : 'Upload failed. Check your connection.';
      });
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final canUpload = _pickedFile != null &&
        (_useCustomRole
            ? _customRoleCtrl.text.trim().isNotEmpty
            : _selectedRole.isNotEmpty);

    return Stack(
      children: [
        Scaffold(
          appBar: AppBar(title: const Text('Upload Resume')),
          body: SingleChildScrollView(
            padding: const EdgeInsets.all(20),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.stretch,
              children: [
                // ── Hero text ──────────────────────────────────────────────
                const Text(
                  'Get your ATS score',
                  style: TextStyle(
                    fontSize: 22,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 4),
                const Text(
                  'Upload a PDF or DOCX resume and pick a target role.\n'
                  'AI analyses it in ~30 seconds.',
                  style: TextStyle(
                      color: AppColors.textSecondary, fontSize: 13, height: 1.5),
                ),
                const SizedBox(height: 24),

                // ── Drop zone ──────────────────────────────────────────────
                GestureDetector(
                  onTap: _pickFile,
                  child: AnimatedContainer(
                    duration: const Duration(milliseconds: 200),
                    padding: const EdgeInsets.all(28),
                    decoration: BoxDecoration(
                      color: _pickedFile != null
                          ? const Color(0xFFEFF6FF)
                          : AppColors.surface,
                      borderRadius: BorderRadius.circular(16),
                      border: Border.all(
                        color: _pickedFile != null
                            ? AppColors.primary
                            : AppColors.border,
                        width: _pickedFile != null ? 2 : 1.5,
                        style: BorderStyle.solid,
                      ),
                    ),
                    child: _pickedFile == null
                        ? Column(
                            children: const [
                              Icon(Icons.upload_file_outlined,
                                  size: 44, color: AppColors.border),
                              SizedBox(height: 10),
                              Text(
                                'Tap to browse files',
                                style: TextStyle(
                                  fontWeight: FontWeight.w600,
                                  color: AppColors.textSecondary,
                                  fontSize: 15,
                                ),
                              ),
                              SizedBox(height: 4),
                              Text(
                                'PDF or DOCX · max 5 MB',
                                style: TextStyle(
                                    color: AppColors.textMuted, fontSize: 12),
                              ),
                            ],
                          )
                        : Row(
                            children: [
                              Container(
                                width: 44,
                                height: 44,
                                decoration: BoxDecoration(
                                  color: AppColors.primary.withOpacity(0.1),
                                  borderRadius: BorderRadius.circular(10),
                                ),
                                child: const Icon(Icons.description_outlined,
                                    color: AppColors.primary),
                              ),
                              const SizedBox(width: 14),
                              Expanded(
                                child: Column(
                                  crossAxisAlignment: CrossAxisAlignment.start,
                                  children: [
                                    Text(
                                      _pickedFile!.name,
                                      style: const TextStyle(
                                        fontWeight: FontWeight.w600,
                                        fontSize: 14,
                                        color: AppColors.textPrimary,
                                      ),
                                      maxLines: 1,
                                      overflow: TextOverflow.ellipsis,
                                    ),
                                    Text(
                                      '${(_pickedFile!.size / 1024).toStringAsFixed(0)} KB',
                                      style: const TextStyle(
                                        fontSize: 12,
                                        color: AppColors.textMuted,
                                      ),
                                    ),
                                  ],
                                ),
                              ),
                              IconButton(
                                icon: const Icon(Icons.close,
                                    size: 18, color: AppColors.textMuted),
                                onPressed: () =>
                                    setState(() => _pickedFile = null),
                              ),
                            ],
                          ),
                  ),
                ),

                const SizedBox(height: 20),

                // ── Target role picker ─────────────────────────────────────
                const Text(
                  'Target Role',
                  style: TextStyle(
                    fontWeight: FontWeight.w600,
                    fontSize: 14,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  value: _useCustomRole ? 'custom' : (_selectedRole.isEmpty ? null : _selectedRole),
                  decoration: const InputDecoration(hintText: 'Select a role…'),
                  items: [
                    ..._targetRoles.map(
                      (r) => DropdownMenuItem(value: r, child: Text(r)),
                    ),
                    const DropdownMenuItem(
                        value: 'custom', child: Text('Other (type below)')),
                  ],
                  onChanged: (v) {
                    setState(() {
                      if (v == 'custom') {
                        _useCustomRole = true;
                        _selectedRole = '';
                      } else {
                        _useCustomRole = false;
                        _selectedRole = v ?? '';
                      }
                    });
                  },
                ),
                if (_useCustomRole) ...[
                  const SizedBox(height: 10),
                  TextField(
                    controller: _customRoleCtrl,
                    decoration: const InputDecoration(
                      hintText: 'e.g. Blockchain Developer',
                    ),
                    onChanged: (_) => setState(() {}),
                  ),
                ],

                // ── Error message ──────────────────────────────────────────
                if (_error != null) ...[
                  const SizedBox(height: 14),
                  Container(
                    padding: const EdgeInsets.all(12),
                    decoration: BoxDecoration(
                      color: AppColors.error.withOpacity(0.1),
                      borderRadius: BorderRadius.circular(10),
                      border: Border.all(
                          color: AppColors.error.withOpacity(0.3)),
                    ),
                    child: Row(
                      children: [
                        const Icon(Icons.error_outline,
                            color: AppColors.error, size: 18),
                        const SizedBox(width: 8),
                        Expanded(
                          child: Text(_error!,
                              style: const TextStyle(
                                  color: AppColors.error, fontSize: 13)),
                        ),
                      ],
                    ),
                  ),
                ],

                const SizedBox(height: 28),

                // ── Upload button ──────────────────────────────────────────
                ElevatedButton.icon(
                  onPressed: (canUpload && !_loading) ? _upload : null,
                  icon: const Icon(Icons.analytics_outlined, size: 18),
                  label: const Text('Analyse My Resume'),
                  style: ElevatedButton.styleFrom(
                    padding: const EdgeInsets.symmetric(vertical: 16),
                    textStyle: const TextStyle(
                        fontSize: 15, fontWeight: FontWeight.w600),
                  ),
                ),

                const SizedBox(height: 14),
                const Text(
                  '🔒 Your resume is processed securely and never stored as plain text.',
                  textAlign: TextAlign.center,
                  style: TextStyle(fontSize: 11, color: AppColors.textMuted),
                ),
              ],
            ),
          ),
        ),
        if (_loading)
          const LoadingOverlay(message: 'Uploading resume…\nThis takes a moment.'),
      ],
    );
  }
}
