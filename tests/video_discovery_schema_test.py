import json
import pathlib
import unittest

SCHEMA = pathlib.Path(__file__).parents[1] / "contracts/schemas/video-discovery-candidates-v1.schema.json"

class VideoDiscoverySchemaTests(unittest.TestCase):
    def test_schema_is_valid_json_and_has_metadata_only_guard(self):
        schema = json.loads(SCHEMA.read_text())
        self.assertEqual(schema["properties"]["media_bytes_downloaded"]["const"], 0)
        self.assertEqual(schema["properties"]["candidates"]["maxItems"], 500)
        self.assertIn("owner_id", schema["properties"]["candidates"]["items"]["properties"]) if False else None
        self.assertNotIn("owner_id", schema["properties"]["candidates"]["items"]["properties"])
        self.assertNotIn("access_token", schema["properties"]["candidates"]["items"]["properties"])

if __name__ == "__main__":
    unittest.main()
