def bubble_sort(properties):
    arr = properties.copy()
    n = len(arr)

    for i in range(n):
        for j in range(0, n - i - 1):

            if arr[j]["monthly_rent"] > arr[j + 1]["monthly_rent"]:
                arr[j], arr[j + 1] = arr[j + 1], arr[j]

    return arr
def merge_sort(properties):
    if len(properties) <= 1:
        return properties.copy()

    mid = len(properties) // 2

    left = merge_sort(properties[:mid])
    right = merge_sort(properties[mid:])

    return merge(left, right)


def merge(left, right):
    result = []
    i = 0
    j = 0

    while i < len(left) and j < len(right):

        if left[i]["monthly_rent"] <= right[j]["monthly_rent"]:
            result.append(left[i])
            i += 1
        else:
            result.append(right[j])
            j += 1

    result.extend(left[i:])
    result.extend(right[j:])

    return result