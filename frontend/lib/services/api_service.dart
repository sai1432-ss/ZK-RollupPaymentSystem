import 'dart:convert';
import 'package:http/http.dart' as http;

class ApiService {
  // Requirement: Must be configurable via --dart-define=API_BASE_URL
  static const String baseUrl = String.fromEnvironment(
    'API_BASE_URL',
    defaultValue: 'http://localhost:4000/api', // Default from requirement image
  );

  /// 1. Requirement: Future<Map<String, dynamic>> getDeposit(String address)
  Future<Map<String, dynamic>> getDeposit(String address) async {
    final response = await http.get(Uri.parse('$baseUrl/deposits/$address'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to fetch deposit');
    }
  }

  /// 2. Requirement: Future<Map<String, dynamic>> getRollupState()
  Future<Map<String, dynamic>> getRollupState() async {
    final response = await http.get(Uri.parse('$baseUrl/state'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to fetch rollup state');
    }
  }

  /// 3. Requirement: Future<Map<String, dynamic>> submitIntent(String from, String to, String amountWei)
  Future<Map<String, dynamic>> submitIntent(String from, String to, String amountWei) async {
    final response = await http.post(
      Uri.parse('$baseUrl/intents'),
      headers: {'Content-Type': 'application/json'},
      body: jsonEncode({
        'fromAddress': from,
        'toAddress': to,
        'amountWei': amountWei,
      }),
    );

    if (response.statusCode == 201) {
      return jsonDecode(response.body);
    } else {
      final error = jsonDecode(response.body);
      throw Exception(error['error'] ?? 'Insufficient on-chain deposit');
    }
  }

  /// 4. Requirement: Future<List<dynamic>> getIntents({String? address, String? status})
  Future<List<dynamic>> getIntents({String? address, String? status}) async {
    String url = '$baseUrl/intents?';
    if (address != null) url += 'address=$address&';
    if (status != null) url += 'status=$status';

    final response = await http.get(Uri.parse(url));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['intents'] as List<dynamic>;
    } else {
      throw Exception('Failed to fetch intents');
    }
  }

  /// 5. Requirement: Future<List<dynamic>> getBatches()
  Future<List<dynamic>> getBatches() async {
    final response = await http.get(Uri.parse('$baseUrl/batches'));
    if (response.statusCode == 200) {
      final data = jsonDecode(response.body);
      return data['batches'] as List<dynamic>;
    } else {
      throw Exception('Failed to fetch batches');
    }
  }

  /// 6. Requirement: Future<Map<String, dynamic>> getBatchDetail(int batchIndex)
  Future<Map<String, dynamic>> getBatchDetail(int batchIndex) async {
    final response = await http.get(Uri.parse('$baseUrl/batches/$batchIndex'));
    if (response.statusCode == 200) {
      return jsonDecode(response.body);
    } else {
      throw Exception('Failed to fetch batch details');
    }
  }
}