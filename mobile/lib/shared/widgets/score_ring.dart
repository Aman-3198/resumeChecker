import 'package:flutter/material.dart';
import 'package:percent_indicator/percent_indicator.dart';
import '../theme/app_theme.dart';

class ScoreRing extends StatelessWidget {
  final int score;
  final double size;
  final double lineWidth;
  final String? label;

  const ScoreRing({
    super.key,
    required this.score,
    this.size = 100,
    this.lineWidth = 10,
    this.label,
  });

  Color get _color {
    if (score >= 70) return AppColors.scoreGood;
    if (score >= 50) return AppColors.scoreFair;
    return AppColors.scorePoor;
  }

  String get _statusLabel {
    if (score >= 70) return 'Good';
    if (score >= 50) return 'Fair';
    return 'Weak';
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      mainAxisSize: MainAxisSize.min,
      children: [
        CircularPercentIndicator(
          radius: size / 2,
          lineWidth: lineWidth,
          percent: score / 100,
          backgroundColor: AppColors.border,
          progressColor: _color,
          circularStrokeCap: CircularStrokeCap.round,
          center: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              Text(
                '$score',
                style: TextStyle(
                  fontSize: size * 0.28,
                  fontWeight: FontWeight.w700,
                  color: _color,
                ),
              ),
              Text(
                '/100',
                style: TextStyle(
                  fontSize: size * 0.1,
                  color: AppColors.textMuted,
                ),
              ),
            ],
          ),
        ),
        if (label != null) ...[
          const SizedBox(height: 8),
          Text(
            label!,
            style: const TextStyle(
              fontSize: 13,
              fontWeight: FontWeight.w600,
              color: AppColors.textSecondary,
            ),
          ),
          Text(
            _statusLabel,
            style: TextStyle(
              fontSize: 12,
              fontWeight: FontWeight.w500,
              color: _color,
            ),
          ),
        ],
      ],
    );
  }
}
