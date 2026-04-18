import 'package:flutter/material.dart';
import '../services/api_service.dart';

class HistoryScreen extends StatefulWidget {
  const HistoryScreen({super.key});
  @override
  State<HistoryScreen> createState() => _HistoryScreenState();
}

class _HistoryScreenState extends State<HistoryScreen> {
  String? _filterAddress;

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text("Transaction History")),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(8.0),
            child: TextField(
              // Req 14: Added history-filter-input test ID
              key: const Key('history-filter-input'),
              decoration: const InputDecoration(labelText: "Filter by address"),
              onChanged: (v) => setState(() => _filterAddress = v.isEmpty ? null : v),
            ),
          ),
          Expanded(
            child: FutureBuilder<List<dynamic>>(
              future: ApiService().getIntents(address: _filterAddress),
              builder: (context, snapshot) {
                if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
                return ListView.builder(
                  itemCount: snapshot.data!.length,
                  itemBuilder: (context, i) {
                    final tx = snapshot.data![i];
                    return ListTile(
                      title: Text("To: ${tx['to_address']}"),
                      // Req 8: Using amount_wei from schema
                      subtitle: Text("Status: ${tx['status']}"),
                      trailing: Text("${(double.parse(tx['amount_wei']) / 1e18).toStringAsFixed(4)} ETH"),
                    );
                  },
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}