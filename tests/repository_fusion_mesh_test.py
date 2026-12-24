import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
GRAPH = json.loads((ROOT / "contracts/registry/repository-fusion-mesh-v1.json").read_text())
SCHEMA = json.loads((ROOT / "contracts/schemas/repository-event-v1.schema.json").read_text())
ACK_SCHEMA = json.loads((ROOT / "contracts/schemas/repository-acknowledgment-v1.schema.json").read_text())

EXPECTED = {
    "main": "Trendyzima/blogger-and-GitHub-",
    "flutter": "Trendyzima/testagram-flutter-client-",
    "api-contracts": "Trendyzima/testagram-api",
    "actions-rank": "Trendyzima/actions-rank",
    "federation": "Trendyzima/federation",
    "cdn-compat": "Trendyzima/cdn-",
    "algorithm": "Trendyzima/the-algorithm",
    "community-notes": "Trendyzima/communitynotes",
    "video-staging": "Trendyzima/Testagram-backend-",
}

class FusionMeshContractTests(unittest.TestCase):
    def test_exact_nine_repository_nodes(self):
        nodes = {node["id"]: node["repository"] for node in GRAPH["nodes"]}
        self.assertEqual(nodes, EXPECTED)
        self.assertEqual(len(GRAPH["nodes"]), 9)

    def test_every_node_is_connected(self):
        edges = GRAPH["edges"]
        connected = {edge[key] for edge in edges for key in ("from", "to")}
        self.assertEqual(connected, set(EXPECTED))
        for edge in edges:
            self.assertIn(edge["from"], EXPECTED)
            self.assertIn(edge["to"], EXPECTED)
            self.assertNotEqual(edge["from"], edge["to"])
            self.assertTrue(edge["channel"])

    def test_main_is_the_only_production_authority(self):
        main = next(node for node in GRAPH["nodes"] if node["id"] == "main")
        self.assertEqual(main["role"], "sole-product-runtime-and-production-state-authority")
        self.assertTrue(any("only production API" in item for item in GRAPH["invariants"]))
        self.assertTrue(any("No cross-repository event can deploy production" in item for item in GRAPH["invariants"]))

    def test_transport_is_safe_and_observable(self):
        transport = GRAPH["transport"]
        self.assertIn("metadata-only immutable ledger records polled by all nine repositories", transport["notification_delivery"])
        self.assertIn("no cross-repository runtime dispatch", transport["notification_delivery"])
        self.assertEqual(GRAPH["status"], "ci-control-plane-active-runtime-event-transport-not-implemented")
        self.assertIn("event_id plus SHA-256 canonical event digest", transport["idempotency_key"])
        self.assertIn("immutable", transport["source_reference"])
        self.assertIn("repository-scoped contents: write", transport["permissions"])
        self.assertIn("scheduled receiver polling", transport["retry"])
        self.assertIn("pending", transport["failure_states"])
        self.assertIn("blocked", transport["failure_states"])

    def test_event_schema_is_closed_and_versioned(self):
        self.assertEqual(SCHEMA["type"], "object")
        self.assertFalse(SCHEMA["additionalProperties"])
        self.assertEqual(SCHEMA["properties"]["schema_version"]["const"], 1)
        required = set(SCHEMA["required"])
        self.assertTrue({"event_id", "producer", "source_commit", "contract_version", "correlation_id"} <= required)
        self.assertEqual(SCHEMA["properties"]["source_commit"]["pattern"], "^[a-f0-9]{40}$")
        self.assertNotIn("token", SCHEMA["properties"])
        self.assertNotIn("secret", SCHEMA["properties"])
        self.assertNotIn("private_content", SCHEMA["properties"])


    def test_acknowledgment_schema_binds_receipt_to_exact_event_and_repository(self):
        self.assertEqual(ACK_SCHEMA["type"], "object")
        self.assertFalse(ACK_SCHEMA["additionalProperties"])
        required = set(ACK_SCHEMA["required"])
        self.assertTrue({
            "event_id", "event_digest", "node_id", "repository", "ack_status",
            "received_at", "source_commit", "receiver_commit", "verifier_commit",
            "correlation_id"
        } <= required)
        self.assertEqual(set(ACK_SCHEMA["properties"]["node_id"]["enum"]), set(EXPECTED))
        self.assertEqual(set(ACK_SCHEMA["properties"]["repository"]["enum"]), set(EXPECTED.values()))
        self.assertEqual(ACK_SCHEMA["properties"]["event_digest"]["pattern"], "^[a-f0-9]{64}$")
        self.assertEqual(set(ACK_SCHEMA["properties"]["ack_status"]["enum"]), {"accepted", "rejected"})
        self.assertIn("rejection_code", ACK_SCHEMA["properties"])
        transport = GRAPH["transport"]
        receipts = transport["receiver_acknowledgments"]
        self.assertEqual(receipts["required_receivers"], 9)
        self.assertIn("same event_id and event_digest", receipts["acceptance"])
        self.assertIn("only its own repository-scoped acknowledgment", receipts["permissions"])
        self.assertEqual(receipts["status"], "controlled-test-nine-of-nine-accepted-receipts-observed")
        self.assertEqual(transport["pull_ledger"]["status"], "controlled-test-published; nine matching accepted receipts observed; automated reconciliation and retention acceptance remain prerequisites for activation")
        self.assertIn("nine independent repository branches", transport["pull_ledger"]["reconciliation"])
        evidence = receipts["evidence"]
        self.assertEqual(evidence["event_id"], "f3b9c1a4-7e26-4d85-9a31-6c0e2f8b4d57")
        self.assertEqual(evidence["event_digest"], "9c4e63f09db83fd0cee8566992c87f3b17ab6bedfc8994e2d5aacd3984d389b6")
        self.assertEqual(evidence["accepted_receipts_observed"], 9)
        self.assertEqual(evidence["required_receipts"], 9)
        self.assertIn("not production event-transport activation", evidence["note"])
        controlled = transport["pull_ledger"]["controlled_test"]
        self.assertEqual(controlled["accepted_receipts_observed"], 9)
        self.assertTrue(controlled["reconciliation_workflow_run_verified"])
        self.assertEqual(controlled["reconciliation_workflow_run_id"], 51481898288)
        self.assertEqual(controlled["reconciliation_workflow_run_commit"], "f91ecc2d23ff12afa66280a361d741e2db5ecacb")
        reconciliation = controlled["reconciliation_result"]
        self.assertEqual(reconciliation["status"], "complete")
        self.assertEqual(reconciliation["events_checked"], 1)
        self.assertEqual(reconciliation["accepted_receipts"], 9)
        self.assertEqual(reconciliation["missing_nodes"], 0)
        self.assertEqual(reconciliation["conflicts"], 0)
        self.assertEqual(reconciliation["pending_events"], 0)
        self.assertEqual(reconciliation["unverified_events"], 0)
        self.assertIn("retention/archival acceptance", transport["pull_ledger"]["status"])
        self.assertEqual(GRAPH["status"], "ci-control-plane-active-runtime-event-transport-not-implemented")

    def test_media_and_research_boundaries_are_preserved(self):
        serialized = json.dumps(GRAPH).lower()
        self.assertIn("temporary", serialized)
        self.assertIn("not a permanent media origin", serialized)
        self.assertIn("offline research", serialized)
        self.assertIn("blogger remains the durable canonical origin", serialized)

if __name__ == "__main__":
    unittest.main()
