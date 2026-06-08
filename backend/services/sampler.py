import numpy as np
import pandas as pd
from sklearn.datasets import make_classification, make_moons, make_circles
from sklearn.decomposition import PCA
from imblearn.over_sampling import SMOTE, BorderlineSMOTE, ADASYN
from imblearn.combine import SMOTETomek, SMOTEENN
from scipy.spatial.distance import cdist

def generate_toy_dataset(dataset_name: str, n_samples: int = 300, weights: tuple = (0.9, 0.1)):
    """Generates a toy 2D dataset with class imbalance."""
    if dataset_name == "moons":
        X, y = make_moons(n_samples=n_samples, noise=0.1, random_state=42)
    elif dataset_name == "circles":
        X, y = make_circles(n_samples=n_samples, noise=0.1, factor=0.5, random_state=42)
    else:  # default to classification
        X, y = make_classification(
            n_samples=n_samples, 
            n_features=2, 
            n_redundant=0, 
            n_informative=2,
            n_clusters_per_class=1,
            weights=list(weights), 
            random_state=42
        )
    
    # If moons or circles, we need to artificially imbalance it
    if dataset_name in ["moons", "circles"]:
        class_0_idx = np.where(y == 0)[0]
        class_1_idx = np.where(y == 1)[0]
        
        # Assume class 0 is majority (90%), class 1 is minority (10%)
        n_maj = int(n_samples * weights[0])
        n_min = int(n_samples * weights[1])
        
        class_0_idx = np.random.choice(class_0_idx, min(n_maj, len(class_0_idx)), replace=False)
        class_1_idx = np.random.choice(class_1_idx, min(n_min, len(class_1_idx)), replace=False)
        
        keep_idx = np.concatenate([class_0_idx, class_1_idx])
        X = X[keep_idx]
        y = y[keep_idx]

    return X, y

def apply_resampling(X, y, algorithm: str, params: dict):
    """Applies the selected oversampling algorithm."""
    
    # Extract params with defaults
    k_neighbors = params.get("k_neighbors", 5)
    sampling_strategy = params.get("sampling_strategy", "auto")
    m_neighbors = params.get("m_neighbors", 10)
    
    # Ensure k_neighbors is not greater than the minority class samples - 1
    minority_count = np.min(np.bincount(y))
    if k_neighbors >= minority_count:
        k_neighbors = max(1, minority_count - 1)
        
    if m_neighbors >= minority_count:
        m_neighbors = max(1, minority_count - 1)

    # Initialize sampler
    if algorithm == "SMOTE":
        sampler = SMOTE(sampling_strategy=sampling_strategy, k_neighbors=k_neighbors, random_state=42)
    elif algorithm == "Borderline-SMOTE":
        sampler = BorderlineSMOTE(sampling_strategy=sampling_strategy, k_neighbors=k_neighbors, m_neighbors=m_neighbors, random_state=42)
    elif algorithm == "ADASYN":
        sampler = ADASYN(sampling_strategy=sampling_strategy, n_neighbors=k_neighbors, random_state=42)
    elif algorithm == "SMOTE-Tomek":
        smote = SMOTE(sampling_strategy=sampling_strategy, k_neighbors=k_neighbors, random_state=42)
        sampler = SMOTETomek(smote=smote, random_state=42)
    elif algorithm == "SMOTE-ENN":
        smote = SMOTE(sampling_strategy=sampling_strategy, k_neighbors=k_neighbors, random_state=42)
        sampler = SMOTEENN(smote=smote, random_state=42)
    else:
        raise ValueError(f"Unknown algorithm: {algorithm}")

    X_resampled, y_resampled = sampler.fit_resample(X, y)
    
    # Determine the classes
    counts = np.bincount(y)
    minority_class = np.argmin(counts)
    majority_class = np.argmax(counts)
    
    # Identify synthetic points
    # We use distance to original points. If dist > 1e-6, it's synthetic.
    if len(X_resampled) > 0 and len(X) > 0:
        distances = cdist(X_resampled, X)
        min_distances = np.min(distances, axis=1)
        is_synthetic = min_distances > 1e-6
    else:
        is_synthetic = np.zeros(len(X_resampled), dtype=bool)
        
    # Also for cleaning algorithms (Tomek, ENN), some original points might be removed.
    # To be accurate to the resampled dataset, we only return original points that SURVIVED,
    # PLUS the original points that were removed (maybe mark them?).
    # The prompt asked for: Original Majority, Original Minority, Synthetic.
    # We will return the points from the RESAMPLED dataset that are NOT synthetic as the "Original" ones.
    # That way, removed points disappear from the chart, accurately showing the cleaning effect.
    
    X_synthetic = X_resampled[is_synthetic]
    X_kept_original = X_resampled[~is_synthetic]
    y_kept_original = y_resampled[~is_synthetic]
    
    X_maj = X_kept_original[y_kept_original == majority_class]
    X_min = X_kept_original[y_kept_original == minority_class]

    # Format output
    def format_points(points):
        return [{"x": float(p[0]), "y": float(p[1])} for p in points]

    data = {
        "original_majority": format_points(X_maj),
        "original_minority": format_points(X_min),
        "synthetic_points": format_points(X_synthetic)
    }
    
    metrics = {
        "before": {
            "majority": int(counts[majority_class]),
            "minority": int(counts[minority_class])
        },
        "after": {
            "majority": int(np.sum(y_resampled == majority_class)),
            "minority": int(np.sum(y_resampled == minority_class))
        }
    }

    return data, metrics
