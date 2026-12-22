import json
import pathlib
import re
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
GRAPH = json.loads((ROOT / "contracts/registry/repository-fusion-mesh-v1.json").read_text())
SCHEMA = json.loads((ROOT / "contracts/schemas/repository-event-v1.schema.json").read_text())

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
        self.assertIn("CI status and source-commit verification only", transport["notification_delivery"])
        self.assertIn("no cross-repository runtime event dispatch", transport["notification_delivery"])
        self.assertEqual(GRAPH["status"], "ci-control-plane-active-runtime-event-transport-not-implemented")
        self.assertIn("event_id is reserved", transport["idempotency_key"])
        self.assertIn("runtime delivery is not active", transport["idempotency_key"])
        self.assertIn("immutable", transport["source_reference"])
        self.assertIn("least-privilege", transport["permissions"])
        self.assertIn("no custom queue", transport["retry"])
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

    def test_media_and_research_boundaries_are_preserved(self):
        serialized = json.dumps(GRAPH).lower()
        self.assertIn("temporary", serialized)
        self.assertIn("not a permanent media origin", serialized)
        self.assertIn("offline research", serialized)
        self.assertIn("blogger remains the durable canonical origin", serialized)

if __name__ == "__main__":
    unittest.main()
