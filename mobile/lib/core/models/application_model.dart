import 'job_model.dart';

class ApplicationModel {
  final String id;
  final String status;
  final String? notes;
  final JobModel? job;
  final int sortOrder;
  final DateTime createdAt;

  const ApplicationModel({
    required this.id,
    required this.status,
    this.notes,
    this.job,
    required this.sortOrder,
    required this.createdAt,
  });

  factory ApplicationModel.fromJson(Map<String, dynamic> json) =>
      ApplicationModel(
        id: json['_id'] as String,
        status: json['status'] as String? ?? 'saved',
        notes: json['notes'] as String?,
        job: json['job'] != null
            ? JobModel.fromJson(json['job'] as Map<String, dynamic>)
            : null,
        sortOrder: (json['sortOrder'] as num?)?.toInt() ?? 0,
        createdAt: DateTime.tryParse(json['createdAt'] as String? ?? '') ??
            DateTime.now(),
      );

  ApplicationModel copyWith({String? status}) => ApplicationModel(
        id: id,
        status: status ?? this.status,
        notes: notes,
        job: job,
        sortOrder: sortOrder,
        createdAt: createdAt,
      );
}

class KanbanColumns {
  final List<ApplicationModel> saved;
  final List<ApplicationModel> applied;
  final List<ApplicationModel> interview;
  final List<ApplicationModel> offer;
  final List<ApplicationModel> rejected;

  const KanbanColumns({
    required this.saved,
    required this.applied,
    required this.interview,
    required this.offer,
    required this.rejected,
  });

  factory KanbanColumns.fromJson(Map<String, dynamic> json) {
    List<ApplicationModel> _parse(String key) =>
        (json[key] as List<dynamic>? ?? [])
            .map((e) => ApplicationModel.fromJson(e as Map<String, dynamic>))
            .toList();

    return KanbanColumns(
      saved: _parse('saved'),
      applied: _parse('applied'),
      interview: _parse('interview'),
      offer: _parse('offer'),
      rejected: _parse('rejected'),
    );
  }

  List<ApplicationModel> get(String status) {
    switch (status) {
      case 'applied':   return applied;
      case 'interview': return interview;
      case 'offer':     return offer;
      case 'rejected':  return rejected;
      default:          return saved;
    }
  }
}
