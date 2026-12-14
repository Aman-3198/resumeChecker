import 'package:flutter/material.dart';
import '../theme/app_theme.dart';

class StatusBadge extends StatelessWidget {
  final String label;
  final Color backgroundColor;
  final Color textColor;

  const StatusBadge({
    super.key,
    required this.label,
    required this.backgroundColor,
    required this.textColor,
  });

  factory StatusBadge.forStatus(String status) {
    switch (status.toLowerCase()) {
      case 'saved':
        return StatusBadge(
          label: 'Saved',
          backgroundColor: Colors.grey.shade100,
          textColor: Colors.grey.shade700,
        );
      case 'applied':
        return StatusBadge(
          label: 'Applied',
          backgroundColor: const Color(0xFFDBEAFE),
          textColor: const Color(0xFF1D4ED8),
        );
      case 'interview':
        return StatusBadge(
          label: 'Interview',
          backgroundColor: const Color(0xFFFEF3C7),
          textColor: const Color(0xFFB45309),
        );
      case 'offer':
        return StatusBadge(
          label: 'Offer 🎉',
          backgroundColor: const Color(0xFFDCFCE7),
          textColor: const Color(0xFF15803D),
        );
      case 'rejected':
        return StatusBadge(
          label: 'Rejected',
          backgroundColor: const Color(0xFFFEE2E2),
          textColor: const Color(0xFFB91C1C),
        );
      default:
        return StatusBadge(
          label: status,
          backgroundColor: Colors.grey.shade100,
          textColor: Colors.grey.shade700,
        );
    }
  }

  factory StatusBadge.forType(String type) {
    switch (type.toLowerCase()) {
      case 'internship':
        return const StatusBadge(
          label: 'Internship',
          backgroundColor: Color(0xFFDBEAFE),
          textColor: Color(0xFF1D4ED8),
        );
      case 'full-time':
        return const StatusBadge(
          label: 'Full-time',
          backgroundColor: Color(0xFFDCFCE7),
          textColor: Color(0xFF15803D),
        );
      default:
        return StatusBadge(
          label: type,
          backgroundColor: Colors.grey.shade100,
          textColor: Colors.grey.shade600,
        );
    }
  }

  @override
  Widget build(BuildContext context) {
    return Container(
      padding: const EdgeInsets.symmetric(horizontal: 8, vertical: 3),
      decoration: BoxDecoration(
        color: backgroundColor,
        borderRadius: BorderRadius.circular(20),
      ),
      child: Text(
        label,
        style: TextStyle(
          fontSize: 11,
          fontWeight: FontWeight.w600,
          color: textColor,
        ),
      ),
    );
  }
}
