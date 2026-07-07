import httpx
import os
from dotenv import load_dotenv

load_dotenv()

class ExternalIntelligence:
    def __init__(self):
        self.vt_key = os.getenv("VIRUSTOTAL_API_KEY")
        self.abuse_key = os.getenv("ABUSEIPDB_API_KEY")
        self.timeout = 10.0

    async def check_vt_hash(self, file_hash):
        if not self.vt_key or "your_vt_key" in self.vt_key:
            return {"error": "VirusTotal API Key missing"}
        
        url = f"https://www.virustotal.com/api/v3/files/{file_hash}"
        headers = {"x-apikey": self.vt_key}
        
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                response = await client.get(url, headers=headers)
                if response.status_code == 200:
                    data = response.json()
                    stats = data['data']['attributes']['last_analysis_stats']
                    return {
                        "source": "VirusTotal",
                        "malicious": stats['malicious'],
                        "suspicious": stats['suspicious'],
                        "undetected": stats['undetected'],
                        "total_engines": sum(stats.values())
                    }
                return {"error": f"VT Error: {response.status_code}"}
            except Exception as e:
                return {"error": str(e)}

    async def check_abuse_ip(self, ip_address):
        if not self.abuse_key or "your_abuse_key" in self.abuse_key:
            return {"error": "AbuseIPDB API Key missing"}
            
        url = "https://api.abuseipdb.com/api/v2/check"
        params = {"ipAddress": ip_address, "maxAgeInDays": "90"}
        headers = {"Key": self.abuse_key, "Accept": "application/json"}
        
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            try:
                response = await client.get(url, headers=headers, params=params)
                if response.status_code == 200:
                    data = response.json()
                    return {
                        "source": "AbuseIPDB",
                        "score": data['data']['abuseConfidenceScore'],
                        "total_reports": data['data']['totalReports'],
                        "country": data['data']['countryCode'],
                        "usage_type": data['data']['usageType']
                    }
                return {"error": f"AbuseIPDB Error: {response.status_code}"}
            except Exception as e:
                return {"error": str(e)}
