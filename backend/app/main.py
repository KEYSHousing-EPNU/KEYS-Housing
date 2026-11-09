from fastapi import FastAPI # type: ignore

app = FastAPI(
    title="KEYS Housing API",
    description="Student Housing Platform",
    version="1.0.0"
)

@app.get("/")
def home():
    return {
        "message": "Welcome to KEYS Housing API"
    }

@app.get("/health")
def health():
    return {"status": "ok"}