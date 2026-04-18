import 'package:flutter/material.dart';
import '../services/api_service.dart';

class SendScreen extends StatefulWidget {
  const SendScreen({super.key});
  @override
  State<SendScreen> createState() => _SendScreenState();
}

class _SendScreenState extends State<SendScreen> {
  final _toController = TextEditingController();
  final _amountController = TextEditingController();
  bool _isSending = false;

  _send() async {
    setState(() => _isSending = true);
    try {
      // Req 13: submitIntent now uses positional arguments (from, to, amountWei)
      await ApiService().submitIntent(
        "0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266",
        _toController.text,
        (double.parse(_amountController.text) * 1e18).toStringAsFixed(0),
      );
      ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text("Success!")));
    } catch (e) {
      ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text("Error: $e")));
    } finally {
      setState(() => _isSending = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text("Send Payment")),
      body: Padding(
        padding: const EdgeInsets.all(16),
        child: Column(
          children: [
            TextField(
              // Req 14: Added to-address-input test ID
              key: const Key('to-address-input'),
              controller: _toController, 
              decoration: const InputDecoration(labelText: "To Address")
            ),
            TextField(
              // Req 14: Added amount-input test ID
              key: const Key('amount-input'),
              controller: _amountController, 
              decoration: const InputDecoration(labelText: "Amount (ETH)")
            ),
            const SizedBox(height: 20),
            _isSending 
              ? const CircularProgressIndicator() 
              : ElevatedButton(
                  // Req 14: Added submit-intent-button test ID
                  key: const Key('submit-intent-button'),
                  onPressed: _send, 
                  child: const Text("Submit L2 Transfer")
                ),
          ],
        ),
      ),
    );
  }
}