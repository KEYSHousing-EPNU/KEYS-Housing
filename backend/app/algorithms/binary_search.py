def binary_search(properties, target_id):
    left = 0
    right = len(properties) - 1

    while left <= right:
        mid = (left + right) // 2

        current_id = properties[mid]["property_id"]

        if current_id == target_id:
            return properties[mid]

        elif current_id < target_id:
            left = mid + 1

        else:
            right = mid - 1

    return None