import 'package:dio/dio.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';
import '../api/api_client.dart';
import '../models/user_model.dart';

class AuthService {
  static const _storage = FlutterSecureStorage();

  Future<UserModel> login(String email, String password) async {
    final res = await ApiClient.instance.post('/auth/login', data: {
      'email': email,
      'password': password,
    });
    final data = res.data['data'] as Map<String, dynamic>;
    await _storage.write(key: 'jwt_token', value: data['token'] as String);
    return UserModel.fromJson(data['user'] as Map<String, dynamic>);
  }

  Future<UserModel> register(Map<String, dynamic> payload) async {
    final res = await ApiClient.instance.post('/auth/register', data: payload);
    final data = res.data['data'] as Map<String, dynamic>;
    await _storage.write(key: 'jwt_token', value: data['token'] as String);
    return UserModel.fromJson(data['user'] as Map<String, dynamic>);
  }

  Future<UserModel?> getMe() async {
    try {
      final token = await _storage.read(key: 'jwt_token');
      if (token == null) return null;
      final res = await ApiClient.instance.get('/auth/me');
      return UserModel.fromJson(res.data['data'] as Map<String, dynamic>);
    } on DioException {
      return null;
    }
  }

  Future<void> logout() async {
    await _storage.deleteAll();
    ApiClient.reset();
  }

  Future<bool> isLoggedIn() async {
    final token = await _storage.read(key: 'jwt_token');
    return token != null;
  }
}
