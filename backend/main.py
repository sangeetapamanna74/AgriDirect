from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

from model import predict_demand, suggest_price

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/")
def home():
    return {
        "message": "AgriDirect AI is working!"
    }


@app.get("/predict")
def predict(
    crop: str,
    season: str,
    price: float,
    quantity: float
):

    try:
        demand = predict_demand(crop, season, price, quantity)
    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    suggested = suggest_price(
        price,
        demand
    )

    return {
        "predicted_demand": demand,
        "suggested_price": suggested
    }