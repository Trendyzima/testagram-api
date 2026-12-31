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

  /// Lists the public Blogger-native video inventory from Main.
  /// This is an unauthenticated read; Blogger ownership and visibility filtering
  /// are enforced by Main before an entry is returned.
  Future<Map<String, dynamic>> getPublicVideos({
    int maxResults = 30,
    int startIndex = 1,
  }) {
    if (maxResults < 1 || maxResults > 50) {
      throw ArgumentError.value(maxResults, 'maxResults', 'Must be between 1 and 50.');
    }
    if (startIndex < 1) {
      throw ArgumentError.value(startIndex, 'startIndex', 'Must be at least 1.');
    }
    return get(
      '/api/public/videos',
      authenticated: false,
      query: {'maxResults': '$maxResults', 'startIndex': '$startIndex'},
    );
  }

  /// Resolves one canonical Blogger post to a verified direct Blogger CDN
  /// resource or Blogger's opaque native player URL. Never invents a fallback.
  Future<Map<String, dynamic>> resolvePublicBloggerVideo(String postKey) {
    _validatePostKey(postKey);
    return get(
      '/api/public/blogger-video',
      authenticated: false,
      query: {'postKey': postKey.trim()},
    );
  }

  Future<Map<String, dynamic>> refreshConnectedBloggerBlogs() =>
      post('/api/blogs/refresh');
  /// Starts a Main-owned, user-bound native Blogger OAuth transaction.
  /// Google credentials and provider tokens remain on Main.
  Future<Map<String, dynamic>> startMobileBloggerAuthorization({
    required String state,
    required String codeVerifier,
  }) {
    final stateMatch = RegExp(r'^testagram_mobile_blogger_v1_[A-Za-z0-9_-]{32,128}').firstMatch(state);
    if (stateMatch == null || stateMatch.group(0) != state) {
      throw ArgumentError.value(state, 'state', 'Invalid Blogger OAuth state.');
    }
    final verifierMatch = RegExp(r'^[A-Za-z0-9_-]{43,128}').firstMatch(codeVerifier);
    if (verifierMatch == null || verifierMatch.group(0) != codeVerifier) {
      throw ArgumentError.value(codeVerifier, 'codeVerifier', 'Invalid PKCE code verifier.');
    }
    return post(
      '/api/mobile/blogger/authorization/start',
      body: {'state': state, 'code_verifier': codeVerifier},
    );
  }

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
        !RegExp(r'^[A-Za-z0-9_-]{16,128}$').hasMatch(idempotencyKey)) {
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
    String? displayName,
    String? headline,
    String? pronouns,
    String? profileCategory,
    Map<String, String>? profileFields,
    Map<String, String>? socialLinks,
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
          if (displayName != null) 'displayName': displayName.trim(),
          'bio': bio,
          'website': website,
          'location': location,
          if (headline != null) 'headline': headline,
          if (pronouns != null) 'pronouns': pronouns,
          if (profileCategory != null) 'profileCategory': profileCategory,
          if (profileFields != null) 'profileFields': profileFields,
          if (socialLinks != null) 'socialLinks': socialLinks,
          if (avatarMediaAssetId != null) 'avatarMediaAssetId': avatarMediaAssetId,
          if (coverMediaAssetId != null) 'coverMediaAssetId': coverMediaAssetId,
          if (clearAvatar) 'clearAvatar': true,
          if (clearCover) 'clearCover': true,
        },
      );

  /// Reads a privacy-filtered member profile from Main.
  Future<Map<String, dynamic>> getMemberProfile({
    String? userId,
    String? bloggerId,
    String? handle,
    String? query,
  }) {
    final params = <String, String>{
      if (userId != null && userId.isNotEmpty) 'userId': userId,
      if (bloggerId != null && bloggerId.isNotEmpty) 'bloggerId': bloggerId,
      if (handle != null && handle.isNotEmpty) 'handle': handle,
      if (query != null && query.isNotEmpty) 'q': query,
    };
    if (params.isEmpty) {
      throw ArgumentError('Supply a member ID, Blogger ID, handle or directory query.');
    }
    return get('/api/members', query: params);
  }

  Future<Map<String, dynamic>> getMemberProfileLinks(String userId) =>
      get('/api/profile/links', query: {'userId': userId});

  Future<Map<String, dynamic>> updateMemberProfileLinks(
    List<Map<String, String>> links,
  ) {
    if (links.length > 5 ||
        links.any((link) {
          final label = (link['label'] ?? '').trim();
          final uri = Uri.tryParse((link['url'] ?? '').trim());
          return label.isEmpty || uri == null || uri.scheme != 'https' ||
              !uri.hasAuthority || uri.host.isEmpty ||
              uri.userInfo.isNotEmpty;
        })) {
      throw ArgumentError.value(links, 'links', 'Provide up to five labelled HTTPS links.');
    }
    return post('/api/profile/links', body: {'links': links});
  }

  Future<Map<String, dynamic>> getCanonicalPost(String postKey) {
    final key = postKey.trim();
    if (key.isEmpty || key.length > 2048) {
      throw ArgumentError.value(postKey, 'postKey', 'Invalid canonical post key.');
    }
    return get('/api/posts', query: {'postKey': key});
  }

  Future<Map<String, dynamic>> getCanonicalPostInteractions(
    String postKey, {
    required String kind,
    int limit = 100,
    int offset = 0,
  }) {
    if (postKey.trim().isEmpty || postKey.length > 2048 ||
        !const {'likes', 'reposts', 'quotes'}.contains(kind) ||
        limit < 1 || limit > 100 || offset < 0 || offset > 10000) {
      throw ArgumentError('Canonical post interaction request is invalid.');
    }
    return get('/api/post-interactions', query: {
      'postKey': postKey.trim(),
      'kind': kind,
      'limit': '$limit',
      'offset': '$offset',
    });
  }

  Future<Map<String, dynamic>> getMemberProfilePosts(
    String userId, {
    int limit = 20,
    int offset = 0,
  }) {
    if (userId.trim().isEmpty || limit < 1 || limit > 50 ||
        offset < 0 || offset > 10000) {
      throw ArgumentError('Member post pagination is invalid.');
    }
    return get('/api/members/posts', query: {
      'userId': userId,
      'limit': '$limit',
      'offset': '$offset',
    });
  }

  Future<Map<String, dynamic>> getMemberActivity(
    String userId, {
    required String kind,
    int limit = 20,
    int offset = 0,
  }) {
    if (userId.trim().isEmpty ||
        !const {'replies', 'reposts'}.contains(kind) ||
        limit < 1 || limit > 40 || offset < 0 || offset > 10000) {
      throw ArgumentError('Member activity request is invalid.');
    }
    return get('/api/members/activity', query: {
      'userId': userId,
      'kind': kind,
      'limit': '$limit',
      'offset': '$offset',
    });
  }

  Future<Map<String, dynamic>> getMemberConnections(
    String userId, {
    required String kind,
    int limit = 30,
    int offset = 0,
  }) {
    if (userId.trim().isEmpty ||
        !const {'followers', 'following'}.contains(kind) ||
        limit < 1 || limit > 100 || offset < 0 || offset > 10000) {
      throw ArgumentError('Member connections request is invalid.');
    }
    return get('/api/$kind', query: {
      'userId': userId,
      'limit': '$limit',
      'offset': '$offset',
    });
  }

  Future<Map<String, dynamic>> followMember(String userId) =>
      post('/api/follows', body: {'userId': userId});

  Future<Map<String, dynamic>> unfollowMember(String userId) =>
      request('DELETE', '/api/follows', body: {'userId': userId});

  Future<Map<String, dynamic>> blockMember(String userId) =>
      post('/api/blocks', body: {'userId': userId});

  Future<Map<String, dynamic>> unblockMember(String userId) =>
      request('DELETE', '/api/blocks', body: {'userId': userId});

  Future<Map<String, dynamic>> listStoryArchive({
    int limit = 50,
    String? before,
  }) {
    if (limit < 1 || limit > 50 || (before != null && before.length > 160)) {
      throw ArgumentError('Story archive pagination is invalid.');
    }
    return get('/api/stories/archive', query: {
      'limit': '$limit',
      if (before != null && before.isNotEmpty) 'before': before,
    });
  }

  Future<Map<String, dynamic>> archiveStory(String storyId) {
    final id = storyId.trim();
    if (id.isEmpty || id.length > 128 ||
        id.split('').any((char) => !RegExp(r'[A-Za-z0-9_-]').hasMatch(char))) {
      throw ArgumentError.value(storyId, 'storyId', 'Invalid Story ID.');
    }
    return post('/api/stories/archive', body: {'storyId': id});
  }

  Future<Map<String, dynamic>> unarchiveStory(String storyId) {
    final id = storyId.trim();
    if (id.isEmpty || id.length > 128 ||
        id.split('').any((char) => !RegExp(r'[A-Za-z0-9_-]').hasMatch(char))) {
      throw ArgumentError.value(storyId, 'storyId', 'Invalid Story ID.');
    }
    return request('DELETE', '/api/stories/archive', body: {'storyId': id});
  }

  Future<Map<String, dynamic>> getFollowRequests() =>
      get('/api/follow-requests');

  Future<Map<String, dynamic>> decideFollowRequest({
    required String requesterId,
    required bool accept,
  }) =>
      post('/api/follow-requests', body: {
        'requesterId': requesterId,
        'action': accept ? 'accept' : 'reject',
      });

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

  Future<Map<String, dynamic>> listAnswerCitations(List<String> answerIds) {
    final ids = answerIds.map((id) => id.trim())
        .where((id) => id.isNotEmpty && id.length <= 128)
        .toSet().take(100).toList();
    if (ids.isEmpty) {
      throw ArgumentError.value(answerIds, 'answerIds', 'At least one valid answer ID is required.');
    }
    return get('/api/answers/citations', query: {'answerIds': ids.join(',')});
  }

  Future<Map<String, dynamic>> createAnswerCitation({
    required String answerId,
    required String url,
    String title = '',
    String sourceName = '',
    String excerpt = '',
  }) {
    final parsed = Uri.tryParse(url.trim());
    final host = parsed?.host.toLowerCase() ?? '';
    if (answerId.trim().isEmpty || answerId.length > 128 ||
        parsed == null || parsed.scheme != 'https' || host.isEmpty ||
        !host.contains('.') || parsed.userInfo.isNotEmpty ||
        host == 'localhost' || host.endsWith('.local') || host.endsWith('.internal') ||
        title.length > 180 || sourceName.length > 120 || excerpt.length > 600) {
      throw ArgumentError('A valid answer ID, public HTTPS source URL and bounded citation metadata are required.');
    }
    return post('/api/answers/citations', body: {
      'answerId': answerId.trim(),
      'url': parsed.removeFragment().toString(),
      'title': title.trim(),
      'sourceName': sourceName.trim(),
      'excerpt': excerpt.trim(),
    });
  }

  Future<Map<String, dynamic>> deleteAnswerCitation({
    required String answerId,
    required String citationId,
  }) {
    if (answerId.trim().isEmpty || answerId.length > 128 ||
        citationId.trim().isEmpty || citationId.length > 128) {
      throw ArgumentError('Valid answer and citation IDs are required.');
    }
    return request('DELETE', '/api/answers/citations', body: {
      'answerId': answerId.trim(),
      'citationId': citationId.trim(),
    });
  }

  Future<Map<String, dynamic>> recordQualifiedPostViews(List<String> postKeys) {
    final keys = postKeys.map((key) => key.trim())
        .where((key) => key.isNotEmpty && key.length <= 2048)
        .toSet().take(20).toList();
    if (keys.isEmpty) {
      throw ArgumentError.value(postKeys, 'postKeys', 'At least one valid post key is required.');
    }
    return post('/api/post-views', body: {'postKeys': keys});
  }

  Future<Map<String, dynamic>> getFeedEngagement(List<String> postKeys) {
    final keys = postKeys.map((key) => key.trim())
        .where((key) => key.isNotEmpty && key.length <= 2048)
        .toSet().take(100).toList();
    return get('/api/feed/engagement',
        query: {'postKeys': keys.join(',')});
  }

  Future<Map<String, dynamic>> getPostReactions(List<String> postKeys) {
    final keys = postKeys.map((key) => key.trim())
        .where((key) => key.isNotEmpty && key.length <= 2048)
        .toSet().take(100).toList();
    return get('/api/reactions', query: {'postKeys': keys.join(',')});
  }

  Future<Map<String, dynamic>> setPostLiked(String postKey,
      {required bool liked}) {
    _validatePostKey(postKey);
    return request(liked ? 'POST' : 'DELETE', '/api/reactions',
        body: {'postKey': postKey.trim()});
  }

  Future<Map<String, dynamic>> getPostReposts(List<String> postKeys) {
    final keys = postKeys.map((key) => key.trim())
        .where((key) => key.isNotEmpty && key.length <= 2048)
        .toSet().take(100).toList();
    return get('/api/reposts', query: {'postKeys': keys.join(',')});
  }

  Future<Map<String, dynamic>> setPostReposted(String postKey,
      {required bool reposted}) {
    _validatePostKey(postKey);
    return request(reposted ? 'POST' : 'DELETE', '/api/reposts',
        body: {'postKey': postKey.trim()});
  }

  Future<Map<String, dynamic>> getPostComments(String postKey) {
    _validatePostKey(postKey);
    return get('/api/comments', query: {'postKey': postKey.trim()});
  }

  Future<Map<String, dynamic>> createPostComment(
    String postKey,
    String body, {
    String? idempotencyKey,
  }) {
    _validatePostKey(postKey);
    final text = body.trim();
    if (text.isEmpty || text.length > 2000) {
      throw ArgumentError.value(body, 'body', 'Comment must contain 1-2,000 characters.');
    }
    if (idempotencyKey != null &&
        !RegExp(r'^[A-Za-z0-9_-]{16,128}

  Future<Map<String, dynamic>> deletePostComment(String commentId) {
    final id = commentId.trim();
    if (id.isEmpty || id.length > 128) {
      throw ArgumentError.value(commentId, 'commentId', 'Invalid comment ID.');
    }
    return request('DELETE', '/api/comments', body: {'commentId': id});
  }

  void _validatePostKey(String postKey) {
    if (postKey.trim().isEmpty || postKey.trim().length > 2048) {
      throw ArgumentError.value(postKey, 'postKey', 'Invalid canonical post key.');
    }
  }

  void close() => _http.close();
}
).hasMatch(idempotencyKey)) {
      throw ArgumentError.value(
        idempotencyKey,
        'idempotencyKey',
        'Use 16-128 safe characters and reuse the same key for retries.',
      );
    }
    return post(
      '/api/comments',
      body: {'postKey': postKey.trim(), 'body': text},
      headers: {
        if (idempotencyKey != null) 'Idempotency-Key': idempotencyKey,
      },
    );
  }

  Future<Map<String, dynamic>> deletePostComment(String commentId) {
    final id = commentId.trim();
    if (id.isEmpty || id.length > 128) {
      throw ArgumentError.value(commentId, 'commentId', 'Invalid comment ID.');
    }
    return request('DELETE', '/api/comments', body: {'commentId': id});
  }

  void _validatePostKey(String postKey) {
    if (postKey.trim().isEmpty || postKey.trim().length > 2048) {
      throw ArgumentError.value(postKey, 'postKey', 'Invalid canonical post key.');
    }
  }

  void close() => _http.close();
}
