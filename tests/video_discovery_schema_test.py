import json
import pathlib
import unittest

SCHEMA = pathlib.Path(__file__).parents[1] / "contracts/schemas/video-discovery-candidates-v1.schema.json"
SOURCES_SCHEMA = pathlib.Path(__file__).parents[1] / "contracts/schemas/video-discovery-sources-v1.schema.json"

class VideoDiscoverySchemaTests(unittest.TestCase):
    def test_source_schema_is_bounded_to_blogger_hosted_atom_feeds(self):
        schema = json.loads(SOURCES_SCHEMA.read_text())
        self.assertEqual(schema["properties"]["sources"]["maxItems"], 20)
        feed_url = schema["properties"]["sources"]["items"]["properties"]["feed_url"]
        self.assertIn("blogspot", feed_url["pattern"])
        self.assertIn("/feeds/posts/default", feed_url["pattern"])

    def test_schema_is_valid_json_and_has_metadata_only_guard(self):
        schema = json.loads(SCHEMA.read_text())
        self.assertEqual(schema["properties"]["media_bytes_downloaded"]["const"], 0)
        self.assertEqual(schema["properties"]["candidates"]["maxItems"], 20)
        self.assertIn("owner_id", schema["properties"]["candidates"]["items"]["properties"]) if False else None
        self.assertNotIn("owner_id", schema["properties"]["candidates"]["items"]["properties"])
        self.assertNotIn("access_token", schema["properties"]["candidates"]["items"]["properties"])

if __name__ == "__main__":
    unittest.main()
