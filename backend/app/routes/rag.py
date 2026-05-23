from fastapi import APIRouter, UploadFile, File, HTTPException, Depends, status
from app.database import get_db
from app.routes.auth import get_current_user
from app.services.rag_service import RAGService
from app.models import serialize_docs, serialize_doc, RAGDocumentResponse
from bson import ObjectId
from typing import List

router = APIRouter(prefix="/rag", tags=["RAG Document System"])

@router.post("/upload", response_model=dict)
async def upload_document(file: UploadFile = File(...), current_user: dict = Depends(get_current_user)):
    """Uploads a PDF, TXT, or MD financial guide and index it for RAG retrieval."""
    filename = file.filename
    if not (filename.endswith(".pdf") or filename.endswith(".txt") or filename.endswith(".md")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Unsupported file format. Please upload PDF, TXT, or Markdown files."
        )
        
    try:
        content_bytes = await file.read()
        indexing_result = await RAGService.extract_and_index_file(filename, content_bytes)
        return {
            "message": "File indexed successfully",
            "document": indexing_result
        }
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to process and index document: {str(e)}"
        )

@router.get("/documents", response_model=List[dict])
async def get_documents(current_user: dict = Depends(get_current_user)):
    """Lists all indexed financial documents."""
    db = get_db()
    docs = await db.rag_documents.find().sort("created_at", -1).to_list(length=100)
    
    formatted_docs = []
    for doc in docs:
        doc_id = str(doc["_id"])
        chunk_count = await db.rag_chunks.count_documents({"document_id": doc_id})
        formatted_docs.append({
            "id": doc_id,
            "title": doc["title"],
            "chunk_count": chunk_count,
            "created_at": doc["created_at"].isoformat()
        })
    return formatted_docs

@router.delete("/documents/{document_id}")
async def delete_document(document_id: str, current_user: dict = Depends(get_current_user)):
    """Deletes an indexed document and all of its chunks from the database."""
    db = get_db()
    
    # Check document exists
    doc = await db.rag_documents.find_one({"_id": ObjectId(document_id)})
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found.")
        
    # Delete chunks
    await db.rag_chunks.delete_many({"document_id": document_id})
    # Delete document record
    await db.rag_documents.delete_one({"_id": ObjectId(document_id)})
    
    return {"message": f"Document '{doc['title']}' and its vector indexes deleted successfully."}
