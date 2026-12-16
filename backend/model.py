import pandas as pd
from sklearn.ensemble import RandomForestRegressor
from sklearn.compose import ColumnTransformer
from sklearn.preprocessing import OneHotEncoder
from sklearn.pipeline import Pipeline

data = pd.read_csv("data.csv")

X = data[["crop", "season", "price", "quantity"]]
y = data["demand"]

preprocessor = ColumnTransformer(
    transformers=[
        (
            "crop",
            OneHotEncoder(handle_unknown="ignore"),
            ["crop"]
        ),
        (
            "season",
            OneHotEncoder(handle_unknown="ignore"),
            ["season"]
        )
    ],
    remainder="passthrough"
)

model = Pipeline(
    steps=[
        ("preprocessor", preprocessor),
        (
            "regressor",
            RandomForestRegressor(
                n_estimators=100,
                random_state=42
            )
        )
    ]
)

model.fit(X, y)


def predict_demand(crop, season, price, quantity):

    crop = crop.strip().title()
    season = season.strip().title()

    if crop not in set(data["crop"]):
        supported = ", ".join(data["crop"].unique())
        raise ValueError(f"Crop not supported. Try: {supported}.")

    input_data = pd.DataFrame([
        {
            "crop": crop,
            "season": season,
            "price": price,
            "quantity": quantity
        }
    ])

    prediction = model.predict(input_data)[0]

    return round(float(prediction), 2)


def suggest_price(price, demand):

    if demand >= 70:

        suggested = price * 1.10

    elif demand >= 50:

        suggested = price * 1.05

    else:

        suggested = price * 0.95

    return round(suggested, 2)