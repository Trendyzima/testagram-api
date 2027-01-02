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
    "federated-content": "Trendyzima/federated-content",
}

class FusionMeshContractTests(unittest.TestCase):
    def test_exact_ten_integration_nodes(self):
        nodes = {node["id"]: node["repository"] for node in GRAPH["nodes"]}
        self.assertEqual(nodes, EXPECTED)
        self.assertEqual(len(GRAPH["nodes"]), 10)

    def test_ten_organ_matrix_excludes_auxiliary_data_centre(self):
        matrix = (ROOT / "contracts/registry/ten-organ-fusion-matrix.md").read_text()
        legacy = json.loads((ROOT / "contracts/registry/nine-repository-architecture.json").read_text())
        self.assertIn("| Federated Content — `federated-content` |", matrix)
        self.assertNotIn("| Data Centre — `Testagram-data-centre-` |", matrix)
        self.assertIn("Auxiliary conformance support outside the ten", matrix)
        self.assertFalse(legacy["authoritative_membership"])
        self.assertEqual(legacy["superseded_by"], "contracts/registry/repository-fusion-mesh-v1.json")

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
        self.assertIn("metadata-only immutable ledger records polled by all ten repositories", transport["notification_delivery"])
        self.assertIn("no cross-repository runtime dispatch", transport["notification_delivery"])
        self.assertEqual(GRAPH["status"], "authoritative-ten-registry-corrected-current-ten-receiver-reconciliation-pending-production-runtime-event-transport-not-implemented")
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
        self.assertEqual(SCHEMA["properties"]["occurred_at"]["maxLength"], 64)
        self.assertNotIn("token", SCHEMA["properties"])
        self.assertNotIn("secret", SCHEMA["properties"])
        self.assertNotIn("private_content", SCHEMA["properties"])
        payload_ref = SCHEMA["properties"]["payload_ref"]
        self.assertEqual(payload_ref["pattern"], "^blueski:[A-Za-z0-9._:-]{1,180}$")
        self.assertRegex("blueski:asset:abc123", payload_ref["pattern"])
        self.assertIsNone(re.fullmatch(payload_ref["pattern"], "https://blogger.googleusercontent.com/media/file.jpg"))
        self.assertIn("never a URL", payload_ref["description"])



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
        self.assertEqual(receipts["required_receivers"], 10)
        self.assertIn("same event_id and event_digest", receipts["acceptance"])
        self.assertIn("only its own repository-scoped acknowledgment", receipts["permissions"])
        self.assertIn("legacy ten-receiver receipts predate the authoritative registry correction", receipts["status"])
        self.assertIn("superseded Data Centre inventory", transport["pull_ledger"]["status"])
        self.assertIn("ten independent repository branches", transport["pull_ledger"]["reconciliation"])
        evidence = receipts["evidence"]
        self.assertEqual(evidence["event_id"], "f3b9c1a4-7e26-4d85-9a31-6c0e2f8b4d57")
        self.assertEqual(evidence["event_digest"], "9c4e63f09db83fd0cee8566992c87f3b17ab6bedfc8994e2d5aacd3984d389b6")
        self.assertEqual(evidence["accepted_receipts_observed"], 10)
        self.assertEqual(evidence["required_receipts"], 10)
        self.assertIn("superseded inventory", evidence["note"])
        controlled = transport["pull_ledger"]["controlled_test"]
        self.assertEqual(controlled["accepted_receipts_observed"], 10)
        self.assertTrue(controlled["reconciliation_workflow_run_verified"])
        self.assertEqual(controlled["status"], "historical-superseded-registry-evidence")
        self.assertEqual(controlled["reconciliation_workflow_run_id"], 51633000014)
        self.assertEqual(controlled["reconciliation_workflow_run_commit"], "3235e265cda795c9bb3b2fb4a2fe53540cbef290")
        reconciliation = controlled["reconciliation_result"]
        self.assertEqual(reconciliation["status"], "historical-superseded-registry-evidence")
        self.assertEqual(reconciliation["events_checked"], 2)
        self.assertEqual(reconciliation["accepted_receipts"], 20)
        self.assertEqual(reconciliation["missing_nodes"], 0)
        self.assertEqual(reconciliation["conflicts"], 0)
        self.assertEqual(reconciliation["pending_events"], 0)
        self.assertEqual(reconciliation["unverified_events"], 0)
        self.assertEqual(len(reconciliation["event_results"]), 2)
        self.assertTrue(all(event["accepted_receipts"] == 10 and event["expected_receivers"] == 10 and event["status"] == "historical-superseded-registry-evidence" for event in reconciliation["event_results"]))
        self.assertEqual(len(receipts["additional_controlled_events"]), 1)
        self.assertEqual(receipts["additional_controlled_events"][0]["accepted_receipts_observed"], 10)
        self.assertIn("retention/archival acceptance", transport["pull_ledger"]["status"])
        self.assertEqual(GRAPH["status"], "authoritative-ten-registry-corrected-current-ten-receiver-reconciliation-pending-production-runtime-event-transport-not-implemented")

    def test_media_and_research_boundaries_are_preserved(self):
        serialized = json.dumps(GRAPH).lower()
        self.assertIn("temporary", serialized)
        self.assertIn("not a permanent media origin", serialized)
        self.assertIn("offline research", serialized)
        self.assertIn("blogger remains the durable canonical origin", serialized)

if __name__ == "__main__":
    unittest.main()
