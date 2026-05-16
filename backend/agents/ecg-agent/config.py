import os
from dotenv import load_dotenv

load_dotenv()

PORT = int(os.getenv("ECG_AGENT_PORT", "8000"))
BLOB_TOKEN = os.getenv("BLOB_TOKEN", "")
