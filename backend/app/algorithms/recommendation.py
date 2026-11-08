def calculate_compatibility(property, preferences):
    score = 0
    reasons = []

    # 1. Budget (35 points)
    rent = float(property["monthly_rent"])
    min_budget = float(preferences["min_budget"])
    max_budget = float(preferences["max_budget"])

    if min_budget <= rent <= max_budget:
        score += 35
        reasons.append("Within preferred budget")
    elif rent < min_budget:
        score += 20
        reasons.append("Below preferred budget")
    else:
        reasons.append("Above preferred budget")

    # 2. Location (25 points)
    if property["location_id"] == preferences["preferred_location_id"]:
        score += 25
        reasons.append("Preferred location")

    # 3. Property Type (15 points)
    if property["property_type"] == preferences["preferred_property_type"]:
        score += 15
        reasons.append("Preferred property type")

    # 4. Bedrooms (15 points)
    if property["bedrooms"] >= preferences["min_bedrooms"]:
        score += 15
        reasons.append("Enough bedrooms")

    # 5. Furnished (10 points)
    if property["is_furnished"] == preferences["wants_furnished"]:
        score += 10
        reasons.append("Furnishing preference matched")

    return {
        "compatibility_score": round(score, 2),
        "explanation": ", ".join(reasons)
    }