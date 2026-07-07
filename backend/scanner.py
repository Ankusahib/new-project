import yara
import os
import hashlib

class YaraScanner:
    def __init__(self, rules_dir="yara_rules"):
        self.rules_dir = rules_dir
        self.rules = self._compile_rules()

    def _compile_rules(self):
        rule_files = {}
        if not os.path.exists(self.rules_dir):
            os.makedirs(self.rules_dir)
            
        for filename in os.listdir(self.rules_dir):
            if filename.endswith(".yar") or filename.endswith(".yara"):
                rule_files[filename] = os.path.join(self.rules_dir, filename)
        
        if not rule_files:
            return None
            
        try:
            return yara.compile(filepaths=rule_files)
        except Exception as e:
            print(f"YARA Compilation Error: {e}")
            return None

    def scan_file(self, file_path):
        if not self.rules:
            return {"error": "No YARA rules compiled"}
            
        try:
            matches = self.rules.match(file_path)
            return {
                "matches": [m.rule for m in matches],
                "is_malicious": len(matches) > 0,
                "metadata": [m.meta for m in matches]
            }
        except Exception as e:
            return {"error": str(e)}

    def get_file_hashes(self, file_path):
        sha256_hash = hashlib.sha256()
        md5_hash = hashlib.md5()
        with open(file_path, "rb") as f:
            for byte_block in iter(lambda: f.read(4096), b""):
                sha256_hash.update(byte_block)
                md5_hash.update(byte_block)
        return {
            "sha256": sha256_hash.hexdigest(),
            "md5": md5_hash.hexdigest()
        }
