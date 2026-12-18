import 'dart:convert';

import 'package:test/test.dart';
import 'package:http/testing.dart';
import 'package:http/http.dart' as http;
import 'package:testagram_api/testagram_api.dart';

void main() {
  test('sends Main bearer token and parses Main string errors', () async {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((request) async {
        expect(request.url.origin, 'https://api.blueski.top');
        expect(
          request.headers['authorization'],
          'Bearer main-access-token',
        );
        return http.Response(
          jsonEncode({'ok': false, 'error': 'Session expired'}),
          401,
          headers: {'x-request-id': 'ta-main'},
        );
      }),
    );
    await expectLater(
      client.getMe(),
      throwsA(
        isA<TestagramApiException>()
            .having((e) => e.statusCode, 'statusCode', 401)
            .having((e) => e.message, 'message', 'Session expired')
            .having((e) => e.requestId, 'requestId', 'ta-main'),
      ),
    );
    client.close();
  });

  test('starts native Blogger authorization through the contracted Main route', () async {
    late http.Request captured;
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((request) async {
        captured = request;
        return http.Response(
          jsonEncode({
            'ok': true,
            'authorizationUrl': 'https://accounts.google.com/o/oauth2/v2/auth?state=test',
            'expiresIn': 600,
          }),
          200,
        );
      }),
    );
    const state = 'testagram_mobile_blogger_v1_abcdefghijklmnopqrstuvwxyz123456';
    const verifier = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-abc';
    final result = await client.startMobileBloggerAuthorization(
      state: state,
      codeVerifier: verifier,
    );
    expect(captured.method, 'POST');
    expect(captured.url.path, '/api/mobile/blogger/authorization/start');
    expect(captured.headers['authorization'], 'Bearer main-access-token');
    expect(jsonDecode(captured.body), {
      'state': state,
      'code_verifier': verifier,
    });
    expect(result['expiresIn'], 600);
    client.close();
  });

  test('rejects malformed native Blogger OAuth state and PKCE verifier', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((_) async => http.Response('{}', 200)),
    );
    expect(
      () => client.startMobileBloggerAuthorization(
        state: 'invalid',
        codeVerifier: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-abc',
      ),
      throwsArgumentError,
    );
    expect(
      () => client.startMobileBloggerAuthorization(
        state: 'testagram_mobile_blogger_v1_abcdefghijklmnopqrstuvwxyz123456',
        codeVerifier: 'short',
      ),
      throwsArgumentError,
    );
    client.close();
  });

  test('retries one unauthorized request with the refreshed Main session',
      () async {
    var requests = 0;
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'expired-token',
      refreshTokenProvider: () async => 'rotated-token',
      httpClient: MockClient((request) async {
        requests++;
        if (requests == 1) {
          expect(request.headers['authorization'], 'Bearer expired-token');
          return http.Response('{"ok":false,"error":"Session expired"}', 401);
        }
        expect(request.headers['authorization'], 'Bearer rotated-token');
        return http.Response('{"ok":true,"id":"member-1"}', 200);
      }),
    );
    final result = await client.getMe();
    expect(result['id'], 'member-1');
    expect(requests, 2);
    client.close();
  });

  test('does not retry unauthorized requests more than once', () async {
    var requests = 0;
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'expired-token',
      refreshTokenProvider: () async => 'still-expired-token',
      httpClient: MockClient((request) async {
        requests++;
        return http.Response('{"ok":false,"error":"Session expired"}', 401);
      }),
    );
    await expectLater(
      client.getMe(),
      throwsA(isA<TestagramApiException>()
          .having((e) => e.statusCode, 'statusCode', 401)),
    );
    expect(requests, 2);
    client.close();
  });

  test('public Blogger feed uses the contracted Main route without bearer auth',
      () async {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => null,
      httpClient: MockClient((request) async {
        expect(request.url.path, '/api/public/posts');
        expect(
          request.url.queryParameters,
          {'maxResults': '50', 'startIndex': '1'},
        );
        expect(request.headers.containsKey('authorization'), isFalse);
        return http.Response('{"ok":true,"posts":[]}', 200);
      }),
    );
    final result = await client.getPublicPosts();
    expect(result['ok'], isTrue);
    client.close();
  });

  test('Blogger publishing uses member-owned Main route and idempotency key',
      () async {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-token',
      httpClient: MockClient((request) async {
        expect(request.url.path, '/api/posts');
        expect(
          request.headers['idempotency-key'],
          'blogger-post-key-0001',
        );
        expect(
          jsonDecode(request.body),
          {
            'blogId': 'owned-blog-1',
            'title': 'Hello Testagram',
            'content': '<p>Hello</p>',
            'labels': ['news'],
            'draft': false,
          },
        );
        return http.Response('{"ok":true,"data":{"id":"post-1"}}', 201);
      }),
    );
    final result = await client.publishBloggerPost(
      blogId: 'owned-blog-1',
      title: 'Hello Testagram',
      content: '<p>Hello</p>',
      labels: ['news'],
      idempotencyKey: 'blogger-post-key-0001',
    );
    expect((result['data'] as Map)['id'], 'post-1');
    client.close();
  });

  test('rejects idempotency keys outside the Main Worker contract', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-token',
      httpClient: MockClient((_) async => http.Response('{}', 200)),
    );
    expect(
      () => client.publishBloggerPost(
        blogId: 'owned-blog-1',
        title: 'Hello',
        content: '<p>Hello</p>',
        idempotencyKey: 'invalid.key.with.dots',
      ),
      throwsArgumentError,
    );
    client.close();
  });

  test('uses central API client for public topics and notifications', () async {
    var calls = 0;
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: ({bool forceRefresh = false}) async => 'main-token',
      httpClient: MockClient((request) async {
        calls++;
        if (request.url.path == '/api/public/topics') {
          expect(request.headers.containsKey('authorization'), isFalse);
          return http.Response(
            '{"topics":[],"updatedAt":"2026-12-18T00:00:00Z"}',
            200,
          );
        }
        if (request.url.path == '/api/notifications/read') {
          expect(request.headers['authorization'], 'Bearer main-token');
          expect(jsonDecode(request.body), {'notificationId': 'notice-1'});
          return http.Response('{"read":true}', 200);
        }
        return http.Response('{"error":"unexpected route"}', 404);
      }),
    );
    expect((await client.getPublicTopics())['topics'], isEmpty);
    expect(
      (await client.markNotificationsRead(notificationId: 'notice-1'))['read'],
      isTrue,
    );
    expect(calls, 2);
    client.close();
  });

  test('rejects origin-relative escape paths and non-HTTPS API origins', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'jwt',
      httpClient: MockClient((_) async => http.Response('{}', 200)),
    );
    expect(
      () => client.get('//attacker.example/path'),
      throwsArgumentError,
    );
    client.close();
    expect(
      () => TestagramApiClient(
        baseUri: Uri.parse('http://api.blueski.top'),
        tokenProvider: () async => 'jwt',
      ),
      throwsArgumentError,
    );
  });
}
