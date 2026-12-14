import 'package:firebase_core/firebase_core.dart';
import 'package:flutter/material.dart';
import 'core/services/auth_service.dart';
import 'core/services/notification_service.dart';
import 'core/models/user_model.dart';
import 'features/auth/screens/login_screen.dart';
import 'features/auth/screens/register_screen.dart';
import 'features/dashboard/screens/dashboard_screen.dart';
import 'features/jobs/screens/job_board_screen.dart';
import 'features/tracker/screens/kanban_screen.dart';
import 'features/interview/screens/interview_screen.dart';
import 'features/interview/screens/interview_history_screen.dart';
import 'features/notifications/screens/notifications_screen.dart';
import 'features/resume/screens/upload_resume_screen.dart';
import 'features/documents/screens/documents_screen.dart';
import 'features/officer/screens/officer_dashboard_screen.dart';
import 'shared/theme/app_theme.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();

  // Firebase init — gracefully skip if google-services.json is not present
  try {
    await Firebase.initializeApp();
    await NotificationService.initialize();
  } catch (e) {
    debugPrint('[Firebase] Init skipped (not configured): $e');
  }

  runApp(const CareerLaunchApp());
}

class CareerLaunchApp extends StatelessWidget {
  const CareerLaunchApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      title: 'CareerLaunch',
      theme: AppTheme.light,
      debugShowCheckedModeBanner: false,
      home: const _Splash(),
    );
  }
}

// ── Splash / auth gate ────────────────────────────────────────────────────────
class _Splash extends StatefulWidget {
  const _Splash();

  @override
  State<_Splash> createState() => _SplashState();
}

class _SplashState extends State<_Splash> {
  final _auth = AuthService();
  UserModel? _user;
  bool _checked = false;

  @override
  void initState() {
    super.initState();
    _check();
  }

  Future<void> _check() async {
    final user = await _auth.getMe();
    setState(() { _user = user; _checked = true; });
    if (user != null) {
      try { await NotificationService.registerTokenWithApi(); } catch (_) {}
    }
  }

  @override
  Widget build(BuildContext context) {
    if (!_checked) {
      return Scaffold(
        body: Center(
          child: Column(
            mainAxisAlignment: MainAxisAlignment.center,
            children: [
              Container(
                padding: const EdgeInsets.all(16),
                decoration: BoxDecoration(
                  color: AppColors.primary,
                  borderRadius: BorderRadius.circular(16),
                ),
                child: const Icon(Icons.rocket_launch,
                    color: Colors.white, size: 40),
              ),
              const SizedBox(height: 20),
              const Text(
                'CareerLaunch',
                style: TextStyle(
                    fontSize: 28,
                    fontWeight: FontWeight.w700,
                    color: AppColors.textPrimary),
              ),
              const SizedBox(height: 8),
              const Text(
                'Resume · Interview · Placement',
                style: TextStyle(
                    color: AppColors.textMuted, fontSize: 14),
              ),
              const SizedBox(height: 40),
              const CircularProgressIndicator(color: AppColors.primary),
            ],
          ),
        ),
      );
    }

    if (_user == null) return _AuthFlow(onLogin: (u) => setState(() => _user = u));
    return _MainShell(user: _user!, onLogout: () => setState(() => _user = null));
  }
}

// ── Auth flow ─────────────────────────────────────────────────────────────────
class _AuthFlow extends StatefulWidget {
  final void Function(UserModel) onLogin;

  const _AuthFlow({required this.onLogin});

  @override
  State<_AuthFlow> createState() => _AuthFlowState();
}

class _AuthFlowState extends State<_AuthFlow> {
  bool _showRegister = false;

  @override
  Widget build(BuildContext context) {
    final auth = AuthService();
    if (_showRegister) {
      return RegisterScreen(
        onRegister: () async {
          final u = await auth.getMe();
          if (u != null && mounted) widget.onLogin(u);
        },
        onGoLogin: () => setState(() => _showRegister = false),
      );
    }
    return LoginScreen(
      onLogin: () async {
        final u = await auth.getMe();
        if (u != null && mounted) widget.onLogin(u);
      },
      onGoRegister: () => setState(() => _showRegister = true),
    );
  }
}

// ── Main shell with bottom nav ────────────────────────────────────────────────
class _MainShell extends StatefulWidget {
  final UserModel user;
  final VoidCallback onLogout;

  const _MainShell({required this.user, required this.onLogout});

  @override
  State<_MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<_MainShell> {
  int _selectedIndex = 0;
  String? _analysisResumeId;

  void _goToAnalysis(String resumeId) {
    setState(() { _analysisResumeId = resumeId; _selectedIndex = 0; });
  }

  List<Widget> get _screens => [
        DashboardScreen(
          user: widget.user,
          onNavigateToUpload: () => setState(() => _selectedIndex = 1),
          onNavigateToAnalysis: _goToAnalysis,
          onNavigateToJobs: () => setState(() => _selectedIndex = 2),
          onNavigateToInterview: () => setState(() => _selectedIndex = 4),
        ),
        const UploadResumeScreen(),
        const JobBoardScreen(),
        const KanbanScreen(),
        const InterviewScreen(),
        const InterviewHistoryScreen(),
        const DocumentsScreen(),
        if (widget.user.isOfficer) const OfficerDashboardScreen(),
        const NotificationsScreen(),
      ];

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      body: IndexedStack(
        index: _selectedIndex,
        children: _screens,
      ),
      bottomNavigationBar: NavigationBar(
        selectedIndex: _selectedIndex,
        onDestinationSelected: (i) => setState(() => _selectedIndex = i),
        destinations: [
          const NavigationDestination(
            icon: Icon(Icons.home_outlined),
            selectedIcon: Icon(Icons.home),
            label: 'Home',
          ),
          const NavigationDestination(
            icon: Icon(Icons.upload_file_outlined),
            selectedIcon: Icon(Icons.upload_file),
            label: 'Upload',
          ),
          const NavigationDestination(
            icon: Icon(Icons.work_outline),
            selectedIcon: Icon(Icons.work),
            label: 'Jobs',
          ),
          const NavigationDestination(
            icon: Icon(Icons.view_kanban_outlined),
            selectedIcon: Icon(Icons.view_kanban),
            label: 'Tracker',
          ),
          const NavigationDestination(
            icon: Icon(Icons.chat_bubble_outline),
            selectedIcon: Icon(Icons.chat_bubble),
            label: 'Interview',
          ),
          const NavigationDestination(
            icon: Icon(Icons.history_outlined),
            selectedIcon: Icon(Icons.history),
            label: 'History',
          ),
          const NavigationDestination(
            icon: Icon(Icons.description_outlined),
            selectedIcon: Icon(Icons.description),
            label: 'Docs',
          ),
          if (widget.user.isOfficer)
            const NavigationDestination(
              icon: Icon(Icons.bar_chart_outlined),
              selectedIcon: Icon(Icons.bar_chart),
              label: 'Officer',
            ),
          const NavigationDestination(
            icon: Icon(Icons.notifications_outlined),
            selectedIcon: Icon(Icons.notifications),
            label: 'Alerts',
          ),
        ],
      ),
    );
  }
}
