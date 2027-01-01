from __future__ import annotations

import json
import unittest
from pathlib import Path

import yaml


ROOT = Path(__file__).resolve().parents[1]
SPEC_PATH = ROOT / "contracts/internal/openapi/direct-blogger-publish-reconcile-v1.yaml"
REQUEST_SCHEMA_PATH = ROOT / "contracts/schemas/direct-blogger-publish-reconcile-request-v1.schema.json"
RESPONSE_SCHEMA_PATH = ROOT / "contracts/schemas/direct-blogger-publish-reconcile-response-v1.schema.json"

DIRECT_PATHS = (
    "/api/posts/direct-admit",
    "/api/posts/direct-provider-claim",
    "/api/posts/direct-provider-failure",
    "/api/posts/direct-reconcile",
)
FORBIDDEN_REQUEST_FIELDS = {
    "access_token",
    "accessToken",
    "refresh_token",
    "refreshToken",
    "token",
    "content",
    "body",
    "postBody",
    "destinationUrl",
    "bloggerUrl",
}
ATTEMPT_ID_PATTERN = r"^[A-Za-z0-9_-]{32,64}$"


class DirectBloggerPublishContractTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        cls.spec = yaml.safe_load(SPEC_PATH.read_text(encoding="utf-8"))

    def _request_schema(self, path: str) -> dict:
        operation = self.spec["paths"][path]["post"]
        schema = operation["requestBody"]["content"]["application/json"]["schema"]
        if "$ref" in schema:
            target = (SPEC_PATH.parent / schema["$ref"]).resolve()
            return json.loads(target.read_text(encoding="utf-8"))
        return schema

    def test_all_direct_route_operations_are_session_authenticated(self) -> None:
        self.assertEqual(self.spec["servers"][0]["url"], "https://api.blueski.top")
        self.assertIn("TestagramSession", self.spec["components"]["securitySchemes"])
        operation_ids = []
        for path in DIRECT_PATHS:
            operation = self.spec["paths"][path]["post"]
            operation_ids.append(operation["operationId"])
            self.assertIn({"TestagramSession": []}, operation["security"])
        self.assertEqual(len(operation_ids), len(set(operation_ids)))

    def test_direct_requests_never_accept_credentials_or_post_content(self) -> None:
        for path in DIRECT_PATHS:
            schema = self._request_schema(path)
            properties = set(schema.get("properties", {}))
            self.assertFalse(
                properties & FORBIDDEN_REQUEST_FIELDS,
                f"{path} accepts forbidden request fields: {properties & FORBIDDEN_REQUEST_FIELDS}",
            )
        reconcile = json.loads(REQUEST_SCHEMA_PATH.read_text(encoding="utf-8"))
        self.assertEqual(set(reconcile["properties"]), {"blogId", "postId", "idempotencyKey"})

    def test_provider_claim_returns_main_issued_attempt_identifier(self) -> None:
        operation = self.spec["paths"]["/api/posts/direct-provider-claim"]["post"]
        response = operation["responses"]["200"]["content"]["application/json"]["schema"]
        self.assertIn("providerAttemptId", response["required"])
        attempt = response["properties"]["providerAttemptId"]
        self.assertEqual(attempt["pattern"], ATTEMPT_ID_PATTERN)
        self.assertEqual(attempt["minLength"], 32)
        self.assertEqual(attempt["maxLength"], 64)

    def test_provider_failure_is_fenced_by_the_same_attempt_identifier(self) -> None:
        operation = self.spec["paths"]["/api/posts/direct-provider-failure"]["post"]
        request = self._request_schema("/api/posts/direct-provider-failure")
        self.assertIn("providerAttemptId", request["required"])
        self.assertEqual(request["properties"]["providerAttemptId"]["pattern"], ATTEMPT_ID_PATTERN)
        self.assertIn("providerAttemptId", operation["responses"]["200"]["content"]["application/json"]["schema"]["required"])
        self.assertEqual(
            request["properties"]["providerStatus"]["not"]["const"],
            408,
            "timeouts must never be recorded as definitive provider rejections",
        )

    def test_reconcile_response_is_the_minimal_canonical_receipt(self) -> None:
        response = json.loads(RESPONSE_SCHEMA_PATH.read_text(encoding="utf-8"))
        self.assertEqual(
            set(response["properties"]),
            {"id", "url", "title", "draft", "published", "publishStatus", "route"},
        )
        self.assertEqual(response["properties"]["publishStatus"]["const"], "succeeded")
        self.assertEqual(response["properties"]["route"]["const"], "direct")
        self.assertNotIn("testagram.site", REQUEST_SCHEMA_PATH.read_text(encoding="utf-8"))
        self.assertNotIn("testagram.site", RESPONSE_SCHEMA_PATH.read_text(encoding="utf-8"))


if __name__ == "__main__":
    unittest.main()
