import 'package:flutter/material.dart';
import 'package:go_router/go_router.dart';
import 'screens/dashboard_screen.dart';
import 'screens/send_screen.dart';
import 'screens/history_screen.dart';
import 'screens/batch_explorer_screen.dart';

void main() {
  runApp(const ZKWalletApp());
}

final GoRouter _router = GoRouter(
  initialLocation: '/',
  routes: [
    GoRoute(path: '/', builder: (context, state) => const DashboardScreen()),
    GoRoute(path: '/send', builder: (context, state) => const SendScreen()),
    GoRoute(path: '/history', builder: (context, state) => const HistoryScreen()),
    GoRoute(path: '/batches', builder: (context, state) => const BatchExplorerScreen()),
  ],
);

class ZKWalletApp extends StatelessWidget {
  const ZKWalletApp({super.key});

  @override
  Widget build(BuildContext context) {
    return MaterialApp.router(
      routerConfig: _router,
      theme: ThemeData(
        useMaterial3: true,
        colorSchemeSeed: Colors.deepPurple,
        brightness: Brightness.light,
      ),
      debugShowCheckedModeBanner: false,
    );
  }
}