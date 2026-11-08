
def linear_search(properties, keyword):
    results = []

    keyword = keyword.lower().strip()

    for property in properties:
        title = property.get("title", "")
        city = property.get("location", {}).get("city", "")

        if (
            keyword in title.lower()
            or keyword in city.lower()
        ):
            results.append(property)

    return results
