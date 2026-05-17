import os

LLM_BACKEND = os.getenv('LLM_BACKEND', 'ollama')
OLLAMA_URL = os.getenv('OLLAMA_URL', 'http://localhost:11434')
OPENAI_API_KEY = os.getenv('OPENAI_API_KEY', '')
OPENAI_MODEL = os.getenv('OPENAI_MODEL', 'gpt-4o-mini')
MODEL_NAME = os.getenv('MODEL_NAME', 'llama3.2:1b')
PORT = int(os.getenv('PORT', '8200')) if os.getenv('PORT', '').isdigit() else 8200