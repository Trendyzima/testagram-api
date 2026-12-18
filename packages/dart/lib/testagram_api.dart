import 'dart:convert';

import 'package:http/http.dart' as http;

/// Resolves the current short-lived Testagram Main Worker access token.
/// Return null only for explicitly public operations.
typedef TestagramTokenProvider = Future<String?> Function();
typedef TestagramTokenRefreshProvider = Future<String?> Function();

class TestagramApiException implements Exception {
  const TestagramApiException({
    required this.message,
    required this.statusCode,
    this.code,
    this.requestId,
    this.body,
  });

  final String message;
  final int statusCode;
  final String? code;
  final String? requestId;
  final Object? body;

  @override
  String toString() => message;
}

/// Shared transport for the canonical Testagram Main Worker API.
///
/// Main owns authentication, account identity, Blogger OAuth and synchronization,
/// canonical posts, feeds and media lifecycle. This client never calls Google or
/// Blogger directly and never creates a competing API runtime.
class TestagramApiClient {
  TestagramApiClient({
    required Uri baseUri,
    required TestagramTokenProvider tokenProvider,
    TestagramTokenRefreshProvider? refreshTokenProvider,
    http.Client? httpClient,
  })  : _baseUri = _validateBaseUri(baseUri),
        _tokenProvider = tokenProvider,
        _refreshTokenProvider = refreshTokenProvider,
        _http = httpClient ?? http.Client();

  final Uri _baseUri;
  final TestagramTokenProvider _tokenProvider;
  final TestagramTokenRefreshProvider? _refreshTokenProvider;
  final http.Client _http;

  static Uri _validateBaseUri(Uri uri) {
    if (!uri.isAbsolute ||
        uri.scheme != 'https' ||
        uri.host.isEmpty ||
        uri.userInfo.isNotEmpty ||
        uri.hasQuery ||
        uri.hasFragment) {
      throw ArgumentError.value(uri, 'baseUri',
          'Use the absolute HTTPS origin of the Testagram Main API.');
    }
    return uri.replace(path: uri.path.replaceFirst(RegExp(r'/+$'), ''));
  }

  Uri _resolve(String path, [Map<String, String>? query]) {
    if (!path.startsWith('/') || path.startsWith('//')) {
      throw ArgumentError.value(
          path, 'path', 'API path must be origin-relative.');
    }
    return _baseUri.replace(
      path: '${_baseUri.path}${path}',
      queryParameters: query,
    );
  }

  Future<Map<String, dynamic>> request(
    String method,
    String path, {
    Map<String, String>? query,
    Object? body,
    Map<String, String>? headers,
    bool authenticated = true,
  }) async {
    Future<http.Response> send({bool forceRefresh = false}) async {
      final requestHeaders = <String, String>{
        'Accept': 'application/json',
        if (body != null) 'Content-Type': 'application/json',
        ...?headers,
      };
      if (authenticated) {
        final token = forceRefresh && _refreshTokenProvider != null
            ? await _refreshTokenProvider()
            : await _tokenProvider();
        if (token == null || token.trim().isEmpty) {
          throw StateError('A Testagram Main access token is required.');
        }
        requestHeaders['Authorization'] = 'Bearer $token';
      }

      final request = http.Request(method, _resolve(path, query))
        ..headers.addAll(requestHeaders);
      if (body != null) request.body = jsonEncode(body);
      final timeout = Duration(seconds: method == 'GET' ? 45 : 60);
      final streamed = await _http.send(request).timeout(timeout);
      return http.Response.fromStream(streamed).timeout(timeout);
    }

    var response = await send();
    if (authenticated &&
        response.statusCode == 401 &&
        _refreshTokenProvider != null) {
      response = await send(forceRefresh: true);
    }
    final requestId = response.headers['x-request-id'];
    Object? decoded;
    if (response.body.isNotEmpty) {
      try {
        decoded = jsonDecode(response.body);
      } on FormatException {
        decoded = response.body;
      }
    }
    if (response.statusCode < 200 || response.statusCode >= 300) {
      final root = decoded is Map ? decoded : const <String, dynamic>{};
      final error = root['error'];
      final nested = error is Map ? error : const <String, dynamic>{};
      throw TestagramApiException(
        message: (nested['message'] ??
                (error is String ? error : null) ??
                root['message'] ??
                'Testagram API request failed.')
            .toString(),
        statusCode: response.statusCode,
        code: nested['code']?.toString(),
        requestId: requestId ?? root['request_id']?.toString(),
        body: decoded,
      );
    }
    if (response.statusCode == 204 || decoded == null) {
      return <String, dynamic>{};
    }
    if (decoded is Map<String, dynamic>) return decoded;
    throw const FormatException('Expected a JSON object from Testagram Main.');
  }

  Future<Map<String, dynamic>> get(
    String path, {
    Map<String, String>? query,
    bool authenticated = true,
  }) =>
      request('GET', path, query: query, authenticated: authenticated);

  Future<Map<String, dynamic>> post(
    String path, {
    Object? body,
    Map<String, String>? headers,
  }) =>
      request('POST', path, body: body, headers: headers);

  Future<Map<String, dynamic>> getMe() => get('/api/me');

  Future<Map<String, dynamic>> getPublicPosts({
    int maxResults = 50,
    int startIndex = 1,
  }) =>
      get(
        '/api/public/posts',
        authenticated: false,
        query: {
          'maxResults': '$maxResults',
          'startIndex': '$startIndex',
        },
      );

  Future<Map<String, dynamic>> refreshConnectedBloggerBlogs() =>
      post('/api/blogs/refresh');

  Future<Map<String, dynamic>> getBloggerSyncStatus() =>
      get('/api/blogs/sync-status');

  Future<Map<String, dynamic>> publishBloggerPost({
    required String blogId,
    required String title,
    required String content,
    List<String> labels = const [],
    required String idempotencyKey,
  }) {
    if (idempotencyKey.length < 16 ||
        idempotencyKey.length > 128 ||
        !RegExp(r'^[A-Za-z0-9_-]{16,128}
      throw ArgumentError.value(
        idempotencyKey,
        'idempotencyKey',
        'Use 16-128 safe characters.',
      );
    }
    return request(
      'POST',
      '/api/posts',
      body: {
        'blogId': blogId,
        'title': title,
        'content': content,
        'labels': labels,
        'draft': false,
      },
      headers: {'Idempotency-Key': idempotencyKey},
    );
  }

  Future<Map<String, dynamic>> updateMemberProfile({
    required String username,
    String bloggerProfileUrl = '',
    String bio = '',
    String website = '',
    String location = '',
    String? avatarMediaAssetId,
    String? coverMediaAssetId,
    bool clearAvatar = false,
    bool clearCover = false,
  }) =>
      post(
        '/api/profiles/link',
        body: {
          'username': username,
          'bloggerProfileUrl': bloggerProfileUrl,
          'bio': bio,
          'website': website,
          'location': location,
          if (avatarMediaAssetId != null) 'avatarMediaAssetId': avatarMediaAssetId,
          if (coverMediaAssetId != null) 'coverMediaAssetId': coverMediaAssetId,
          if (clearAvatar) 'clearAvatar': true,
          if (clearCover) 'clearCover': true,
        },
      );

  Future<Map<String, dynamic>> getBloggerMediaUploadStatus({
    String? key,
    String? fingerprint,
  }) {
    if ((key == null || key.isEmpty) &&
        (fingerprint == null || fingerprint.isEmpty)) {
      throw ArgumentError('Supply an upload key or content fingerprint.');
    }
    return get(
      '/api/media/upload-status',
      query: {
        if (key != null && key.isNotEmpty) 'key': key,
        if (fingerprint != null && fingerprint.isNotEmpty)
          'fingerprint': fingerprint,
      },
    );
  }

  Future<Map<String, dynamic>> getOwnedBloggerMedia({String? blogId}) =>
      get(
        '/api/media',
        query: {
          if (blogId != null && blogId.isNotEmpty) 'blogId': blogId,
        },
      );

  Future<Map<String, dynamic>> getPublicTopics() =>
      get('/api/public/topics', authenticated: false);

  Future<Map<String, dynamic>> getSuggestedMembers({
    bool authenticated = true,
  }) =>
      get('/api/members/suggested', authenticated: authenticated);

  Future<Map<String, dynamic>> getNotifications() =>
      get('/api/notifications');

  Future<Map<String, dynamic>> markNotificationsRead({
    String? notificationId,
  }) =>
      post(
        '/api/notifications/read',
        body: {
          if (notificationId != null && notificationId.isNotEmpty)
            'notificationId': notificationId,
        },
      );

  void close() => _http.close();
}
).hasMatch(idempotencyKey)) {
      throw ArgumentError.value(
        idempotencyKey,
        'idempotencyKey',
        'Use 16-128 safe characters.',
      );
    }
    return request(
      'POST',
      '/api/posts',
      body: {
        'blogId': blogId,
        'title': title,
        'content': content,
        'labels': labels,
        'draft': false,
      },
      headers: {'Idempotency-Key': idempotencyKey},
    );
  }

  Future<Map<String, dynamic>> updateMemberProfile({
    required String username,
    String bloggerProfileUrl = '',
    String bio = '',
    String website = '',
    String location = '',
    String? avatarMediaAssetId,
    String? coverMediaAssetId,
    bool clearAvatar = false,
    bool clearCover = false,
  }) =>
      post(
        '/api/profiles/link',
        body: {
          'username': username,
          'bloggerProfileUrl': bloggerProfileUrl,
          'bio': bio,
          'website': website,
          'location': location,
          if (avatarMediaAssetId != null) 'avatarMediaAssetId': avatarMediaAssetId,
          if (coverMediaAssetId != null) 'coverMediaAssetId': coverMediaAssetId,
          if (clearAvatar) 'clearAvatar': true,
          if (clearCover) 'clearCover': true,
        },
      );

  Future<Map<String, dynamic>> getBloggerMediaUploadStatus({
    String? key,
    String? fingerprint,
  }) {
    if ((key == null || key.isEmpty) &&
        (fingerprint == null || fingerprint.isEmpty)) {
      throw ArgumentError('Supply an upload key or content fingerprint.');
    }
    return get(
      '/api/media/upload-status',
      query: {
        if (key != null && key.isNotEmpty) 'key': key,
        if (fingerprint != null && fingerprint.isNotEmpty)
          'fingerprint': fingerprint,
      },
    );
  }

  Future<Map<String, dynamic>> getOwnedBloggerMedia({String? blogId}) =>
      get(
        '/api/media',
        query: {
          if (blogId != null && blogId.isNotEmpty) 'blogId': blogId,
        },
      );

  Future<Map<String, dynamic>> getPublicTopics() =>
      get('/api/public/topics', authenticated: false);

  Future<Map<String, dynamic>> getSuggestedMembers({
    bool authenticated = true,
  }) =>
      get('/api/members/suggested', authenticated: authenticated);

  Future<Map<String, dynamic>> getNotifications() =>
      get('/api/notifications');

  Future<Map<String, dynamic>> markNotificationsRead({
    String? notificationId,
  }) =>
      post(
        '/api/notifications/read',
        body: {
          if (notificationId != null && notificationId.isNotEmpty)
            'notificationId': notificationId,
        },
      );

  void close() => _http.close();
}
).hasMatch(idempotencyKey)) {
      throw ArgumentError.value(
        idempotencyKey,
        'idempotencyKey',
        'Use 16-128 safe characters.',
      );
    }
    return request(
      'POST',
      '/api/posts',
      body: {
        'blogId': blogId,
        'title': title,
        'content': content,
        'labels': labels,
        'draft': false,
      },
      headers: {'Idempotency-Key': idempotencyKey},
    );
  }

  Future<Map<String, dynamic>> updateMemberProfile({
    required String username,
    String bloggerProfileUrl = '',
    String bio = '',
    String website = '',
    String location = '',
    String? avatarMediaAssetId,
    String? coverMediaAssetId,
    bool clearAvatar = false,
    bool clearCover = false,
  }) =>
      post(
        '/api/profiles/link',
        body: {
          'username': username,
          'bloggerProfileUrl': bloggerProfileUrl,
          'bio': bio,
          'website': website,
          'location': location,
          if (avatarMediaAssetId != null) 'avatarMediaAssetId': avatarMediaAssetId,
          if (coverMediaAssetId != null) 'coverMediaAssetId': coverMediaAssetId,
          if (clearAvatar) 'clearAvatar': true,
          if (clearCover) 'clearCover': true,
        },
      );

  Future<Map<String, dynamic>> getBloggerMediaUploadStatus({
    String? key,
    String? fingerprint,
  }) {
    if ((key == null || key.isEmpty) &&
        (fingerprint == null || fingerprint.isEmpty)) {
      throw ArgumentError('Supply an upload key or content fingerprint.');
    }
    return get(
      '/api/media/upload-status',
      query: {
        if (key != null && key.isNotEmpty) 'key': key,
        if (fingerprint != null && fingerprint.isNotEmpty)
          'fingerprint': fingerprint,
      },
    );
  }

  Future<Map<String, dynamic>> getOwnedBloggerMedia({String? blogId}) =>
      get(
        '/api/media',
        query: {
          if (blogId != null && blogId.isNotEmpty) 'blogId': blogId,
        },
      );

  Future<Map<String, dynamic>> getPublicTopics() =>
      get('/api/public/topics', authenticated: false);

  Future<Map<String, dynamic>> getSuggestedMembers({
    bool authenticated = true,
  }) =>
      get('/api/members/suggested', authenticated: authenticated);

  Future<Map<String, dynamic>> getNotifications() =>
      get('/api/notifications');

  Future<Map<String, dynamic>> markNotificationsRead({
    String? notificationId,
  }) =>
      post(
        '/api/notifications/read',
        body: {
          if (notificationId != null && notificationId.isNotEmpty)
            'notificationId': notificationId,
        },
      );

  void close() => _http.close();
}
).hasMatch(idempotencyKey)) {
      throw ArgumentError.value(
        idempotencyKey,
        'idempotencyKey',
        'Use 16-128 safe characters.',
      );
    }
    return request(
      'POST',
      '/api/posts',
      body: {
        'blogId': blogId,
        'title': title,
        'content': content,
        'labels': labels,
        'draft': false,
      },
      headers: {'Idempotency-Key': idempotencyKey},
    );
  }

  Future<Map<String, dynamic>> updateMemberProfile({
    required String username,
    String bloggerProfileUrl = '',
    String bio = '',
    String website = '',
    String location = '',
    String? avatarMediaAssetId,
    String? coverMediaAssetId,
    bool clearAvatar = false,
    bool clearCover = false,
  }) =>
      post(
        '/api/profiles/link',
        body: {
          'username': username,
          'bloggerProfileUrl': bloggerProfileUrl,
          'bio': bio,
          'website': website,
          'location': location,
          if (avatarMediaAssetId != null) 'avatarMediaAssetId': avatarMediaAssetId,
          if (coverMediaAssetId != null) 'coverMediaAssetId': coverMediaAssetId,
          if (clearAvatar) 'clearAvatar': true,
          if (clearCover) 'clearCover': true,
        },
      );

  Future<Map<String, dynamic>> getBloggerMediaUploadStatus({
    String? key,
    String? fingerprint,
  }) {
    if ((key == null || key.isEmpty) &&
        (fingerprint == null || fingerprint.isEmpty)) {
      throw ArgumentError('Supply an upload key or content fingerprint.');
    }
    return get(
      '/api/media/upload-status',
      query: {
        if (key != null && key.isNotEmpty) 'key': key,
        if (fingerprint != null && fingerprint.isNotEmpty)
          'fingerprint': fingerprint,
      },
    );
  }

  Future<Map<String, dynamic>> getOwnedBloggerMedia({String? blogId}) =>
      get(
        '/api/media',
        query: {
          if (blogId != null && blogId.isNotEmpty) 'blogId': blogId,
        },
      );

  Future<Map<String, dynamic>> getPublicTopics() =>
      get('/api/public/topics', authenticated: false);

  Future<Map<String, dynamic>> getSuggestedMembers({
    bool authenticated = true,
  }) =>
      get('/api/members/suggested', authenticated: authenticated);

  Future<Map<String, dynamic>> getNotifications() =>
      get('/api/notifications');

  Future<Map<String, dynamic>> markNotificationsRead({
    String? notificationId,
  }) =>
      post(
        '/api/notifications/read',
        body: {
          if (notificationId != null && notificationId.isNotEmpty)
            'notificationId': notificationId,
        },
      );

  void close() => _http.close();
}
