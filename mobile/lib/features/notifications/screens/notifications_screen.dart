import 'package:flutter/material.dart';
import 'package:firebase_messaging/firebase_messaging.dart';
import '../../../core/api/api_client.dart';
import '../../../shared/theme/app_theme.dart';
import '../../../shared/widgets/cl_card.dart';

class NotificationsScreen extends StatefulWidget {
  const NotificationsScreen({super.key});

  @override
  State<NotificationsScreen> createState() => _NotificationsScreenState();
}

class _NotificationsScreenState extends State<NotificationsScreen> {
  String? _token;
  bool _loadingTest = false;
  final List<Map<String, String>> _received = [];

  @override
  void initState() {
    super.initState();
    _loadToken();

    // Listen for foreground messages (supplementary — notifications are shown
    // by NotificationService already, but we also display them in this list)
    FirebaseMessaging.onMessage.listen((msg) {
      if (mounted) {
        setState(() {
          _received.insert(0, {
            'title': msg.notification?.title ?? '',
            'body': msg.notification?.body ?? '',
            'type': msg.data['type'] ?? 'unknown',
          });
        });
      }
    });
  }

  Future<void> _loadToken() async {
    final t = await FirebaseMessaging.instance.getToken();
    if (mounted) setState(() => _token = t);
  }

  Future<void> _sendTest() async {
    setState(() => _loadingTest = true);
    try {
      await ApiClient.instance.post('/notifications/test');
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          const SnackBar(
            content: Text('Test push sent — check your device or server console'),
            backgroundColor: AppColors.scoreGood,
          ),
        );
      }
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(
          SnackBar(content: Text('Failed: $e'), backgroundColor: AppColors.error),
        );
      }
    } finally {
      setState(() => _loadingTest = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Push Notifications')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          CLCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'FCM Device Token',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 15,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 8),
                Text(
                  _token ?? 'Loading...',
                  style: const TextStyle(
                    fontSize: 11,
                    fontFamily: 'monospace',
                    color: AppColors.textSecondary,
                  ),
                ),
              ],
            ),
          ),
          const SizedBox(height: 14),
          CLCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text(
                  'Alert Settings',
                  style: TextStyle(
                    fontWeight: FontWeight.w700,
                    fontSize: 15,
                    color: AppColors.textPrimary,
                  ),
                ),
                const SizedBox(height: 10),
                const Text(
                  'You receive a push notification when a new job listing '
                  'matches your profile with a score ≥ 70.',
                  style: TextStyle(
                    fontSize: 13,
                    color: AppColors.textSecondary,
                    height: 1.5,
                  ),
                ),
                const SizedBox(height: 14),
                ElevatedButton.icon(
                  onPressed: _loadingTest ? null : _sendTest,
                  icon: const Icon(Icons.send, size: 16),
                  label: const Text('Send Test Push'),
                ),
              ],
            ),
          ),
          if (_received.isNotEmpty) ...[
            const SizedBox(height: 20),
            const Text(
              'Received This Session',
              style: TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: 15,
                color: AppColors.textPrimary,
              ),
            ),
            const SizedBox(height: 10),
            ..._received.map(
              (n) => Padding(
                padding: const EdgeInsets.only(bottom: 8),
                child: CLCard(
                  child: Row(
                    children: [
                      const Icon(Icons.notifications_active,
                          color: AppColors.primary, size: 20),
                      const SizedBox(width: 10),
                      Expanded(
                        child: Column(
                          crossAxisAlignment: CrossAxisAlignment.start,
                          children: [
                            Text(
                              n['title'] ?? '',
                              style: const TextStyle(
                                fontWeight: FontWeight.w600,
                                fontSize: 13,
                              ),
                            ),
                            Text(
                              n['body'] ?? '',
                              style: const TextStyle(
                                fontSize: 12,
                                color: AppColors.textSecondary,
                              ),
                            ),
                          ],
                        ),
                      ),
                    ],
                  ),
                ),
              ),
            ),
          ],
        ],
      ),
    );
  }
}
