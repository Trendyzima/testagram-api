import json
import pathlib
import unittest
from datetime import datetime, timedelta, timezone

ROOT = pathlib.Path(__file__).resolve().parents[1]
JOB = json.loads((ROOT / "contracts/schemas/federation-relay-job-v1.schema.json").read_text())
ACK = json.loads((ROOT / "contracts/schemas/federation-relay-ack-v1.schema.json").read_text())
OPENAPI = (ROOT / "contracts/internal/openapi/federation-relay-v1.yaml").read_text()


class FederationRelayContractTests(unittest.TestCase):
    def test_job_schema_is_closed_metadata_only_and_bounded(self):
        self.assertFalse(JOB["additionalProperties"])
        self.assertEqual(JOB["required"], ["version","id","delivery_id","activity_id","idempotency_key","lease_token","created_at","expires_at","attempt"])
        self.assertEqual(JOB["properties"]["attempt"]["maximum"], 4)
        self.assertIn("lease_token", JOB["required"])
        self.assertEqual(JOB["properties"]["lease_token"]["pattern"], "^[a-f0-9]{64}$")
        self.assertEqual(JOB["properties"]["activity_id"]["pattern"], "^https://")
        for forbidden in ("inbox_url","payload","activity_json","private_key","actor_key","member_id","credentials","media_bytes"):
            self.assertNotIn(forbidden, JOB["properties"])

    def test_ack_requires_remote_2xx_for_delivered_outcome(self):
        self.assertFalse(ACK["additionalProperties"])
        rule = ACK["allOf"][0]
        self.assertEqual(rule["if"]["properties"]["outcome"]["const"], "delivered")
        self.assertEqual(rule["then"]["properties"]["http_status"]["minimum"], 200)
        self.assertEqual(rule["then"]["properties"]["http_status"]["maximum"], 299)
        self.assertIn("lease_token", ACK["required"])
        self.assertEqual(ACK["properties"]["lease_token"]["pattern"], "^[a-f0-9]{64}$")

    def test_openapi_exposes_only_private_offer_execution_and_ack_routes(self):
        for route in ("/v1/relay/jobs:", "/v1/relay/jobs/{job_id}/execution:", "/v1/relay/jobs/{job_id}/ack:"):
            self.assertIn(route, OPENAPI)
        self.assertIn("https://ingest.blueski.top", OPENAPI)
        self.assertIn("/v1/relay/healthz:", OPENAPI)
        self.assertNotIn("  /healthz:", OPENAPI)
        self.assertIn("https://api.blueski.top", OPENAPI)
        self.assertIn("dedicated federation-relay", OPENAPI)
        self.assertIn("video-ingest key", OPENAPI)
        self.assertIn("rebinding", OPENAPI)
        self.assertIn("memory-only", OPENAPI)
        self.assertIn("lease_token", OPENAPI)
        self.assertIn("fallback_headers:", OPENAPI)
        self.assertIn("content-digest", OPENAPI)
        self.assertIn("Main must deliver directly", OPENAPI)
        self.assertNotIn("private_key:", OPENAPI)
        self.assertNotIn("actor_registry:", OPENAPI)

    def test_runtime_ttl_and_retry_bounds_are_explicit_in_schema_and_docs(self):
        self.assertEqual(JOB["properties"]["attempt"]["maximum"], 4)
        self.assertIn("15 minutes", (ROOT / "docs/OPTIONAL_FEDERATION_RELAY_CONTRACT_V1.md").read_text())
        self.assertIn("64 MiB", (ROOT / "docs/OPTIONAL_FEDERATION_RELAY_CONTRACT_V1.md").read_text())
        self.assertIn("FIFO", (ROOT / "docs/OPTIONAL_FEDERATION_RELAY_CONTRACT_V1.md").read_text())


if __name__ == "__main__":
    unittest.main()
