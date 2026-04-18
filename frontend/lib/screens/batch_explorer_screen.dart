import 'package:flutter/material.dart';
import '../services/api_service.dart';

class BatchExplorerScreen extends StatelessWidget {
  const BatchExplorerScreen({super.key});

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text("L1 Batch Explorer")),
      body: FutureBuilder<List<dynamic>>(
        // Req 13: Using getBatches()
        future: ApiService().getBatches(),
        builder: (context, snapshot) {
          if (!snapshot.hasData) return const Center(child: CircularProgressIndicator());
          
          return ListView.builder(
            itemCount: snapshot.data!.length,
            itemBuilder: (context, index) {
              final batch = snapshot.data![index];
              return Card(
                child: ListTile(
                  // Req 8: Using batch_index from schema
                  title: Text("Batch Index: ${batch['batch_index']}"),
                  subtitle: Text("Hash: ${batch['batch_hash'].substring(0, 10)}..."),
                  onTap: () {
                    // Logic to navigate to batch details if needed
                  },
                ),
              );
            },
          );
        },
      ),
    );
  }
}