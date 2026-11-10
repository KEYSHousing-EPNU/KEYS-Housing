def _clamp(value):
    """Keep a score between 0 and 100."""
    return max(0.0, min(100.0, float(value)))


def _normalize(value):
    """Normalize text values for safe comparison."""
    if value is None:
        return None
    return str(value).strip().casefold()


def _score_budget(rent, min_budget, max_budget):
    if rent is None or (min_budget is None and max_budget is None):
        return 100.0

    rent = float(rent)
    min_budget = float(min_budget) if min_budget is not None else None
    max_budget = float(max_budget) if max_budget is not None else None

    if min_budget is not None and max_budget is not None:
        if min_budget <= rent <= max_budget:
            return 100.0

        if rent < min_budget:
            if min_budget == 0:
                return 100.0
            return _clamp((rent / min_budget) * 100)

        if max_budget == 0:
            return 0.0
        return _clamp((max_budget / rent) * 100)

    if min_budget is not None:
        return 100.0 if rent >= min_budget else _clamp((rent / min_budget) * 100)

    return 100.0 if rent <= max_budget else _clamp((max_budget / rent) * 100)


def _score_bedrooms(bedrooms, min_bedrooms):
    if min_bedrooms is None or bedrooms is None:
        return 100.0

    bedrooms = int(bedrooms)
    min_bedrooms = int(min_bedrooms)

    if min_bedrooms <= 0 or bedrooms >= min_bedrooms:
        return 100.0

    return _clamp((bedrooms / min_bedrooms) * 100)


def _score_location(property_data, preferences):
    preferred_id = preferences.get("preferred_location_id")
    property_id = property_data.get("location_id")

    # First: exact location ID match.
    if preferred_id is not None and property_id is not None:
        if int(property_id) == int(preferred_id):
            return 100.0

    # Second: compare actual area names to handle duplicate LocationIDs.
    property_city = _normalize(property_data.get("city"))
    preferred_city = _normalize(preferences.get("preferred_city"))

    property_district = _normalize(property_data.get("district"))
    preferred_district = _normalize(preferences.get("preferred_district"))

    if (
        property_city is not None
        and preferred_city is not None
        and property_district is not None
        and preferred_district is not None
    ):
        if property_city == preferred_city and property_district == preferred_district:
            return 100.0

    # If no comparable location information is available, do not penalize.
    if preferred_id is None and preferred_district is None:
        return 100.0

    return 0.0


def calculate_compatibility(property_data, preferences):
    """
    Calculate a flexible recommendation score from 0 to 100.

    Weights:
        Budget:       35%
        PropertyType: 25%
        Bedrooms:     15%
        Furnished:    15%
        Location:     10%
    """

    weights = {
        "budget": 35,
        "property_type": 25,
        "bedrooms": 15,
        "furnished": 15,
        "location": 10,
    }

    # 1. Budget
    budget_score = _score_budget(
        property_data.get("monthly_rent"),
        preferences.get("min_budget"),
        preferences.get("max_budget"),
    )

    # 2. Property type
    preferred_type = _normalize(preferences.get("preferred_property_type"))
    actual_type = _normalize(property_data.get("property_type"))

    if preferred_type is None or actual_type is None:
        type_score = 100.0
    else:
        type_score = 100.0 if actual_type == preferred_type else 0.0

    # 3. Bedrooms
    bedrooms_score = _score_bedrooms(
        property_data.get("bedrooms"),
        preferences.get("min_bedrooms"),
    )

    # 4. Furnishing
    wants_furnished = preferences.get("wants_furnished")
    is_furnished = property_data.get("is_furnished")

    if wants_furnished is None or is_furnished is None:
        furnished_score = 100.0
    else:
        furnished_score = (
            100.0 if bool(is_furnished) == bool(wants_furnished) else 0.0
        )

    # 5. Location
    location_score = _score_location(property_data, preferences)

    scores = {
        "budget": budget_score,
        "property_type": type_score,
        "bedrooms": bedrooms_score,
        "furnished": furnished_score,
        "location": location_score,
    }

    weighted_scores = {
        criterion: round(scores[criterion] * weight / 100, 2)
        for criterion, weight in weights.items()
    }

    total_score = round(sum(weighted_scores.values()), 2)

    reasons = []

    if budget_score == 100:
        reasons.append("Rent is within the preferred budget")
    elif property_data.get("monthly_rent") is not None:
        reasons.append("Rent is outside the preferred budget")

    if type_score == 100:
        reasons.append("Property type matches the preference")
    else:
        reasons.append("Property type does not match the preference")

    if bedrooms_score == 100:
        reasons.append("Bedroom requirement is satisfied")
    else:
        reasons.append("Property has fewer bedrooms than requested")

    if furnished_score == 100:
        reasons.append("Furnishing preference matches")
    else:
        reasons.append("Furnishing preference does not match")

    if location_score == 100:
        reasons.append("Property is in the preferred area")
    else:
        reasons.append("Property is outside the preferred area")

    # The same checks as a list the website can show as tick / cross chips.
    reason_items = [
        {"key": "budget", "ok": budget_score == 100,
         "label": "Within budget" if budget_score == 100 else "Outside budget"},
        {"key": "property_type", "ok": type_score == 100,
         "label": "Type matches" if type_score == 100 else "Different type"},
        {"key": "bedrooms", "ok": bedrooms_score == 100,
         "label": "Enough bedrooms" if bedrooms_score == 100 else "Fewer bedrooms"},
        {"key": "furnished", "ok": furnished_score == 100,
         "label": "Furnishing matches" if furnished_score == 100 else "Furnishing differs"},
        {"key": "location", "ok": location_score == 100,
         "label": "Preferred area" if location_score == 100 else "Other area"},
    ]

    return {
        "compatibility_score": total_score,
        "explanation": "; ".join(reasons),
        "reason_items": reason_items,
        "score_breakdown": {
            criterion: {
                "raw_score": round(scores[criterion], 2),
                "weight": weights[criterion],
                "weighted_score": weighted_scores[criterion],
            }
            for criterion in weights
        },
    }