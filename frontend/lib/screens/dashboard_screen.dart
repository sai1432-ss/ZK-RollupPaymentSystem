import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import '../services/api_service.dart';

class DashboardScreen extends StatefulWidget {
  const DashboardScreen({super.key});
  @override
  State<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends State<DashboardScreen> {
  final ApiService _api = ApiService();
  String _address = "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266";
  Map<String, dynamic>? _state;
  bool _isSyncing = false;

  @override
  void initState() {
    super.initState();
    _loadState();
  }

  Future<void> _loadState() async {
    setState(() => _isSyncing = true);
    try {
      // Req 13: Changed to getRollupState()
      final s = await _api.getRollupState();
      setState(() => _state = s);
    } catch (e) {
      debugPrint("API Error: $e");
    } finally {
      setState(() => _isSyncing = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Text("Rollup Dashboard"),
        actions: [
          IconButton(
            // Req 14: Added refresh-button test ID
            key: const Key('refresh-button'),
            icon: const Icon(Icons.refresh),
            onPressed: _isSyncing ? null : _loadState,
          )
        ],
      ),
      body: Padding(
        padding: const EdgeInsets.all(16.0),
        child: Column(
          children: [
            Card(
              child: ListTile(
                leading: const Icon(Icons.numbers),
                title: const Text("Current State Root"),
                subtitle: Text(_state?['currentStateRoot'] ?? "Syncing..."),
              ),
            ),
            const SizedBox(height: 20),
            TextField(
              // Req 14: Added wallet-address-input test ID
              key: const Key('wallet-address-input'),
              decoration: const InputDecoration(
                labelText: "Active Wallet Address",
                border: OutlineInputBorder(),
              ),
              controller: TextEditingController(text: _address),
              onChanged: (v) => _address = v,
            ),
            const Expanded(child: SizedBox()),
            ElevatedButton(
              onPressed: () => context.push('/send'),
              child: const Text("Go to Send Screen"),
            ),
          ],
        ),
      ),
    );
  }
}