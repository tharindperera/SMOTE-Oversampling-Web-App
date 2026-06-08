from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from services.sampler import generate_toy_dataset, apply_resampling

router = APIRouter()

class ResampleRequest(BaseModel):
    dataset: str
    algorithm: str
    params: dict

# Store the generated dataset in memory to allow re-sampling without regenerating
# (In a real production app, this would be handled differently, e.g., passing dataset ID)
current_dataset = {
    "name": None,
    "X": None,
    "y": None
}

@router.get("/datasets")
def get_datasets():
    return {
        "datasets": ["classification", "moons", "circles"],
        "algorithms": ["SMOTE", "Borderline-SMOTE", "ADASYN", "SMOTE-Tomek", "SMOTE-ENN"]
    }

@router.post("/resample")
def resample_data(request: ResampleRequest):
    try:
        # Generate new dataset if it changed or not initialized
        if current_dataset["name"] != request.dataset or current_dataset["X"] is None:
            X, y = generate_toy_dataset(request.dataset)
            current_dataset["name"] = request.dataset
            current_dataset["X"] = X
            current_dataset["y"] = y
        
        # Apply resampling
        data, metrics = apply_resampling(
            current_dataset["X"], 
            current_dataset["y"], 
            request.algorithm, 
            request.params
        )
        
        return {
            "status": "success",
            "algorithm_used": request.algorithm,
            "metrics": metrics,
            "data": data
        }
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
