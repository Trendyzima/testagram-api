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

  test('public Blogger video feed uses Main contract without bearer auth', () async {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => null,
      httpClient: MockClient((request) async {
        expect(request.method, 'GET');
        expect(request.url.path, '/api/public/videos');
        expect(request.url.queryParameters, {'maxResults': '30', 'startIndex': '31'});
        expect(request.headers.containsKey('authorization'), isFalse);
        return http.Response('{"feed":{"entry":[]}}', 200);
      }),
    );
    final result = await client.getPublicVideos(startIndex: 31);
    expect((result['feed'] as Map)['entry'], isEmpty);
    client.close();
  });

  test('Blogger video resolver preserves the canonical post key and uses no bearer auth', () async {
    const postKey = 'https://creator.blogspot.com/2026/12/video.html';
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => null,
      httpClient: MockClient((request) async {
        expect(request.method, 'GET');
        expect(request.url.path, '/api/public/blogger-video');
        expect(request.url.queryParameters, {'postKey': postKey});
        expect(request.headers.containsKey('authorization'), isFalse);
        return http.Response('{"provider":"blogger","resolved":true,"playerMode":"blogger_native","videoUrl":"https://www.blogger.com/video.g?token=opaque"}', 200);
      }),
    );
    final result = await client.resolvePublicBloggerVideo(postKey);
    expect(result['provider'], 'blogger');
    expect(result['resolved'], isTrue);
    client.close();
  });

  test('public Blogger video SDK validates pagination and canonical post keys', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => null,
      httpClient: MockClient((_) async => throw StateError('network must not run')),
    );
    expect(() => client.getPublicVideos(maxResults: 0), throwsArgumentError);
    expect(() => client.getPublicVideos(maxResults: 51), throwsArgumentError);
    expect(() => client.getPublicVideos(startIndex: 0), throwsArgumentError);
    expect(() => client.resolvePublicBloggerVideo(''), throwsArgumentError);
    expect(() => client.resolvePublicBloggerVideo('x' * 2049), throwsArgumentError);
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
  test('uses canonical Main post keys for Reels engagement and comments', () async {
    final requests = <http.Request>[];
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((request) async {
        requests.add(request);
        return http.Response('{}', request.method == 'POST' ? 201 : 200);
      }),
    );
    const postKey = 'https://creator.blogspot.com/2026/12/video.html';
    await client.getFeedEngagement([postKey]);
    await client.setPostLiked(postKey, liked: true);
    await client.setPostLiked(postKey, liked: false);
    await client.setPostReposted(postKey, reposted: true);
    await client.setPostReposted(postKey, reposted: false);
    await client.getPostComments(postKey);
    await client.createPostComment(postKey, 'Nice video');
    await client.createPostComment(
      postKey,
      'A retry-safe comment',
      idempotencyKey: 'comment-retry-key-0001',
    );
    await client.deletePostComment('comment-1');

    expect(requests.map((request) => request.url.path).toList(), [
      '/api/feed/engagement', '/api/reactions', '/api/reactions',
      '/api/reposts', '/api/reposts', '/api/comments',
      '/api/comments', '/api/comments', '/api/comments',
    ]);
    expect(requests[0].url.queryParameters['postKeys'], postKey);
    expect(requests[1].method, 'POST');
    expect(jsonDecode(requests[1].body), {'postKey': postKey});
    expect(requests[2].method, 'DELETE');
    expect(jsonDecode(requests[2].body), {'postKey': postKey});
    expect(requests[6].method, 'POST');
    expect(jsonDecode(requests[6].body), {'postKey': postKey, 'body': 'Nice video'});
    expect(requests[7].method, 'POST');
    expect(requests[7].headers['idempotency-key'], 'comment-retry-key-0001');
    expect(jsonDecode(requests[7].body), {
      'postKey': postKey,
      'body': 'A retry-safe comment',
    });
    expect(requests[8].method, 'DELETE');
    expect(jsonDecode(requests[8].body), {'commentId': 'comment-1'});
    expect(requests.every((request) =>
        request.headers['authorization'] == 'Bearer main-access-token'), isTrue);
    client.close();
  });

  test('rejects invalid canonical post keys and comment payloads before network access', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((_) async => throw StateError('network must not run')),
    );
    expect(() => client.setPostLiked('', liked: true), throwsArgumentError);
    expect(() => client.setPostReposted('x' * 2049, reposted: true), throwsArgumentError);
    expect(() => client.getPostComments(''), throwsArgumentError);
    expect(() => client.createPostComment('https://creator.blogspot.com/post', ' '), throwsArgumentError);
    expect(
      () => client.createPostComment(
        'https://creator.blogspot.com/post',
        'retry',
        idempotencyKey: 'too-short',
      ),
      throwsArgumentError,
    );
    expect(() => client.deletePostComment(''), throwsArgumentError);
    client.close();
  });

  test('records bounded qualified post views through Main', () async {
    final requests = <http.Request>[];
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((request) async {
        requests.add(request);
        return http.Response('{"recorded":1,"views":{}}', 200);
      }),
    );
    const postKey = 'https://creator.blogspot.com/2026/12/video.html';
    await client.recordQualifiedPostViews([postKey, postKey, '']);
    expect(requests, hasLength(1));
    expect(requests.single.method, 'POST');
    expect(requests.single.url.path, '/api/post-views');
    expect(jsonDecode(requests.single.body), {'postKeys': [postKey]});
    expect(requests.single.headers['authorization'], 'Bearer main-access-token');
    client.close();
  });

  test('rejects empty qualified post-view batches before network access', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((_) async => throw StateError('network must not run')),
    );
    expect(() => client.recordQualifiedPostViews([]), throwsArgumentError);
    expect(() => client.recordQualifiedPostViews(['']), throwsArgumentError);
    client.close();
  });

  test('covers native member profile, activity, connections and safety routes', () async {
    final requests = <http.Request>[];
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((request) async {
        requests.add(request);
        return http.Response('{}', 200);
      }),
    );

    await client.getCanonicalPost('https://creator.blogspot.com/2026/12/post.html');
    await client.getCanonicalPostInteractions('https://creator.blogspot.com/2026/12/post.html', kind: 'likes', limit: 40, offset: 20);
    await client.getMemberProfile(userId: 'member-1');
    await client.getMemberProfileLinks('member-1');
    await client.updateMemberProfileLinks([
      {'label': 'Portfolio', 'url': 'https://creator.example'},
    ]);
    await client.getMemberProfilePosts('member-1', limit: 25, offset: 50);
    await client.getMemberActivity('member-1', kind: 'replies', offset: 20);
    await client.getMemberConnections('member-1', kind: 'followers', limit: 40);
    await client.followMember('member-2');
    await client.unfollowMember('member-2');
    await client.blockMember('member-2');
    await client.unblockMember('member-2');
    await client.getFollowRequests();
    await client.decideFollowRequest(requesterId: 'member-2', accept: true);
    await client.updateMemberProfile(
      username: 'creator_1',
      displayName: 'Creator One',
      headline: 'Video creator',
      profileFields: {'Location': 'Nairobi'},
      socialLinks: {'x': 'https://x.com/creator_1'},
    );

    expect(requests.map((request) => request.url.path).toList(), [
      '/api/posts',
      '/api/post-interactions',
      '/api/members',
      '/api/profile/links',
      '/api/profile/links',
      '/api/members/posts',
      '/api/members/activity',
      '/api/followers',
      '/api/follows',
      '/api/follows',
      '/api/blocks',
      '/api/blocks',
      '/api/follow-requests',
      '/api/follow-requests',
      '/api/profiles/link',
    ]);
    expect(requests[0].url.queryParameters, {
      'postKey': 'https://creator.blogspot.com/2026/12/post.html',
    });
    expect(requests[1].url.queryParameters, {
      'postKey': 'https://creator.blogspot.com/2026/12/post.html',
      'kind': 'likes', 'limit': '40', 'offset': '20',
    });
    expect(requests[2].url.queryParameters, {'userId': 'member-1'});
    expect(requests[3].url.queryParameters, {'userId': 'member-1'});
    expect(requests[5].url.queryParameters, {
      'userId': 'member-1', 'limit': '25', 'offset': '50',
    });
    expect(requests[6].url.queryParameters, {
      'userId': 'member-1', 'kind': 'replies', 'limit': '20', 'offset': '20',
    });
    expect(requests[7].url.queryParameters, {
      'userId': 'member-1', 'limit': '40', 'offset': '0',
    });
    expect(requests[9].method, 'DELETE');
    expect(requests[11].method, 'DELETE');
    expect(jsonDecode(requests[13].body), {
      'requesterId': 'member-2', 'action': 'accept',
    });
    expect(jsonDecode(requests[14].body), {
      'username': 'creator_1',
      'bloggerProfileUrl': '',
      'displayName': 'Creator One',
      'bio': '',
      'website': '',
      'location': '',
      'headline': 'Video creator',
      'profileFields': {'Location': 'Nairobi'},
      'socialLinks': {'x': 'https://x.com/creator_1'},
    });
    expect(requests.every((request) =>
        request.headers['authorization'] == 'Bearer main-access-token'), isTrue);
    client.close();
  });

  test('rejects invalid native member profile pagination and link lists', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((_) async => http.Response('{}', 200)),
    );
    expect(() => client.getMemberProfile(), throwsArgumentError);
    expect(() => client.getMemberProfilePosts('member-1', limit: 51), throwsArgumentError);
    expect(() => client.getMemberActivity('member-1', kind: 'likes'), throwsArgumentError);
    expect(() => client.getMemberConnections('member-1', kind: 'followers', offset: 10001), throwsArgumentError);
    expect(() => client.updateMemberProfileLinks([
      {'label': '', 'url': 'https://creator.example'},
    ]), throwsArgumentError);
    client.close();
  });

  test('lists, archives and unarchives creator-owned Stories through Main', () async {
    final requests = <http.Request>[];
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((request) async {
        requests.add(request);
        return http.Response('{}', 200);
      }),
    );
    await client.listStoryArchive(limit: 25, before: '2026-12-29 10:00:00\nstory_123');
    await client.archiveStory('story_123');
    await client.unarchiveStory('story_123');
    expect(requests.map((request) => request.url.path).toList(), [
      '/api/stories/archive', '/api/stories/archive', '/api/stories/archive',
    ]);
    expect(requests[0].url.queryParameters, {
      'limit': '25',
      'before': '2026-12-29 10:00:00\nstory_123',
    });
    expect(requests[1].method, 'POST');
    expect(requests[2].method, 'DELETE');
    expect(jsonDecode(requests[1].body), {'storyId': 'story_123'});
    expect(jsonDecode(requests[2].body), {'storyId': 'story_123'});
    expect(requests.every((request) =>
        request.headers['authorization'] == 'Bearer main-access-token'), isTrue);
    client.close();
  });

  test('rejects invalid Story archive IDs and pagination before network access', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((_) async => throw StateError('network must not run')),
    );
    expect(() => client.listStoryArchive(limit: 51), throwsArgumentError);
    expect(() => client.archiveStory('../bad'), throwsArgumentError);
    expect(() => client.unarchiveStory(''), throwsArgumentError);
    client.close();
  });

  test('lists, creates and deletes answer citations through Main', () async {
    final requests = <http.Request>[];
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((request) async {
        requests.add(request);
        return http.Response('{}', 200);
      }),
    );
    await client.listAnswerCitations(['answer-1', 'answer-1', 'answer-2']);
    await client.createAnswerCitation(
      answerId: 'answer-1',
      url: 'https://example.org/research',
      title: 'Research',
      sourceName: 'Example Institute',
    );
    await client.deleteAnswerCitation(
      answerId: 'answer-1',
      citationId: 'citation-1',
    );
    expect(requests.map((request) => [request.method, request.url.path]), [
      ['GET', '/api/answers/citations'],
      ['POST', '/api/answers/citations'],
      ['DELETE', '/api/answers/citations'],
    ]);
    expect(requests.first.url.queryParameters['answerIds'], 'answer-1,answer-2');
    expect(jsonDecode(requests[1].body), {
      'answerId': 'answer-1',
      'url': 'https://example.org/research',
      'title': 'Research',
      'sourceName': 'Example Institute',
      'excerpt': '',
    });
    expect(jsonDecode(requests[2].body), {
      'answerId': 'answer-1',
      'citationId': 'citation-1',
    });
    expect(requests.every((request) =>
        request.headers['authorization'] == 'Bearer main-access-token'), isTrue);
    client.close();
  });

  test('rejects unsafe citation URLs and invalid citation identifiers', () {
    final client = TestagramApiClient(
      baseUri: Uri.parse('https://api.blueski.top'),
      tokenProvider: () async => 'main-access-token',
      httpClient: MockClient((_) async => http.Response('{}', 200)),
    );
    expect(() => client.listAnswerCitations([]), throwsArgumentError);
    expect(() => client.createAnswerCitation(
      answerId: 'answer-1',
      url: 'http://example.org/source',
    ), throwsArgumentError);
    expect(() => client.createAnswerCitation(
      answerId: 'answer-1',
      url: 'https://user:secret@example.org/source',
    ), throwsArgumentError);
    expect(() => client.deleteAnswerCitation(
      answerId: '',
      citationId: 'citation-1',
    ), throwsArgumentError);
    client.close();
  });
}
