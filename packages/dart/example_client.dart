import 'package:testagram_api/testagram_api.dart';

/// Example Main API client construction for a Flutter integration.
TestagramApiClient createMainApiClient({
  required Future<String?> Function({bool forceRefresh}) accessToken,
}) {
  return TestagramApiClient(
    baseUri: Uri.parse('https://api.blueski.top'),
    tokenProvider: accessToken,
  );
}

/// The shared Dart client uses Main routes, not retired Backend endpoints.
Future<Map<String, dynamic>> loadMainAccount(
  TestagramApiClient client,
) {
  return client.getMe();
}
