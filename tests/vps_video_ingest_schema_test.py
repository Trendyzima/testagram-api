import json
import pathlib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
JOB_SCHEMA = json.loads((ROOT / "contracts/schemas/vps-video-ingest-job-v1.schema.json").read_text())
MANIFEST_SCHEMA = json.loads((ROOT / "contracts/schemas/vps-video-ingest-manifest-v1.schema.json").read_text())
OPENAPI = (ROOT / "contracts/internal/openapi/vps-video-ingest-v1.yaml").read_text()
PUBLISH_REQUEST_SCHEMA = json.loads((ROOT / "contracts/schemas/vps-blogger-publish-request-v1.schema.json").read_text())
PUBLISH_RESPONSE_SCHEMA = json.loads((ROOT / "contracts/schemas/vps-blogger-publish-response-v1.schema.json").read_text())
PUBLISH_OPENAPI = (ROOT / "contracts/internal/openapi/vps-blogger-publish-v1.yaml").read_text()
LINKED_BLOGGER_IDENTITY_SCHEMA = json.loads((ROOT / "contracts/schemas/linked-blogger-identity-v1.schema.json").read_text())
DIRECT_RECONCILE_REQUEST_SCHEMA = json.loads((ROOT / "contracts/schemas/direct-blogger-publish-reconcile-request-v1.schema.json").read_text())
DIRECT_RECONCILE_RESPONSE_SCHEMA = json.loads((ROOT / "contracts/schemas/direct-blogger-publish-reconcile-response-v1.schema.json").read_text())
DIRECT_RECONCILE_OPENAPI = (ROOT / "contracts/internal/openapi/direct-blogger-publish-reconcile-v1.yaml").read_text()
GOVERNANCE = json.loads((ROOT / "contracts/registry/api-governance.json").read_text())
SOURCES = json.loads((ROOT / "contracts/sources.lock.json").read_text())


class VpsVideoIngestSchemaTests(unittest.TestCase):
    def test_job_schema_is_closed_and_accepts_only_numeric_blogger_blog_ids(self):
        self.assertFalse(JOB_SCHEMA["additionalProperties"])
        self.assertEqual(JOB_SCHEMA["required"], ["job_id", "blog_id"])
        self.assertEqual(JOB_SCHEMA["properties"]["blog_id"]["pattern"], "^[0-9]+$")
        self.assertEqual(JOB_SCHEMA["properties"]["job_id"]["maxLength"], 96)
        self.assertNotIn("format", JOB_SCHEMA["properties"]["last_modified"])
        self.assertIn("HTTP-date", JOB_SCHEMA["properties"]["last_modified"]["description"])
        self.assertNotIn("owner_id", JOB_SCHEMA["properties"])
        self.assertNotIn("access_token", JOB_SCHEMA["properties"])
        self.assertNotIn("feed_url", JOB_SCHEMA["properties"])

    def test_manifest_is_bounded_and_contains_metadata_only_candidates(self):
        self.assertFalse(MANIFEST_SCHEMA["additionalProperties"])
        self.assertEqual(MANIFEST_SCHEMA["properties"]["candidates"]["maxItems"], 20)
        self.assertNotIn("format", MANIFEST_SCHEMA["properties"]["last_modified"])
        candidate = MANIFEST_SCHEMA["properties"]["candidates"]["items"]
        self.assertFalse(candidate["additionalProperties"])
        self.assertEqual(candidate["properties"]["has_video"]["const"], True)
        self.assertEqual(candidate["properties"]["content_hash"]["pattern"], "^[A-Fa-f0-9]{64}$")
        self.assertNotIn("video_url", candidate["properties"])
        self.assertNotIn("thumbnail_url", candidate["properties"])
        self.assertNotIn("media_bytes", candidate["properties"])
        self.assertNotIn("owner_id", candidate["properties"])
        self.assertNotIn("access_token", candidate["properties"])

    def test_openapi_matches_the_real_main_to_vps_protocol(self):
        self.assertIn("  /healthz:", OPENAPI)
        self.assertIn("  /readyz:", OPENAPI)
        self.assertIn("operationId: getVideoIngestReadiness", OPENAPI)
        self.assertIn("spool_max_bytes", OPENAPI)
        self.assertIn("spool_max_files", OPENAPI)
        self.assertIn("const: metadata-ingest", OPENAPI)
        self.assertIn("  /v1/jobs:", OPENAPI)
        self.assertIn("  /v1/jobs/{job_id}:", OPENAPI)
        self.assertIn("https://ingest.blueski.top", OPENAPI)
        self.assertIn("four hours", OPENAPI)
        self.assertIn("Cloudflare Access", OPENAPI)
        self.assertIn("timestamp within five minutes", OPENAPI)
        self.assertIn("HMAC-SHA256 signature", OPENAPI)
        self.assertRegex(OPENAPI, r"uppercase method, exact\s+path, timestamp, nonce")
        self.assertEqual(OPENAPI.count("TestagramSignature: []"), 2)
        for header in (
            "CF-Access-Client-Id",
            "CF-Access-Client-Secret",
            "X-Testagram-Timestamp",
            "X-Testagram-Nonce",
            "X-Testagram-Signature",
        ):
            self.assertIn(header, OPENAPI)
        self.assertNotIn("/api/internal/video-discovery/", OPENAPI)
        self.assertIn("never evicted to make room", OPENAPI.lower())
        self.assertIn("accepted, unexpired manifest", OPENAPI.lower())
        self.assertIn("accepted unexpired manifests are retained", OPENAPI)

    def test_governance_and_source_lock_include_both_real_ends_of_the_protocol(self):
        contract = GOVERNANCE["api_surfaces"]["vps_video_ingestion"]
        self.assertEqual(contract["contract_file"], "contracts/internal/openapi/vps-video-ingest-v1.yaml")
        self.assertEqual(contract["worker"], "Trendyzima/Testagram-backend-")
        self.assertEqual(contract["max_candidates_per_manifest"], 20)
        self.assertEqual(contract["max_manifest_ttl_seconds"], 14400)
        self.assertEqual(contract["media_bytes_downloaded_by_worker"], 0)
        self.assertIn("HMAC-SHA256", contract["authentication"])
        self.assertTrue(SOURCES["repositories"]["video-worker"]["d1Journal"]["hmacSha256Required"])
        self.assertIn("POST /v1/jobs", contract["direction"])
        self.assertIn("DELETE /v1/jobs/{job_id}", contract["direction"])
        self.assertIn("Trendyzima/Testagram-backend-", GOVERNANCE["api_surfaces"]["internal_service_apis"]["runtime_owner"])
        self.assertIn("Main dispatches Cloudflare Access-authenticated jobs", GOVERNANCE["repositories"][8]["apiDirection"])
        self.assertIn("worker/video-ingest-vps.ts", SOURCES["repositories"]["main"]["sourcePaths"])
        self.assertIn("tool/test_vps_video_ingestion.mjs", SOURCES["repositories"]["main"]["sourcePaths"])
        self.assertIn("cmd/video-feed-ingest/main.go", SOURCES["repositories"]["video-worker"]["sourcePaths"])
        self.assertIn("cmd/video-feed-ingest/main_test.go", SOURCES["repositories"]["video-worker"]["sourcePaths"])
        journal = GOVERNANCE["api_surfaces"]["d1_command_journal"]
        self.assertEqual(journal["operation_allowlist"], ["reaction.set.v1", "blogger.blogs.reconcile.v1", "blogger.blog.sync.v1"])
        self.assertIn("D1_JOURNAL_ENABLED remains false", journal["status"])
        self.assertEqual(journal["limits"]["max_state_bytes"], 16777216)
        self.assertEqual(journal["limits"]["max_request_bytes"], 65536)
        self.assertEqual(journal["limits"]["max_commands"], 1000)
        self.assertIn("cmd/d1-journal/main.go", SOURCES["repositories"]["video-worker"]["sourcePaths"])
        self.assertIn("cmd/d1-journal/main_test.go", SOURCES["repositories"]["video-worker"]["sourcePaths"])
        self.assertIn("reaction.set.v1", GOVERNANCE["repositories"][8]["apiDirection"])
        self.assertIn("outside the approved VPS runtime boundary", GOVERNANCE["api_surfaces"]["optional_federation_relay"]["status"])

    def test_hybrid_blogger_publish_contract_is_bounded_signed_and_idempotent(self):
        self.assertFalse(PUBLISH_REQUEST_SCHEMA["additionalProperties"])
        self.assertEqual(PUBLISH_REQUEST_SCHEMA["required"], [
            "access_token", "blog_id", "idempotency_key", "title",
            "content", "labels", "draft", "custom_metadata",
        ])
        self.assertEqual(PUBLISH_REQUEST_SCHEMA["properties"]["access_token"]["maxLength"], 4096)
        self.assertEqual(PUBLISH_REQUEST_SCHEMA["properties"]["blog_id"]["pattern"], "^[0-9]{5,30}$")
        self.assertEqual(PUBLISH_REQUEST_SCHEMA["properties"]["idempotency_key"]["minLength"], 16)
        self.assertEqual(PUBLISH_REQUEST_SCHEMA["properties"]["content"]["maxLength"], 100000)
        self.assertEqual(PUBLISH_REQUEST_SCHEMA["properties"]["labels"]["maxItems"], 20)
        self.assertIn("source_post_id", PUBLISH_REQUEST_SCHEMA["properties"])
        self.assertFalse(PUBLISH_RESPONSE_SCHEMA["additionalProperties"])
        self.assertEqual(PUBLISH_RESPONSE_SCHEMA["properties"]["publishStatus"]["enum"], ["succeeded", "failed", "unknown"])
        self.assertIn("/v1/publish:", PUBLISH_OPENAPI)
        self.assertIn("customMetaData.blueskiPublishKey", PUBLISH_OPENAPI)
        self.assertIn("never blindly retries", PUBLISH_OPENAPI)
        self.assertIn("access_token and content are transient request data", PUBLISH_OPENAPI)
        self.assertIn("shared by both routes", PUBLISH_OPENAPI)
        self.assertIn("failureStage=relay", PUBLISH_OPENAPI)
        self.assertIn("failureStage=provider", PUBLISH_OPENAPI)
        self.assertIn("at most four in-flight or queued publish requests", PUBLISH_OPENAPI)
        self.assertIn("TestagramSignature: []", PUBLISH_OPENAPI)
        self.assertIn("BLOGGER_PUBLISH_HMAC_KEY", PUBLISH_OPENAPI)
        self.assertIn("BLOGGER_PUBLISH_RELAY_ENABLED", PUBLISH_OPENAPI)
        self.assertIn("VIDEO_INGEST", PUBLISH_OPENAPI)
        self.assertIn("vps-blogger-publish-request-v1.schema.json", PUBLISH_OPENAPI)
        self.assertIn("vps-blogger-publish-response-v1.schema.json", PUBLISH_OPENAPI)

    def test_linked_blogger_google_subject_is_owner_only_and_contains_no_tokens(self):
        self.assertFalse(LINKED_BLOGGER_IDENTITY_SCHEMA["additionalProperties"])
        self.assertEqual(
            LINKED_BLOGGER_IDENTITY_SCHEMA["required"],
            ["status", "googleSubject", "googleEmail", "googleClientId"],
        )
        self.assertEqual(
            LINKED_BLOGGER_IDENTITY_SCHEMA["properties"]["googleSubject"]["type"],
            ["string", "null"],
        )
        self.assertEqual(
            LINKED_BLOGGER_IDENTITY_SCHEMA["properties"]["googleEmail"]["type"],
            ["string", "null"],
        )
        self.assertEqual(LINKED_BLOGGER_IDENTITY_SCHEMA["properties"]["googleClientId"]["type"], ["string", "null"])
        self.assertIn("never a client secret", LINKED_BLOGGER_IDENTITY_SCHEMA["properties"]["googleClientId"]["description"].lower())
        serialized = json.dumps(LINKED_BLOGGER_IDENTITY_SCHEMA).lower()
        self.assertNotIn("access_token", serialized)
        self.assertNotIn("refresh_token", serialized)
        self.assertIn("authenticated owner", LINKED_BLOGGER_IDENTITY_SCHEMA["description"].lower())

    def test_direct_blogger_receipt_reconciliation_is_owner_scoped_and_token_free(self):
        self.assertFalse(DIRECT_RECONCILE_REQUEST_SCHEMA["additionalProperties"])
        self.assertEqual(
            DIRECT_RECONCILE_REQUEST_SCHEMA["required"],
            ["blogId", "postId", "idempotencyKey"],
        )
        request_text = json.dumps(DIRECT_RECONCILE_REQUEST_SCHEMA).lower()
        self.assertNotIn("access_token", request_text)
        self.assertNotIn("content", DIRECT_RECONCILE_REQUEST_SCHEMA["properties"])
        self.assertFalse(DIRECT_RECONCILE_RESPONSE_SCHEMA["additionalProperties"])
        self.assertEqual(DIRECT_RECONCILE_RESPONSE_SCHEMA["properties"]["route"]["const"], "direct")
        self.assertIn("/api/posts/direct-reconcile:", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("customMetaData.blueskiPublishKey", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("blogger_post_owners", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("blogger_public_posts", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("never accepts a Blogger access token", DIRECT_RECONCILE_OPENAPI)

    def test_direct_route_admission_claim_and_provider_failure_are_contracted(self):
        for route in (
            "/api/posts/direct-admit:",
            "/api/posts/direct-provider-claim:",
            "/api/posts/direct-provider-failure:",
        ):
            self.assertIn(route, DIRECT_RECONCILE_OPENAPI)
        self.assertIn("operationId: admitDirectBloggerPublication", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("operationId: claimDirectBloggerProviderInsert", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("operationId: recordDirectBloggerProviderFailure", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("providerStatus:", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("not:\n                    const: 408", DIRECT_RECONCILE_OPENAPI)
        self.assertIn("publishMarker:", DIRECT_RECONCILE_OPENAPI)
        direct_routes = DIRECT_RECONCILE_OPENAPI.split("/api/posts/direct-admit:", 1)[1].split("components:", 1)[0]
        self.assertNotIn("access_token", direct_routes)
        self.assertNotIn("refresh_token", direct_routes)

    def test_d1_journal_contract_documents_all_three_allowlisted_operations(self):
        journal = (ROOT / "contracts/internal/openapi/d1-journal-v1.yaml").read_text()
        self.assertIn("reaction.set.v1", journal)
        self.assertIn("blogger.blogs.reconcile.v1", journal)
        self.assertIn("blogger.blog.sync.v1", journal)
        self.assertIn("D1JournalBloggerBlogSyncCommand", journal)
        self.assertIn("D1JournalBloggerBlogsReconcileCommand", journal)
        self.assertIn("D1JournalBlog", journal)
        self.assertIn("Request body exceeds 64 KiB", journal)
        self.assertIn("16 MiB total state", journal)
        self.assertNotIn("only accepted operation is reaction.set.v1", journal)

    def test_instabox_provider_api_contract_keeps_credentials_and_roles_separate(self):
        provider = (ROOT / "docs/INSTABOX_MACHINE_API_CONTRACT.md").read_text()
        self.assertIn("GET /v1/machines/{machine_name}", provider)
        self.assertIn("POST /v1/machines/{machine_id}/exec", provider)
        self.assertIn("INSTABOX_READONLY_API_KEY", provider)
        self.assertIn("INSTABOX_API_KEY", provider)
        self.assertIn("machines:read", provider)
        self.assertIn("machines:write", provider)
        self.assertIn("127.0.0.1:8788", provider)
        self.assertIn("port 3000", provider)
        self.assertIn("actions-rank", provider)
        self.assertIn("zero video bytes", provider)

    def test_datacentre_upstream_specs_are_historical_reference_only(self):
        boundary = (ROOT / "contracts/upstream/datacentre/README.md").read_text()
        self.assertIn("NOT PRODUCTION API CONTRACTS", boundary)
        self.assertIn("not a runtime, database, storage provider, identity authority or public API", boundary)
        self.assertIn("maximum four-hour TTL", boundary)
        self.assertIn("does not download, transcode, store, proxy or serve video bytes", boundary)


if __name__ == "__main__":
    unittest.main()
