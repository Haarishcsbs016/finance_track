import io
import re
import numpy as np
from typing import List, Dict, Any, Tuple
from pypdf import PdfReader
from app.database import get_db
from app.services.ai_service import AIService
from bson import ObjectId
from datetime import datetime

class RAGService:
    @staticmethod
    def chunk_text(text: str, chunk_size: int = 350, overlap: int = 50) -> List[str]:
        """Splits text into chunks of specified word length with overlap."""
        # Normalize whitespace
        text = re.sub(r'\s+', ' ', text).strip()
        words = text.split(' ')
        
        chunks = []
        if len(words) <= chunk_size:
            return [text]
            
        i = 0
        while i < len(words):
            chunk_words = words[i:i + chunk_size]
            chunk_text = " ".join(chunk_words)
            chunks.append(chunk_text)
            i += (chunk_size - overlap)
            
        return chunks

    @classmethod
    async def extract_and_index_file(cls, filename: str, content_bytes: bytes) -> Dict[str, Any]:
        """Extracts text from file (PDF, TXT, or MD), chunks it, generates embeddings, and saves to MongoDB."""
        text = ""
        db = get_db()
        
        if filename.endswith(".pdf"):
            try:
                pdf_file = io.BytesIO(content_bytes)
                reader = PdfReader(pdf_file)
                for page in reader.pages:
                    page_text = page.extract_text()
                    if page_text:
                        text += page_text + "\n"
            except Exception as e:
                raise Exception(f"Failed to parse PDF file: {e}")
        else:
            # Plain text or Markdown
            try:
                text = content_bytes.decode("utf-8")
            except UnicodeDecodeError:
                text = content_bytes.decode("latin-1")
                
        if not text.strip():
            raise Exception("File is empty or contains no extractable text.")
            
        # Create Document entry
        doc_entry = {
            "title": filename,
            "created_at": datetime.utcnow()
        }
        doc_result = await db.rag_documents.insert_one(doc_entry)
        document_id = str(doc_result.inserted_id)
        
        # Chunk text
        chunks = cls.chunk_text(text)
        
        # Index chunks
        chunk_entries = []
        for idx, chunk in enumerate(chunks):
            # Generate embedding vector
            embedding = await AIService.get_embedding(chunk)
            chunk_entries.append({
                "document_id": document_id,
                "chunk_index": idx,
                "text": chunk,
                "embedding": embedding,
                "created_at": datetime.utcnow()
            })
            
        if chunk_entries:
            await db.rag_chunks.insert_many(chunk_entries)
            
        return {
            "id": document_id,
            "title": filename,
            "chunk_count": len(chunks),
            "created_at": doc_entry["created_at"]
        }

    @classmethod
    async def retrieve_relevant_chunks(cls, query: str, limit: int = 3) -> List[Dict[str, Any]]:
        """Finds the most similar document chunks using cosine similarity in NumPy."""
        db = get_db()
        
        # 1. Generate query embedding
        query_embedding = await AIService.get_embedding(query)
        q_vec = np.array(query_embedding)
        q_norm = np.linalg.norm(q_vec)
        
        if q_norm == 0:
            return []
            
        # 2. Retrieve all chunks from database
        chunks = []
        async for chunk in db.rag_chunks.find():
            chunks.append(chunk)
            
        if not chunks:
            return []
            
        # 3. Calculate cosine similarity
        results = []
        for chunk in chunks:
            chunk_vec = np.array(chunk["embedding"])
            c_norm = np.linalg.norm(chunk_vec)
            
            if c_norm == 0:
                similarity = 0.0
            else:
                # Cosine similarity formula: dot(A, B) / (||A|| * ||B||)
                similarity = float(np.dot(q_vec, chunk_vec) / (q_norm * c_norm))
                
            results.append((chunk, similarity))
            
        # 4. Sort by similarity descending
        results.sort(key=lambda x: x[1], reverse=True)
        
        # 5. Format outputs
        top_matches = []
        for chunk, score in results[:limit]:
            # Fetch document title
            doc_title = "Unknown Document"
            try:
                doc = await db.rag_documents.find_one({"_id": ObjectId(chunk["document_id"])})
                if doc:
                    doc_title = doc["title"]
            except Exception:
                pass
                
            top_matches.append({
                "document_id": chunk["document_id"],
                "document_title": doc_title,
                "text": chunk["text"],
                "score": score
            })
            
        return top_matches
