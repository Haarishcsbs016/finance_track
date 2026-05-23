import requests
import json
import hashlib
import numpy as np
from typing import List, Dict, Any, Optional
from app.config import settings

class AIService:
    @staticmethod
    def get_api_provider() -> str:
        """Determines which API provider to use based on available keys."""
        if settings.GEMINI_API_KEY:
            return "gemini"
        elif settings.OPENAI_API_KEY:
            return "openai"
        return "mock"

    @classmethod
    async def generate_text(cls, prompt: str, system_instruction: Optional[str] = None) -> str:
        """Generates text from prompt using Gemini, OpenAI, or Mock fallback."""
        provider = cls.get_api_provider()
        
        if provider == "gemini":
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key={settings.GEMINI_API_KEY}"
                payload = {
                    "contents": [{"parts": [{"text": prompt}]}]
                }
                if system_instruction:
                    payload["systemInstruction"] = {
                        "parts": [{"text": system_instruction}]
                    }
                response = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=15)
                if response.status_code == 200:
                    data = response.json()
                    return data["candidates"][0]["content"]["parts"][0]["text"]
                else:
                    print(f"Gemini API Error {response.status_code}: {response.text}")
            except Exception as e:
                print(f"Gemini generation exception: {e}")
                
        elif provider == "openai":
            try:
                url = "https://api.openai.com/v1/chat/completions"
                messages = []
                if system_instruction:
                    messages.append({"role": "system", "content": system_instruction})
                messages.append({"role": "user", "content": prompt})
                
                payload = {
                    "model": "gpt-4o-mini",
                    "messages": messages,
                    "temperature": 0.7
                }
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {settings.OPENAI_API_KEY}"
                }
                response = requests.post(url, json=payload, headers=headers, timeout=15)
                if response.status_code == 200:
                    return response.json()["choices"][0]["message"]["content"]
                else:
                    print(f"OpenAI API Error {response.status_code}: {response.text}")
            except Exception as e:
                print(f"OpenAI generation exception: {e}")

        # Fallback Mock Generator
        return cls._generate_mock_response(prompt, system_instruction)

    @classmethod
    async def get_embedding(cls, text: str) -> List[float]:
        """Generates embedding vector for a given text."""
        provider = cls.get_api_provider()
        
        if provider == "gemini":
            try:
                url = f"https://generativelanguage.googleapis.com/v1beta/models/text-embedding-004:embedContent?key={settings.GEMINI_API_KEY}"
                payload = {
                    "model": "models/text-embedding-004",
                    "content": {"parts": [{"text": text}]}
                }
                response = requests.post(url, json=payload, headers={"Content-Type": "application/json"}, timeout=10)
                if response.status_code == 200:
                    return response.json()["embedding"]["values"]
            except Exception as e:
                print(f"Gemini Embedding Error: {e}")
                
        elif provider == "openai":
            try:
                url = "https://api.openai.com/v1/embeddings"
                payload = {
                    "input": text,
                    "model": "text-embedding-3-small"
                }
                headers = {
                    "Content-Type": "application/json",
                    "Authorization": f"Bearer {settings.OPENAI_API_KEY}"
                }
                response = requests.post(url, json=payload, headers=headers, timeout=10)
                if response.status_code == 200:
                    return response.json()["data"][0]["embedding"]
            except Exception as e:
                print(f"OpenAI Embedding Error: {e}")

        # Fallback Mock Embedding (128-dim deterministic vector based on word hashes)
        return cls._generate_mock_embedding(text)

    @staticmethod
    def _generate_mock_embedding(text: str) -> List[float]:
        """Generates a pseudo-semantic deterministic vector (128 dimensions) for offline matching."""
        vector = np.zeros(128)
        words = text.lower().split()
        if not words:
            return list(vector)
            
        for word in words:
            # Hash each word to map it to dimensions [0, 127]
            h = hashlib.md5(word.encode()).hexdigest()
            idx = int(h, 16) % 128
            # Increment weight for this dimension
            vector[idx] += 1.0
            
        # Normalize vector
        norm = np.linalg.norm(vector)
        if norm > 0:
            vector = vector / norm
            
        return [float(x) for x in vector]

    @staticmethod
    def _generate_mock_response(prompt: str, system_instruction: str = None) -> str:
        """Simulates helpful financial suggestions based on prompt keywords."""
        prompt_lower = prompt.lower()
        
        # Check for budgeting advice
        if "save" in prompt_lower or "saving" in prompt_lower:
            return (
                "Here are some simulated tips to boost your savings:\n\n"
                "1. **Apply the 50/30/20 Rule**: Allocate 50% of income to Needs (rent, bills), "
                "30% to Wants (dining, shopping), and 20% directly to Savings.\n"
                "2. **Reduce Dining Out**: Cutting down food delivery by just one meal a week can save upwards of ₹2,500 monthly.\n"
                "3. **Track Subscriptions**: Audit unused streaming or app services. Cancelling a single ₹299/month service adds up.\n"
                "4. **Automate Savings**: Set up an auto-transfer of 10% of your income to a separate savings account on payday."
            )
        elif "budget" in prompt_lower or "student" in prompt_lower:
            return (
                "Based on financial suggestions for tight budgets (e.g. students or entry-level roles):\n\n"
                "• **Food & Groceries**: ₹4,000 (20% of a ₹20,000 budget). Try cooking at home to cut costs.\n"
                "• **Travel & Commute**: ₹2,000 (10%). Use public transit or student passes.\n"
                "• **Rent & Bills**: ₹8,000 (40%). Sharing accommodation splits costs.\n"
                "• **Entertainment & Wants**: ₹2,000 (10%). Stick to free events and student discounts.\n"
                "• **Savings / Emergency**: ₹4,000 (20%). Build an emergency fund of 3-6 months of expenses."
            )
        elif "food" in prompt_lower or "eat" in prompt_lower:
            return (
                "It looks like you're asking about your food expenses. Food and restaurant deliveries "
                "are the most common categories for budget leaks. \n\n"
                "**Actionable Advice**:\n"
                "• Cook large batches on weekends to cover weekday lunches.\n"
                "• Limit restaurant dining to weekends only.\n"
                "• Set a weekly food allowance and keep physical cash for groceries to avoid impulse buying."
            )
        
        # Generic fallback
        context_str = ""
        if "context" in prompt_lower:
            context_str = " (using retrieved financial documentation context)"
            
        return (
            f"Hello! I am your AI Financial Mentor{context_str}. \n\n"
            "I've analyzed your request. To help you manage your personal finances better, "
            "make sure to keep your transactions up to date, establish clear monthly budget categories, "
            "and review the Agent Workspace logs to see what savings guidelines are recommended for your profile."
        )
