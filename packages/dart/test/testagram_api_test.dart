import 'dart:convert';

import 'package:test/test.dart';
import 'package:http/testing.dart';
import 'package:http/http.dart' as http;
import 'package:testagram_api/testagram_api.dart';

void main() {
  test('sends Main bearer token and parses Main string errors', () async {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: ({bool forceRefresh = false}) async => 'main-access-token',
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

  test('retries one authenticated request with a refreshed Main access token', () async {
    var refreshRequested = false;
    var calls = 0;
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: ({bool forceRefresh = false}) async {
        refreshRequested = refreshRequested || forceRefresh;
        return forceRefresh ? 'fresh-main-token' : 'expired-main-token';
      },
      httpClient: MockClient((request) async {
        calls++;
        if (calls == 1) {
          expect(
            request.headers['authorization'],
            'Bearer expired-main-token',
          );
          return http.Response('{"ok":false,"error":"Expired"}', 401);
        }
        expect(
          request.headers['authorization'],
          'Bearer fresh-main-token',
        );
        return http.Response('{"ok":true,"user":{"id":"member-1"}}', 200);
      }),
    );
    final result = await client.getMe();
    expect(result['ok'], isTrue);
    expect(refreshRequested, isTrue);
    expect(calls, 2);
    client.close();
  });

  test('public Blogger feed uses the contracted Main route without bearer auth',
      () async {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: ({bool forceRefresh = false}) async => null,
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
      tokenProvider: ({bool forceRefresh = false}) async => 'main-token',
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

  test('rejects origin-relative escape paths and non-HTTPS API origins', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: ({bool forceRefresh = false}) async => 'jwt',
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
        tokenProvider: ({bool forceRefresh = false}) async => 'jwt',
      ),
      throwsArgumentError,
    );
  });
}
